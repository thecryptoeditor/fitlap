import { WorkoutSession } from '../src/models';
import { api, auth, registerUser } from './helpers';

describe('dashboard', () => {
  it('returns empty-state friendly data for a new user', async () => {
    const u = await registerUser();
    const res = await api().get('/api/v1/dashboard?tzOffset=-330').set(auth(u.accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data.week.days).toHaveLength(7);
    expect(res.body.data.totals.workouts).toBe(0);
    expect(res.body.data.weight.currentKg).toBeNull();
    expect(res.body.data.recentActivities).toEqual([]);
  });

  it('aggregates completed sessions and weight data', async () => {
    const u = await registerUser();
    await api().patch('/api/v1/users/me').set(auth(u.accessToken)).send({ currentWeightKg: 80, targetWeightKg: 75, heightCm: 175 });
    const s = new WorkoutSession({
      user: u.user.id,
      name: 'Push Day',
      status: 'completed',
      startedAt: new Date(),
      completedAt: new Date(),
      durationSeconds: 3000,
      exercises: [
        {
          exercise: '000000000000000000000001',
          exerciseName: 'Bench',
          category: 'chest',
          sets: [
            { reps: 10, weightKg: 60 },
            { reps: 8, weightKg: 70 },
            { reps: 8, weightKg: 70, completed: false },
          ],
        },
      ],
    });
    await s.save();

    const res = await api().get('/api/v1/dashboard').set(auth(u.accessToken));
    const d = res.body.data;
    expect(d.totals).toMatchObject({ workouts: 1, sets: 2, reps: 18, volumeKg: 1160 });
    expect(d.today.activeMinutes).toBe(50);
    expect(d.week.workouts).toBe(1);
    expect(d.week.days.reduce((n: number, x: any) => n + x.workouts, 0)).toBe(1);
    expect(d.weight).toMatchObject({ currentKg: 80, targetKg: 75, differenceKg: 5 });
    expect(d.weight.trend).toHaveLength(1);
    expect(d.recentActivities[0]).toMatchObject({ name: 'Push Day', exerciseCount: 1, categories: ['chest'] });
    expect(d.dailyGoals.find((g: any) => g.key === 'log_weight').current).toBe(1);
  });
});
