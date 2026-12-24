import { Types } from 'mongoose';
import { PersonalRecord, User, WeightRecord, WorkoutSession } from '../../models';
import { ApiError } from '../../utils/ApiError';
import { addDays, bmiCategory, calculateBmi, localDateKey, progressTowards, round, startOfDay, startOfWeek } from '../../utils/fitness';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface SessionTotals {
  workouts: number;
  durationSeconds: number;
  sets: number;
  reps: number;
  volumeKg: number;
}

async function totalsBetween(userId: Types.ObjectId, from?: Date, to?: Date): Promise<SessionTotals> {
  const match: Record<string, unknown> = { user: userId, status: 'completed' };
  if (from || to) match.startedAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lt: to } : {}) };
  const [agg] = await WorkoutSession.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        workouts: { $sum: 1 },
        durationSeconds: { $sum: '$durationSeconds' },
        sets: { $sum: '$totalSets' },
        reps: { $sum: '$totalReps' },
        volumeKg: { $sum: '$totalVolumeKg' },
      },
    },
  ]);
  return {
    workouts: agg?.workouts ?? 0,
    durationSeconds: agg?.durationSeconds ?? 0,
    sets: agg?.sets ?? 0,
    reps: agg?.reps ?? 0,
    volumeKg: round(agg?.volumeKg ?? 0, 1),
  };
}

/** Everything the Home tab needs in a single request. */
export async function getDashboard(userIdStr: string, tzOffset: number) {
  const userId = new Types.ObjectId(userIdStr);
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User');

  const now = new Date();
  const todayStart = startOfDay(now, tzOffset);
  const weekStart = startOfWeek(now, tzOffset);
  const weekEnd = addDays(weekStart, 7);
  const thirtyDaysAgo = addDays(todayStart, -29);

  const [today, week, allTime, weekSessions, recent, weights, prCount, recentPRs, weightLoggedToday] = await Promise.all([
    totalsBetween(userId, todayStart, addDays(todayStart, 1)),
    totalsBetween(userId, weekStart, weekEnd),
    totalsBetween(userId),
    WorkoutSession.find({ user: userId, status: 'completed', startedAt: { $gte: weekStart, $lt: weekEnd } })
      .select('startedAt durationSeconds totalVolumeKg')
      .lean(),
    WorkoutSession.find({ user: userId, status: 'completed' })
      .sort({ startedAt: -1 })
      .limit(5)
      .select('name startedAt completedAt durationSeconds totalSets totalReps totalVolumeKg exercises.exerciseName exercises.category')
      .lean(),
    WeightRecord.find({ user: userId, recordedAt: { $gte: thirtyDaysAgo } })
      .sort({ recordedAt: 1 })
      .select('weightKg recordedAt')
      .lean(),
    // Only count records that beat an earlier best (a first-ever lift is a baseline, not a PR).
    PersonalRecord.countDocuments({ user: userId, previousValue: { $ne: null } }),
    PersonalRecord.find({ user: userId, previousValue: { $ne: null } }).sort({ achievedAt: -1 }).limit(3).lean(),
    WeightRecord.exists({ user: userId, recordedAt: { $gte: todayStart, $lt: addDays(todayStart, 1) } }),
  ]);

  // Weekly activity: one bucket per local day, Monday → Sunday.
  const days = DAY_LABELS.map((label, i) => {
    const date = addDays(weekStart, i);
    return { date: localDateKey(date, tzOffset), label, workouts: 0, durationSeconds: 0, volumeKg: 0 };
  });
  const byKey = new Map(days.map((d) => [d.date, d]));
  for (const s of weekSessions) {
    const bucket = byKey.get(localDateKey(s.startedAt, tzOffset));
    if (!bucket) continue;
    bucket.workouts += 1;
    bucket.durationSeconds += s.durationSeconds ?? 0;
    bucket.volumeKg = round(bucket.volumeKg + (s.totalVolumeKg ?? 0), 1);
  }

  const weeklyGoal = user.preferences?.weeklyWorkoutGoal ?? 3;
  const dailyMinutesGoal = user.preferences?.dailyActivityGoalMinutes ?? 30;
  const activeMinutesToday = Math.round(today.durationSeconds / 60);
  const bmi = calculateBmi(user.currentWeightKg, user.heightCm);
  const first = weights[0];
  const last = weights[weights.length - 1];

  return {
    user: { name: user.name, avatarUrl: user.avatarUrl ?? null, unit: user.preferences?.unit ?? 'kg' },
    weight: {
      currentKg: user.currentWeightKg ?? null,
      targetKg: user.targetWeightKg ?? null,
      startingKg: user.startingWeightKg ?? null,
      // Positive = still above target (needs to lose), negative = below target (needs to gain).
      differenceKg:
        user.currentWeightKg != null && user.targetWeightKg != null ? round(user.currentWeightKg - user.targetWeightKg, 1) : null,
      progressPercent: progressTowards(user.startingWeightKg, user.currentWeightKg, user.targetWeightKg),
      bmi,
      bmiCategory: bmiCategory(bmi),
      change30dKg: first && last && first !== last ? round(last.weightKg - first.weightKg, 1) : null,
      trend: weights.map((w) => ({ date: w.recordedAt, weightKg: w.weightKg })),
    },
    today: { ...today, activeMinutes: activeMinutesToday },
    week: { ...week, goal: weeklyGoal, days },
    totals: { ...allTime, personalRecords: prCount },
    dailyGoals: [
      { key: 'workout', label: 'Complete a workout', current: Math.min(today.workouts, 1), target: 1, unit: '' },
      { key: 'active_minutes', label: 'Active minutes', current: activeMinutesToday, target: dailyMinutesGoal, unit: 'min' },
      { key: 'log_weight', label: 'Log your weight', current: weightLoggedToday ? 1 : 0, target: 1, unit: '' },
    ],
    recentActivities: recent.map((s) => ({
      id: s._id.toString(),
      name: s.name,
      startedAt: s.startedAt,
      completedAt: s.completedAt,
      durationSeconds: s.durationSeconds,
      totalSets: s.totalSets,
      totalReps: s.totalReps,
      totalVolumeKg: s.totalVolumeKg,
      exerciseCount: s.exercises.length,
      categories: [...new Set(s.exercises.map((e) => e.category))],
    })),
    recentRecords: recentPRs.map((r) => ({
      id: r._id.toString(),
      exerciseName: r.exerciseName,
      type: r.type,
      value: r.value,
      weightKg: r.weightKg,
      reps: r.reps,
      achievedAt: r.achievedAt,
    })),
  };
}
