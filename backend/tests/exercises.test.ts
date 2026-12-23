import { seedExercises } from '../src/seed/seed';
import { SEED_EXERCISES } from '../src/seed/exercises.data';
import { api, auth, registerUser } from './helpers';

describe('exercise library & favourites', () => {
  beforeEach(async () => {
    await seedExercises();
  });

  it('lists with pagination, search, filters and sort', async () => {
    const u = await registerUser();
    const all = await api().get('/api/v1/exercises?limit=10').set(auth(u.accessToken));
    expect(all.status).toBe(200);
    expect(all.body.data).toHaveLength(10);
    expect(all.body.meta).toMatchObject({ page: 1, total: SEED_EXERCISES.length, hasNextPage: true });
    expect(all.body.data[0]).not.toHaveProperty('instructions'); // list view is lightweight

    const search = await api().get('/api/v1/exercises?search=bench').set(auth(u.accessToken));
    expect(search.body.data.map((e: any) => e.name)).toEqual(expect.arrayContaining(['Barbell Bench Press', 'Close-Grip Bench Press']));

    const filtered = await api().get('/api/v1/exercises?category=chest,triceps&difficulty=beginner&equipment=none').set(auth(u.accessToken));
    for (const e of filtered.body.data) {
      expect(['chest', 'triceps']).toContain(e.category);
      expect(e.difficulty).toBe('beginner');
      expect(e.equipment).toContain('none');
    }
    expect(filtered.body.data.length).toBeGreaterThan(0);

    const sorted = await api().get('/api/v1/exercises?sort=-difficulty&limit=200').set(auth(u.accessToken));
    expect(sorted.body.data[0].difficulty).toBe('advanced');
    expect(sorted.body.data.at(-1).difficulty).toBe('beginner');

    expect((await api().get('/api/v1/exercises?category=arms').set(auth(u.accessToken))).status).toBe(422);
  });

  it('returns category counts and exercise details', async () => {
    const u = await registerUser();
    const cats = await api().get('/api/v1/exercises/categories').set(auth(u.accessToken));
    expect(cats.body.data).toHaveLength(9);
    expect(cats.body.data.every((c: any) => c.count > 0)).toBe(true);

    const list = await api().get('/api/v1/exercises?search=deadlift').set(auth(u.accessToken));
    const detail = await api().get(`/api/v1/exercises/${list.body.data[0].id}`).set(auth(u.accessToken));
    expect(detail.body.data.instructions.length).toBeGreaterThan(0);
    expect(detail.body.data.isFavourite).toBe(false);

    expect((await api().get('/api/v1/exercises/000000000000000000000000').set(auth(u.accessToken))).status).toBe(404);
    expect((await api().get('/api/v1/exercises/not-an-id').set(auth(u.accessToken))).status).toBe(422);
  });

  it('favourites are per-user and idempotent', async () => {
    const a = await registerUser();
    const b = await registerUser();
    const { body } = await api().get('/api/v1/exercises?search=plank').set(auth(a.accessToken));
    const id = body.data[0].id;

    await api().post('/api/v1/favourites').set(auth(a.accessToken)).send({ exerciseId: id }).expect(201);
    await api().post('/api/v1/favourites').set(auth(a.accessToken)).send({ exerciseId: id }).expect(201);

    const favs = await api().get('/api/v1/favourites').set(auth(a.accessToken));
    expect(favs.body.data).toHaveLength(1);
    expect(favs.body.data[0].exercise.name).toBe('Plank');

    const onlyFavs = await api().get('/api/v1/exercises?favourites=true').set(auth(a.accessToken));
    expect(onlyFavs.body.data.map((e: any) => e.id)).toEqual([id]);
    expect(onlyFavs.body.data[0].isFavourite).toBe(true);

    expect((await api().get('/api/v1/favourites').set(auth(b.accessToken))).body.data).toHaveLength(0);
    expect((await api().get(`/api/v1/exercises/${id}`).set(auth(b.accessToken))).body.data.isFavourite).toBe(false);

    await api().delete(`/api/v1/favourites/${id}`).set(auth(a.accessToken)).expect(200);
    expect((await api().get('/api/v1/favourites').set(auth(a.accessToken))).body.data).toHaveLength(0);
  });

  it('custom exercises are private to their creator', async () => {
    const a = await registerUser();
    const b = await registerUser();
    const created = await api()
      .post('/api/v1/exercises')
      .set(auth(a.accessToken))
      .send({ name: 'My Sled Push', category: 'full_body', primaryMuscle: 'Legs', difficulty: 'advanced', type: 'strength', equipment: ['other'] });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ isCustom: true, isOwner: true });
    const id = created.body.data.id;

    expect((await api().get(`/api/v1/exercises/${id}`).set(auth(b.accessToken))).status).toBe(404);
    expect((await api().patch(`/api/v1/exercises/${id}`).set(auth(b.accessToken)).send({ name: 'Hacked' })).status).toBe(404);
    // Library exercises can't be modified by users.
    const lib = (await api().get('/api/v1/exercises?limit=1').set(auth(a.accessToken))).body.data[0];
    expect((await api().delete(`/api/v1/exercises/${lib.id}`).set(auth(a.accessToken))).status).toBe(404);

    await api().delete(`/api/v1/exercises/${id}`).set(auth(a.accessToken)).expect(200);
  });
});
