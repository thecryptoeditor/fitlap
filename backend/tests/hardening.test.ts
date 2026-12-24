import { seedExercises } from '../src/seed/seed';
import { api, auth, registerUser } from './helpers';

/** Phase 4: transport and error-handling behaviour the mobile app relies on. */
describe('API hardening', () => {
  it('gzips large JSON responses when the client accepts it', async () => {
    await seedExercises();
    const { accessToken } = await registerUser();
    const res = await api().get('/api/v1/exercises?limit=50').set(auth(accessToken)).set('Accept-Encoding', 'gzip');
    expect(res.status).toBe(200);
    expect(res.headers['content-encoding']).toBe('gzip');
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('returns the error envelope for unknown routes', async () => {
    const res = await api().get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: 'ROUTE_NOT_FOUND' } });
  });

  it('rejects malformed JSON with 400 instead of crashing', async () => {
    const res = await api().post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Malformed JSON body');
  });

  it('rejects invalid ids with 400 and missing tokens with 401', async () => {
    const { accessToken } = await registerUser();
    const bad = await api().get('/api/v1/sessions/not-an-id').set(auth(accessToken));
    expect([400, 422]).toContain(bad.status);
    expect(bad.body.success).toBe(false);
    const anon = await api().get('/api/v1/analytics/workouts');
    expect(anon.status).toBe(401);
  });

  it('sets security headers', async () => {
    const res = await api().get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
