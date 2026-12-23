import { api, auth, registerUser } from './helpers';

describe('auth', () => {
  it('registers, rejects duplicates, and logs in', async () => {
    const u = await registerUser({ email: 'Jane@Example.com' });
    expect(u.user.email).toBe('jane@example.com');
    expect(u.user).not.toHaveProperty('passwordHash');

    const dup = await api().post('/api/v1/auth/register').send({ name: 'X', email: 'jane@example.com', password: 'Passw0rd!' });
    expect(dup.status).toBe(409);

    const bad = await api().post('/api/v1/auth/login').send({ email: 'jane@example.com', password: 'wrong' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');

    const ok = await api().post('/api/v1/auth/login').send({ email: 'jane@example.com', password: u.password });
    expect(ok.status).toBe(200);
    expect(ok.body.data.accessToken).toBeTruthy();
  });

  it('validates input with a consistent error shape', async () => {
    const res = await api().post('/api/v1/auth/register').send({ name: '', email: 'nope', password: 'short' });
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } });
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(3);
  });

  it('requires a valid access token', async () => {
    expect((await api().get('/api/v1/users/me')).status).toBe(401);
    expect((await api().get('/api/v1/users/me').set(auth('garbage'))).body.error.code).toBe('TOKEN_INVALID');
  });

  it('rotates refresh tokens and revokes on logout', async () => {
    const u = await registerUser();
    const r1 = await api().post('/api/v1/auth/refresh').send({ refreshToken: u.refreshToken });
    expect(r1.status).toBe(200);
    // Old token is consumed by rotation.
    expect((await api().post('/api/v1/auth/refresh').send({ refreshToken: u.refreshToken })).status).toBe(401);

    await api().post('/api/v1/auth/logout').send({ refreshToken: r1.body.data.refreshToken });
    expect((await api().post('/api/v1/auth/refresh').send({ refreshToken: r1.body.data.refreshToken })).status).toBe(401);
  });

  it('resets a password with a 6-digit code', async () => {
    const u = await registerUser();
    const unknown = await api().post('/api/v1/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(unknown.status).toBe(200);
    expect(unknown.body.data.devResetCode).toBeUndefined();

    const fp = await api().post('/api/v1/auth/forgot-password').send({ email: u.email });
    const code: string = fp.body.data.devResetCode;
    expect(code).toMatch(/^\d{6}$/);

    const wrongCode = code === '000000' ? '111111' : '000000';
    const wrong = await api().post('/api/v1/auth/reset-password').send({ email: u.email, code: wrongCode, newPassword: 'NewPassw0rd' });
    expect(wrong.status).toBe(400);

    const ok = await api().post('/api/v1/auth/reset-password').send({ email: u.email, code, newPassword: 'NewPassw0rd' });
    expect(ok.status).toBe(200);
    // Code is single use, old sessions are revoked.
    expect((await api().post('/api/v1/auth/reset-password').send({ email: u.email, code, newPassword: 'Another1x' })).status).toBe(400);
    expect((await api().post('/api/v1/auth/refresh').send({ refreshToken: u.refreshToken })).status).toBe(401);
    expect((await api().post('/api/v1/auth/login').send({ email: u.email, password: 'NewPassw0rd' })).status).toBe(200);
  });

  it('changes password when the current one is correct', async () => {
    const u = await registerUser();
    const bad = await api().post('/api/v1/auth/change-password').set(auth(u.accessToken)).send({ currentPassword: 'nope', newPassword: 'Changed123' });
    expect(bad.status).toBe(400);
    const ok = await api().post('/api/v1/auth/change-password').set(auth(u.accessToken)).send({ currentPassword: u.password, newPassword: 'Changed123' });
    expect(ok.status).toBe(200);
  });
});
