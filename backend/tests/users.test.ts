import { api, auth, registerUser } from './helpers';

describe('user profile', () => {
  it('updates profile and derives age, BMI and weight progress', async () => {
    const u = await registerUser();
    const res = await api()
      .patch('/api/v1/users/me')
      .set(auth(u.accessToken))
      .send({
        dateOfBirth: '1990-01-01',
        gender: 'male',
        heightCm: 180,
        currentWeightKg: 90,
        targetWeightKg: 80,
        fitnessLevel: 'intermediate',
        fitnessGoals: ['lose_weight'],
        preferences: { unit: 'lbs', weeklyWorkoutGoal: 4 },
      });
    expect(res.status).toBe(200);
    const p = res.body.data;
    expect(p.age).toBeGreaterThanOrEqual(35);
    expect(p.bmi).toBe(27.8);
    expect(p.bmiCategory).toBe('overweight');
    expect(p.currentWeightKg).toBe(90);
    expect(p.startingWeightKg).toBe(90); // first weight record becomes the starting weight
    expect(p.weightToGoKg).toBe(-10);
    expect(p.preferences).toMatchObject({ unit: 'lbs', weeklyWorkoutGoal: 4, defaultRestSeconds: 90 });

    // Second weight update is logged as history, progress moves.
    const res2 = await api().patch('/api/v1/users/me').set(auth(u.accessToken)).send({ currentWeightKg: 85 });
    expect(res2.body.data.weightProgressPercent).toBe(50);
  });

  it('rejects unknown fields and invalid values', async () => {
    const u = await registerUser();
    expect((await api().patch('/api/v1/users/me').set(auth(u.accessToken)).send({ email: 'x@y.z' })).status).toBe(422);
    expect((await api().patch('/api/v1/users/me').set(auth(u.accessToken)).send({ heightCm: 10 })).status).toBe(422);
  });

  it('accepts an avatar upload without storing it', async () => {
    const u = await registerUser();
    // 1x1 PNG
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
    const up = await api().post('/api/v1/users/me/avatar').set(auth(u.accessToken)).attach('avatar', png, { filename: 'a.png', contentType: 'image/png' });
    expect(up.status).toBe(200);
    expect(up.body.success).toBe(true);
    expect(up.body.meta.message).toBe('Image uploaded successfully');
    expect(up.body.data.avatarUrl).toBeNull();
    expect((await api().get('/uploads/avatars/anything.png')).status).toBe(404);

    const missing = await api().post('/api/v1/users/me/avatar').set(auth(u.accessToken));
    expect(missing.status).toBe(400);

    const del = await api().delete('/api/v1/users/me/avatar').set(auth(u.accessToken));
    expect(del.body.data.avatarUrl).toBeNull();
  });

  it('accepts HEIF photos and rejects other file types', async () => {
    const u = await registerUser();
    const heif = await api().post('/api/v1/users/me/avatar').set(auth(u.accessToken)).attach('avatar', Buffer.from('fake'), { filename: 'a.heif', contentType: 'image/heif' });
    expect(heif.status).toBe(200);
    await api().delete('/api/v1/users/me/avatar').set(auth(u.accessToken));
    const pdf = await api().post('/api/v1/users/me/avatar').set(auth(u.accessToken)).attach('avatar', Buffer.from('fake'), { filename: 'a.pdf', contentType: 'application/pdf' });
    expect(pdf.status).toBe(400);
  });

  it('deletes the account with password confirmation', async () => {
    const u = await registerUser();
    expect((await api().delete('/api/v1/users/me').set(auth(u.accessToken)).send({ password: 'wrong' })).status).toBe(400);
    expect((await api().delete('/api/v1/users/me').set(auth(u.accessToken)).send({ password: u.password })).status).toBe(200);
    expect((await api().get('/api/v1/users/me').set(auth(u.accessToken))).status).toBe(401);
  });
});
