import { Exercise } from '../src/models';
import { seedExercises } from '../src/seed/seed';
import { api, auth, registerUser } from './helpers';

async function exerciseIds() {
  const [bench, squat, pushUp, run] = await Promise.all(
    ['Barbell Bench Press', 'Barbell Back Squat', 'Push-Up', undefined].map((name) =>
      name ? Exercise.findOne({ name, createdBy: null }).lean() : Exercise.findOne({ type: 'cardio', createdBy: null }).lean(),
    ),
  );
  if (!bench || !squat || !pushUp || !run) throw new Error('seed exercises missing');
  return { bench: bench._id.toString(), squat: squat._id.toString(), pushUp: pushUp._id.toString(), run: run._id.toString() };
}

const set = (reps: number, weightKg: number | null, completed = true) => ({ reps, weightKg, completed });

describe('workout plans & templates', () => {
  beforeEach(async () => {
    await seedExercises();
  });

  it('supports CRUD, duplicate and template filtering', async () => {
    const u = await registerUser();
    const h = auth(u.accessToken);
    const ex = await exerciseIds();

    const created = await api()
      .post('/api/v1/workouts')
      .set(h)
      .send({ name: 'Push Day', exercises: [{ exercise: ex.bench, sets: [{ reps: 8, weightKg: 60 }, { reps: 8, weightKg: 60 }] }, { exercise: ex.pushUp }] });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ name: 'Push Day', isTemplate: false, exerciseCount: 2, setCount: 2, categories: ['chest'] });
    expect(created.body.data.exercises[0].exercise.name).toBe('Barbell Bench Press');
    const id = created.body.data.id;

    const upd = await api().patch(`/api/v1/workouts/${id}`).set(h).send({ name: 'Push Day A', isTemplate: true });
    expect(upd.body.data).toMatchObject({ name: 'Push Day A', isTemplate: true });

    const dup = await api().post(`/api/v1/workouts/${id}/duplicate`).set(h).send({});
    expect(dup.status).toBe(201);
    expect(dup.body.data).toMatchObject({ name: 'Push Day A (copy)', exerciseCount: 2 });

    await api().patch(`/api/v1/workouts/${dup.body.data.id}`).set(h).send({ isTemplate: false });
    const templates = await api().get('/api/v1/workouts?template=true').set(h);
    expect(templates.body.data.map((w: any) => w.id)).toEqual([id]);
    expect((await api().get('/api/v1/workouts').set(h)).body.data).toHaveLength(2);

    expect((await api().delete(`/api/v1/workouts/${id}`).set(h)).status).toBe(200);
    expect((await api().get(`/api/v1/workouts/${id}`).set(h)).status).toBe(404);
  });

  it('rejects unknown exercises and other users', async () => {
    const u = await registerUser();
    const other = await registerUser();
    const ex = await exerciseIds();
    const bad = await api().post('/api/v1/workouts').set(auth(u.accessToken)).send({ name: 'X', exercises: [{ exercise: '000000000000000000000000' }] });
    expect(bad.status).toBe(404);
    expect((await api().post('/api/v1/workouts').set(auth(u.accessToken)).send({ name: '' })).status).toBe(422);

    const w = await api().post('/api/v1/workouts').set(auth(u.accessToken)).send({ name: 'Mine', exercises: [{ exercise: ex.bench }] });
    expect((await api().get(`/api/v1/workouts/${w.body.data.id}`).set(auth(other.accessToken))).status).toBe(404);
    expect((await api().patch(`/api/v1/workouts/${w.body.data.id}`).set(auth(other.accessToken)).send({ name: 'Hacked' })).status).toBe(404);
  });
});

describe('workout sessions', () => {
  beforeEach(async () => {
    await seedExercises();
  });

  it('runs a live session from a plan through completion with PR detection', async () => {
    const u = await registerUser();
    const h = auth(u.accessToken);
    const ex = await exerciseIds();
    const plan = await api()
      .post('/api/v1/workouts')
      .set(h)
      .send({ name: 'Legs', exercises: [{ exercise: ex.squat, sets: [{ reps: 5, weightKg: 100 }, { reps: 5, weightKg: 100 }] }, { exercise: ex.pushUp }] });

    const started = await api().post('/api/v1/sessions').set(h).send({ workoutId: plan.body.data.id });
    expect(started.status).toBe(201);
    const s = started.body.data;
    expect(s).toMatchObject({ name: 'Legs', status: 'in_progress', workoutId: plan.body.data.id });
    expect(s.exercises[0]).toMatchObject({ exerciseName: 'Barbell Back Squat', category: 'legs', exerciseType: 'strength' });
    expect(s.exercises[0].sets).toHaveLength(2);
    expect(s.exercises[0].sets.every((x: any) => x.completed === false)).toBe(true);
    expect(s.exercises[1].sets.length).toBeGreaterThan(0); // recommended sets filled in

    // Only one live session at a time.
    const second = await api().post('/api/v1/sessions').set(h).send({});
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('SESSION_IN_PROGRESS');

    expect((await api().get('/api/v1/sessions/active').set(h)).body.data.id).toBe(s.id);

    // Can't finish with nothing ticked off.
    expect((await api().post(`/api/v1/sessions/${s.id}/complete`).set(h).send({})).status).toBe(422);

    await api()
      .patch(`/api/v1/sessions/${s.id}`)
      .set(h)
      .send({ exercises: [{ exercise: ex.squat, sets: [set(5, 100), set(5, 100), set(5, 100, false)] }, { exercise: ex.pushUp, sets: [set(20, null)] }] });

    const done = await api().post(`/api/v1/sessions/${s.id}/complete`).set(h).send({ durationSeconds: 2700, notes: 'Felt strong' });
    expect(done.status).toBe(200);
    expect(done.body.data.session).toMatchObject({ status: 'completed', durationSeconds: 2700, notes: 'Felt strong', totalSets: 3, totalReps: 30, totalVolumeKg: 1000 });
    expect(done.body.data.session.exercises[0].sets).toHaveLength(2); // unticked set dropped
    expect(done.body.data.newRecords).toEqual([]); // first time = baseline, not a PR
    expect((await api().get('/api/v1/sessions/active').set(h)).body.data).toBeNull();
    expect((await api().get(`/api/v1/workouts/${plan.body.data.id}`).set(h)).body.data.lastPerformedAt).not.toBeNull();

    // Repeat it, lift heavier → PRs.
    const again = await api().post(`/api/v1/sessions/${s.id}/repeat`).set(h).send({});
    expect(again.status).toBe(201);
    expect(again.body.data.exercises[0].sets[0]).toMatchObject({ reps: 5, weightKg: 100, completed: false });
    expect(again.body.data.previous[ex.squat].sets).toHaveLength(2);
    await api()
      .patch(`/api/v1/sessions/${again.body.data.id}`)
      .set(h)
      .send({ exercises: [{ exercise: ex.squat, sets: [set(5, 105), set(3, 105)] }, { exercise: ex.pushUp, sets: [set(18, null)] }] });
    const done2 = await api().post(`/api/v1/sessions/${again.body.data.id}/complete`).set(h).send({});
    const types = done2.body.data.newRecords.map((r: any) => r.type).sort();
    expect(types).toEqual(['estimated_1rm', 'max_weight']); // volume 840 < 1000, reps not beaten
    expect(done2.body.data.newRecords.find((r: any) => r.type === 'max_weight')).toMatchObject({ value: 105, previousValue: 100 });

    const detail = await api().get(`/api/v1/sessions/${again.body.data.id}`).set(h);
    expect(detail.body.data.records).toHaveLength(2);

    const dash = await api().get('/api/v1/dashboard').set(h);
    expect(dash.body.data.totals.personalRecords).toBe(2);

    // Deleting the session removes its PRs.
    await api().delete(`/api/v1/sessions/${again.body.data.id}`).set(h);
    expect((await api().get('/api/v1/dashboard').set(h)).body.data.totals.personalRecords).toBe(0);
  });

  it('logs and edits a past workout, lists history and saves a template', async () => {
    const u = await registerUser();
    const h = auth(u.accessToken);
    const ex = await exerciseIds();
    const startedAt = new Date(Date.now() - 3 * 86_400_000).toISOString();

    const logged = await api()
      .post('/api/v1/sessions')
      .set(h)
      .send({ status: 'completed', name: 'Chest', startedAt, durationSeconds: 1800, exercises: [{ exercise: ex.bench, sets: [set(10, 50), set(8, 55)] }] });
    expect(logged.status).toBe(201);
    expect(logged.body.data).toMatchObject({ status: 'completed', totalVolumeKg: 940, durationSeconds: 1800 });
    expect(new Date(logged.body.data.completedAt).getTime() - new Date(startedAt).getTime()).toBe(1800_000);

    // Logging doesn't block a live session.
    const live = await api().post('/api/v1/sessions').set(h).send({ name: 'Live', exercises: [{ exercise: ex.run, sets: [{ durationSeconds: 600, distanceKm: 2, completed: true }] }] });
    expect(live.status).toBe(201);

    const edited = await api()
      .patch(`/api/v1/sessions/${logged.body.data.id}`)
      .set(h)
      .send({ name: 'Chest & Tris', durationSeconds: 2400, exercises: [{ exercise: ex.bench, sets: [set(10, 60)] }] });
    expect(edited.body.data).toMatchObject({ name: 'Chest & Tris', totalVolumeKg: 600, durationSeconds: 2400 });

    const history = await api().get('/api/v1/sessions').set(h);
    expect(history.body.data).toHaveLength(1); // live session not in completed history
    expect(history.body.data[0]).toMatchObject({ name: 'Chest & Tris', exerciseCount: 1, exerciseNames: ['Barbell Bench Press'], totalSets: 1, totalReps: 10 });

    const byExercise = await api().get(`/api/v1/sessions?exercise=${ex.squat}`).set(h);
    expect(byExercise.body.data).toEqual([]);

    const tpl = await api().post(`/api/v1/sessions/${logged.body.data.id}/template`).set(h).send({ name: 'Chest template' });
    expect(tpl.status).toBe(201);
    const workout = await api().get(`/api/v1/workouts/${tpl.body.data.id}`).set(h);
    expect(workout.body.data).toMatchObject({ name: 'Chest template', isTemplate: true, setCount: 1 });

    const other = await registerUser();
    expect((await api().get(`/api/v1/sessions/${logged.body.data.id}`).set(auth(other.accessToken))).status).toBe(404);
    expect((await api().delete(`/api/v1/sessions/${logged.body.data.id}`).set(auth(other.accessToken))).status).toBe(404);
  });
});
