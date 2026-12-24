import { Exercise } from '../src/models';
import { seedExercises } from '../src/seed/seed';
import { workoutStreaks } from '../src/utils/streaks';
import { api, auth, registerUser } from './helpers';

const DAY = 86_400_000;
const set = (reps: number, weightKg: number | null) => ({ reps, weightKg, completed: true });

async function ids() {
  const [bench, squat, pushUp] = await Promise.all(['Barbell Bench Press', 'Barbell Back Squat', 'Push-Up'].map((name) => Exercise.findOne({ name, createdBy: null }).lean()));
  return { bench: bench!._id.toString(), squat: squat!._id.toString(), pushUp: pushUp!._id.toString() };
}

/** Logs completed workouts `daysAgo` days back (noon UTC), oldest first so PRs build up. */
async function logWorkouts(token: string, entries: { daysAgo: number; exercises: { exercise: string; sets: ReturnType<typeof set>[] }[] }[]) {
  const out = [];
  for (const e of [...entries].sort((a, b) => b.daysAgo - a.daysAgo)) {
    const d = new Date(Date.now() - e.daysAgo * DAY);
    d.setUTCHours(12, 0, 0, 0);
    if (d.getTime() > Date.now()) d.setTime(Date.now() - 60_000);
    const res = await api()
      .post('/api/v1/sessions')
      .set(auth(token))
      .send({ status: 'completed', name: 'W', startedAt: d.toISOString(), durationSeconds: 3000, exercises: e.exercises });
    if (res.status !== 201) throw new Error(JSON.stringify(res.body));
    out.push(res.body.data);
  }
  return out;
}

describe('streaks', () => {
  it('computes day and week streaks in the local calendar', () => {
    const now = new Date('2026-03-18T10:00:00Z'); // Wednesday
    const at = (iso: string) => new Date(iso);
    const s = workoutStreaks([at('2026-03-17T10:00:00Z'), at('2026-03-16T10:00:00Z'), at('2026-03-10T10:00:00Z'), at('2026-03-02T10:00:00Z'), at('2026-02-01T10:00:00Z')], 0, now);
    expect(s.currentDayStreak).toBe(2); // Mon + Tue, today not yet trained
    expect(s.longestDayStreak).toBe(2);
    expect(s.currentWeekStreak).toBe(3); // weeks of Mar 16, Mar 9, Mar 2
    expect(s.longestWeekStreak).toBe(3);
    expect(s.activeDays).toBe(5);
  });
});

describe('analytics, records, goals & calendar', () => {
  beforeEach(async () => {
    await seedExercises();
  });

  it('returns workout analytics and exercise progress', async () => {
    const u = await registerUser();
    const ex = await ids();
    await logWorkouts(u.accessToken, [
      { daysAgo: 14, exercises: [{ exercise: ex.bench, sets: [set(8, 60), set(8, 60)] }, { exercise: ex.squat, sets: [set(5, 100)] }] },
      { daysAgo: 7, exercises: [{ exercise: ex.bench, sets: [set(8, 65), set(6, 70)] }] },
      { daysAgo: 0, exercises: [{ exercise: ex.bench, sets: [set(5, 75)] }, { exercise: ex.pushUp, sets: [set(20, null)] }] },
    ]);

    const a = await api().get('/api/v1/analytics/workouts?range=4w').set(auth(u.accessToken));
    expect(a.status).toBe(200);
    const d = a.body.data;
    expect(d.weeks).toHaveLength(4);
    expect(d.totals).toMatchObject({ workouts: 3, sets: 7, durationSeconds: 9000 });
    expect(d.weeks.reduce((n: number, w: any) => n + w.workouts, 0)).toBe(3);
    expect(d.muscleGroups[0]).toMatchObject({ category: 'chest', sets: 6 });
    expect(d.muscleGroups.find((m: any) => m.category === 'legs')).toMatchObject({ sets: 1, sessions: 1 });
    expect(d.weekdays.reduce((n: number, w: any) => n + w.workouts, 0)).toBe(3);
    expect(d.consistency.activeWeeks).toBe(3);
    expect(d.averages.workoutsPerWeek).toBe(0.8);

    const list = await api().get('/api/v1/analytics/exercises').set(auth(u.accessToken));
    expect(list.body.data.map((e: any) => e.name)).toEqual(expect.arrayContaining(['Barbell Bench Press', 'Barbell Back Squat', 'Push-Up']));
    expect(list.body.data.find((e: any) => e.exerciseId === ex.bench)).toMatchObject({ sessions: 3, maxWeightKg: 75 });

    const p = await api().get(`/api/v1/analytics/exercises/${ex.bench}?range=all`).set(auth(u.accessToken));
    expect(p.status).toBe(200);
    expect(p.body.data.name).toBe('Barbell Bench Press');
    expect(p.body.data.points.map((x: any) => x.maxWeightKg)).toEqual([60, 70, 75]);
    expect(p.body.data.points[0]).toMatchObject({ sets: 2, reps: 16, volumeKg: 960 });
    expect(p.body.data.records.maxWeight.value).toBe(75);
    expect(p.body.data.summary.totalSessions).toBe(3);
    expect(p.body.data.summary.strengthChangePercent).toBeGreaterThan(0);

    const missing = await api().get('/api/v1/analytics/exercises/000000000000000000000000').set(auth(u.accessToken));
    expect(missing.status).toBe(404);
  });

  it('returns records overview and achievement history', async () => {
    const u = await registerUser();
    const ex = await ids();
    await logWorkouts(u.accessToken, [
      { daysAgo: 3, exercises: [{ exercise: ex.bench, sets: [set(8, 60)] }] },
      { daysAgo: 2, exercises: [{ exercise: ex.bench, sets: [set(8, 65)] }] },
      { daysAgo: 1, exercises: [{ exercise: ex.bench, sets: [set(10, 65), set(10, 65)] }] },
    ]);

    const r = await api().get('/api/v1/records').set(auth(u.accessToken));
    expect(r.status).toBe(200);
    const d = r.body.data;
    expect(d.summary).toMatchObject({ totalWorkouts: 3, longestDayStreak: 3, currentDayStreak: 3 });
    expect(d.summary.firstWorkoutAt).not.toBeNull();
    expect(d.bestWorkouts.mostVolume.totalVolumeKg).toBe(1300);
    const bench = d.exercises.find((e: any) => e.exerciseId === ex.bench);
    expect(bench.category).toBe('chest');
    expect(bench.records.max_weight.value).toBe(65);
    expect(bench.records.max_reps.value).toBe(10);

    const h = await api().get('/api/v1/records/history?limit=50').set(auth(u.accessToken));
    expect(h.body.data.every((x: any) => x.previousValue != null)).toBe(true);
    expect(h.body.data.length).toBe(d.summary.personalRecords);
    expect(h.body.data.length).toBeGreaterThan(0);

    // Other users see nothing.
    const other = await registerUser();
    expect((await api().get('/api/v1/records').set(auth(other.accessToken))).body.data.exercises).toEqual([]);
  });

  it('tracks goals with progress, auto-completion and profile sync', async () => {
    const u = await registerUser();
    const h = auth(u.accessToken);
    const ex = await ids();
    await api().patch('/api/v1/users/me').set(h).send({ currentWeightKg: 90 });

    const weight = await api().post('/api/v1/goals').set(h).send({ type: 'target_weight', targetValue: 80 });
    expect(weight.status).toBe(201);
    expect(weight.body.data).toMatchObject({ type: 'target_weight', startValue: 90, currentValue: 90, progressPercent: 0, status: 'active', unit: 'kg' });
    expect((await api().get('/api/v1/users/me').set(h)).body.data.targetWeightKg).toBe(80);

    const weekly = await api().post('/api/v1/goals').set(h).send({ type: 'weekly_workouts', targetValue: 2 });
    expect(weekly.body.data).toMatchObject({ recurring: true, currentValue: 0 });
    expect(weekly.body.data.history).toHaveLength(8);
    expect((await api().get('/api/v1/users/me').set(h)).body.data.preferences.weeklyWorkoutGoal).toBe(2);

    const strength = await api().post('/api/v1/goals').set(h).send({ type: 'exercise_strength', exercise: ex.bench, targetValue: 70 });
    expect(strength.body.data).toMatchObject({ exerciseName: 'Barbell Bench Press', startValue: null, currentValue: null, progressPercent: 0 });
    expect(strength.body.data.title).toContain('Barbell Bench Press');

    // Validation
    expect((await api().post('/api/v1/goals').set(h).send({ type: 'exercise_reps', targetValue: 10 })).status).toBe(422);
    expect((await api().post('/api/v1/goals').set(h).send({ type: 'weekly_workouts', targetValue: 30 })).status).toBe(422);

    // Progress
    await api().post('/api/v1/weights').set(h).send({ weightKg: 85 });
    await logWorkouts(u.accessToken, [{ daysAgo: 0, exercises: [{ exercise: ex.bench, sets: [set(5, 72.5)] }] }]);

    const list = await api().get('/api/v1/goals').set(h);
    const byType = Object.fromEntries(list.body.data.map((g: any) => [g.type, g]));
    expect(byType.target_weight).toMatchObject({ currentValue: 85, progressPercent: 50, status: 'active' });
    expect(byType.weekly_workouts.currentValue).toBe(1);
    expect(byType.exercise_strength).toMatchObject({ currentValue: 72.5, progressPercent: 100, status: 'completed' });
    expect(byType.exercise_strength.completedAt).not.toBeNull();

    // A new weekly goal replaces the old one.
    await api().post('/api/v1/goals').set(h).send({ type: 'weekly_workouts', targetValue: 4 });
    const active = await api().get('/api/v1/goals?status=active').set(h);
    expect(active.body.data.filter((g: any) => g.type === 'weekly_workouts')).toHaveLength(1);
    expect((await api().get(`/api/v1/goals/${weekly.body.data.id}`).set(h)).body.data.status).toBe('abandoned');

    const upd = await api().patch(`/api/v1/goals/${weight.body.data.id}`).set(h).send({ targetValue: 82, title: 'Cut' });
    expect(upd.body.data).toMatchObject({ targetValue: 82, title: 'Cut' });
    expect((await api().patch(`/api/v1/goals/${weight.body.data.id}`).set(h).send({ targetValue: 5 })).status).toBe(422);

    const other = await registerUser();
    expect((await api().get(`/api/v1/goals/${weight.body.data.id}`).set(auth(other.accessToken))).status).toBe(404);
    expect((await api().delete(`/api/v1/goals/${weight.body.data.id}`).set(h)).status).toBe(200);
  });

  it('returns a monthly calendar', async () => {
    const u = await registerUser();
    const ex = await ids();
    const now = new Date();
    const month = now.toISOString().slice(0, 7);
    const dayOfMonth = now.getUTCDate();
    const entries = [{ daysAgo: 0, exercises: [{ exercise: ex.bench, sets: [set(5, 60)] }] }];
    if (dayOfMonth > 2) entries.push({ daysAgo: 1, exercises: [{ exercise: ex.squat, sets: [set(5, 100)] }] });
    await logWorkouts(u.accessToken, entries);

    const c = await api().get(`/api/v1/calendar?month=${month}`).set(auth(u.accessToken));
    expect(c.status).toBe(200);
    expect(c.body.data.month).toBe(month);
    expect(c.body.data.summary.workouts).toBe(entries.length);
    expect(c.body.data.summary.workoutDays).toBe(entries.length);
    expect(c.body.data.summary.restDays).toBe(dayOfMonth - entries.length);
    expect(c.body.data.days[0].workouts[0]).toHaveProperty('name');
    expect(c.body.data.weeks.length).toBeGreaterThanOrEqual(4);

    expect((await api().get('/api/v1/calendar?month=2020-01').set(auth(u.accessToken))).body.data.summary).toMatchObject({ workouts: 0, restDays: 31 });
    expect((await api().get('/api/v1/calendar?month=2026-13').set(auth(u.accessToken))).status).toBe(422);
  });
});
