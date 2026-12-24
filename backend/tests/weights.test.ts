import { api, auth, registerUser } from './helpers';

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

describe('weight tracking', () => {
  it('creates, lists, updates and deletes records while keeping the profile in sync', async () => {
    const u = await registerUser();
    const h = auth(u.accessToken);

    const a = await api().post('/api/v1/weights').set(h).send({ weightKg: 82, recordedAt: daysAgo(10) });
    expect(a.status).toBe(201);
    expect(a.body.data).toMatchObject({ weightKg: 82, unit: 'kg', changeKg: null });

    const b = await api().post('/api/v1/weights').set(h).send({ weightKg: 80.5, unit: 'lbs', recordedAt: daysAgo(2), note: 'after run' });
    expect(b.body.data).toMatchObject({ weightKg: 80.5, unit: 'lbs', changeKg: -1.5, note: 'after run' });

    let me = await api().get('/api/v1/users/me').set(h);
    expect(me.body.data).toMatchObject({ currentWeightKg: 80.5, startingWeightKg: 82 });

    const list = await api().get('/api/v1/weights?limit=1').set(h);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({ weightKg: 80.5, changeKg: -1.5 });
    expect(list.body.meta).toMatchObject({ total: 2, hasNextPage: true });

    const upd = await api().patch(`/api/v1/weights/${b.body.data.id}`).set(h).send({ weightKg: 81 });
    expect(upd.body.data.weightKg).toBe(81);
    me = await api().get('/api/v1/users/me').set(h);
    expect(me.body.data.currentWeightKg).toBe(81);

    expect((await api().delete(`/api/v1/weights/${b.body.data.id}`).set(h)).status).toBe(200);
    me = await api().get('/api/v1/users/me').set(h);
    expect(me.body.data.currentWeightKg).toBe(82);
  });

  it('validates input', async () => {
    const u = await registerUser();
    const h = auth(u.accessToken);
    expect((await api().post('/api/v1/weights').set(h).send({ weightKg: 5 })).status).toBe(422);
    expect((await api().post('/api/v1/weights').set(h).send({ weightKg: 70, recordedAt: new Date(Date.now() + 86_400_000 * 2).toISOString() })).status).toBe(422);
    expect((await api().patch('/api/v1/weights/000000000000000000000000').set(h).send({ weightKg: 70 })).status).toBe(404);
    expect((await api().get('/api/v1/weights/stats?range=custom').set(h)).status).toBe(422);
  });

  it('keeps records private to their owner', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const rec = await api().post('/api/v1/weights').set(auth(owner.accessToken)).send({ weightKg: 70 });
    const id = rec.body.data.id;
    expect((await api().get(`/api/v1/weights/${id}`).set(auth(other.accessToken))).status).toBe(404);
    expect((await api().delete(`/api/v1/weights/${id}`).set(auth(other.accessToken))).status).toBe(404);
    expect((await api().get('/api/v1/weights').set(auth(other.accessToken))).body.data).toEqual([]);
  });

  it('returns range stats and summary', async () => {
    const u = await registerUser();
    const h = auth(u.accessToken);
    await api().patch('/api/v1/users/me').set(h).send({ heightCm: 180, targetWeightKg: 75 });
    for (const [kg, d] of [[90, 200], [86, 60], [84, 20], [83, 6], [82, 0]] as const) {
      await api().post('/api/v1/weights').set(h).send({ weightKg: kg, recordedAt: daysAgo(d) });
    }

    const week = await api().get('/api/v1/weights/stats?range=7d').set(h);
    expect(week.status).toBe(200);
    expect(week.body.data.points.map((p: any) => p.weightKg)).toEqual([83, 82]);
    expect(week.body.data.rangeStats).toMatchObject({ entries: 2, changeKg: -1, minKg: 82, maxKg: 83 });
    expect(week.body.data.summary).toMatchObject({ currentKg: 82, startingKg: 90, targetKg: 75, totalChangeKg: -8, toGoKg: 7, totalEntries: 5 });
    expect(week.body.data.summary.progressPercent).toBe(53);
    expect(week.body.data.summary.bmi).toBeCloseTo(25.3, 1);

    const threeMonths = await api().get('/api/v1/weights/stats?range=3m').set(h);
    expect(threeMonths.body.data.points).toHaveLength(4);
    const all = await api().get('/api/v1/weights/stats?range=all').set(h);
    expect(all.body.data.points).toHaveLength(5);

    const custom = await api().get(`/api/v1/weights/stats?range=custom&from=${daysAgo(70)}&to=${daysAgo(10)}`).set(h);
    expect(custom.body.data.points.map((p: any) => p.weightKg)).toEqual([86, 84]);
  });
});
