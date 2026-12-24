import { Types } from 'mongoose';
import { PersonalRecord, User, WeightRecord, WorkoutSession } from '../../models';
import { EXERCISE_CATEGORIES } from '../../models/enums';
import { ApiError } from '../../utils/ApiError';
import { addDays, localDateKey, progressTowards, round, startOfMonth, startOfWeek } from '../../utils/fitness';
import { workoutStreaks } from '../../utils/streaks';
import { estimateOneRepMax } from '../records/record.service';
import type { AnalyticsRange } from './analytics.schemas';

const WEEKS: Record<Exclude<AnalyticsRange, 'all'>, number> = { '4w': 4, '12w': 12, '6m': 26, '1y': 52 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** "Mar 4" for a local date key. */
const keyLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${Number(key.slice(8, 10))}`;

/** Adds one calendar month to the first-of-month instant `d` (in the user's local calendar). */
function nextMonth(d: Date, tzOffset: number): Date {
  return startOfMonth(addDays(d, 32), tzOffset);
}

async function firstSessionDate(userId: Types.ObjectId) {
  const first = await WorkoutSession.findOne({ user: userId, status: 'completed' }).sort({ startedAt: 1 }).select('startedAt').lean();
  return first?.startedAt ?? null;
}

/** Start of the analysis window: N weeks back from this week, or the first workout for "all". */
async function rangeStart(userId: Types.ObjectId, range: AnalyticsRange, tzOffset: number, now: Date) {
  const thisWeek = startOfWeek(now, tzOffset);
  if (range !== 'all') return addDays(thisWeek, -7 * (WEEKS[range] - 1));
  const first = await firstSessionDate(userId);
  return first ? startOfWeek(first, tzOffset) : thisWeek;
}

/** Workout analytics for the Progress → Analytics tab. */
export async function workoutOverview(userIdStr: string, range: AnalyticsRange, tzOffset: number) {
  const userId = new Types.ObjectId(userIdStr);
  const user = await User.findById(userId).select('preferences').lean();
  if (!user) throw ApiError.notFound('User');
  const weeklyGoal = user.preferences?.weeklyWorkoutGoal ?? 3;

  const now = new Date();
  const from = await rangeStart(userId, range, tzOffset, now);
  const thisWeek = startOfWeek(now, tzOffset);

  const [sessions, allDates] = await Promise.all([
    WorkoutSession.find({ user: userId, status: 'completed', startedAt: { $gte: from } })
      .select('startedAt durationSeconds totalSets totalReps totalVolumeKg exercises.category exercises.sets.completed')
      .lean(),
    WorkoutSession.find({ user: userId, status: 'completed' }).select('startedAt').lean(),
  ]);

  // Weekly buckets, oldest → newest.
  const weeks: { weekStart: string; label: string; workouts: number; durationSeconds: number; volumeKg: number; sets: number }[] = [];
  for (let w = from; w <= thisWeek; w = addDays(w, 7)) {
    const key = localDateKey(w, tzOffset);
    weeks.push({ weekStart: key, label: keyLabel(key), workouts: 0, durationSeconds: 0, volumeKg: 0, sets: 0 });
  }
  const weekIndex = new Map(weeks.map((w, i) => [w.weekStart, i]));

  // Monthly buckets covering the same window.
  const months: { month: string; label: string; workouts: number; durationSeconds: number; volumeKg: number; sets: number }[] = [];
  for (let m = startOfMonth(from, tzOffset); m <= now; m = nextMonth(m, tzOffset)) {
    const key = localDateKey(m, tzOffset).slice(0, 7);
    months.push({ month: key, label: MONTHS[Number(key.slice(5, 7)) - 1], workouts: 0, durationSeconds: 0, volumeKg: 0, sets: 0 });
  }
  const monthIndex = new Map(months.map((m, i) => [m.month, i]));

  const muscle = new Map<string, { sets: number; sessions: number }>();
  const weekday = WEEKDAYS.map((label) => ({ label, workouts: 0 }));
  const totals = { workouts: 0, durationSeconds: 0, sets: 0, reps: 0, volumeKg: 0 };

  for (const s of sessions) {
    totals.workouts += 1;
    totals.durationSeconds += s.durationSeconds ?? 0;
    totals.sets += s.totalSets ?? 0;
    totals.reps += s.totalReps ?? 0;
    totals.volumeKg += s.totalVolumeKg ?? 0;

    const dayKey = localDateKey(s.startedAt, tzOffset);
    const wk = weeks[weekIndex.get(localDateKey(startOfWeek(s.startedAt, tzOffset), tzOffset)) ?? -1];
    const mo = months[monthIndex.get(dayKey.slice(0, 7)) ?? -1];
    for (const bucket of [wk, mo]) {
      if (!bucket) continue;
      bucket.workouts += 1;
      bucket.durationSeconds += s.durationSeconds ?? 0;
      bucket.volumeKg = round(bucket.volumeKg + (s.totalVolumeKg ?? 0), 1);
      bucket.sets += s.totalSets ?? 0;
    }
    weekday[(new Date(`${dayKey}T00:00:00Z`).getUTCDay() + 6) % 7].workouts += 1;

    const seen = new Set<string>();
    for (const e of s.exercises) {
      const m = muscle.get(e.category) ?? { sets: 0, sessions: 0 };
      m.sets += e.sets.filter((x) => x.completed !== false).length;
      if (!seen.has(e.category)) m.sessions += 1;
      seen.add(e.category);
      muscle.set(e.category, m);
    }
  }

  const totalMuscleSets = [...muscle.values()].reduce((n, m) => n + m.sets, 0);
  const muscleGroups = EXERCISE_CATEGORIES.map((category) => {
    const m = muscle.get(category) ?? { sets: 0, sessions: 0 };
    return { category, sets: m.sets, sessions: m.sessions, percent: totalMuscleSets ? round((m.sets / totalMuscleSets) * 100, 0) : 0 };
  })
    .filter((m) => m.sets > 0)
    .sort((a, b) => b.sets - a.sets);

  const weekCount = weeks.length;
  const activeWeeks = weeks.filter((w) => w.workouts > 0).length;
  const streaks = workoutStreaks(
    allDates.map((d) => d.startedAt),
    tzOffset,
    now,
  );

  return {
    range,
    from,
    totals: { ...totals, volumeKg: round(totals.volumeKg, 1) },
    averages: {
      workoutsPerWeek: weekCount ? round(totals.workouts / weekCount, 1) : 0,
      workoutsPerMonth: months.length ? round(totals.workouts / months.length, 1) : 0,
      durationSecondsPerWorkout: totals.workouts ? Math.round(totals.durationSeconds / totals.workouts) : 0,
      volumeKgPerWorkout: totals.workouts ? round(totals.volumeKg / totals.workouts, 1) : 0,
    },
    consistency: {
      weeks: weekCount,
      activeWeeks,
      percent: weekCount ? round((activeWeeks / weekCount) * 100, 0) : 0,
      weeklyGoal,
      weeksMeetingGoal: weeks.filter((w) => w.workouts >= weeklyGoal).length,
      ...streaks,
    },
    weeks,
    months,
    muscleGroups,
    weekdays: weekday,
  };
}

/** Exercises the user has performed, most recent first (for the exercise progress picker). */
export async function performedExercises(userIdStr: string) {
  const userId = new Types.ObjectId(userIdStr);
  const rows = await WorkoutSession.aggregate<{ _id: Types.ObjectId; name: string; category: string; type: string; sessions: number; sets: number; lastPerformedAt: Date }>([
    { $match: { user: userId, status: 'completed' } },
    { $sort: { startedAt: -1 } },
    { $unwind: '$exercises' },
    {
      $group: {
        _id: '$exercises.exercise',
        name: { $first: '$exercises.exerciseName' },
        category: { $first: '$exercises.category' },
        type: { $first: '$exercises.exerciseType' },
        sessions: { $sum: 1 },
        sets: { $sum: { $size: '$exercises.sets' } },
        lastPerformedAt: { $first: '$startedAt' },
      },
    },
    { $sort: { lastPerformedAt: -1 } },
  ]);
  const bests = await PersonalRecord.aggregate<{ _id: Types.ObjectId; value: number }>([
    { $match: { user: userId, type: 'max_weight' } },
    { $group: { _id: '$exercise', value: { $max: '$value' } } },
  ]);
  const bestBy = new Map(bests.map((b) => [b._id.toString(), b.value]));
  return rows.map((r) => ({
    exerciseId: r._id.toString(),
    name: r.name,
    category: r.category,
    type: r.type ?? 'strength',
    sessions: r.sessions,
    sets: r.sets,
    lastPerformedAt: r.lastPerformedAt,
    maxWeightKg: bestBy.get(r._id.toString()) ?? null,
  }));
}

/** Per-session performance history for one exercise, plus its current bests. */
export async function exerciseProgress(userIdStr: string, exerciseId: string, range: AnalyticsRange, tzOffset: number) {
  const userId = new Types.ObjectId(userIdStr);
  const exId = new Types.ObjectId(exerciseId);
  const now = new Date();
  const from = range === 'all' ? null : addDays(startOfWeek(now, tzOffset), -7 * (WEEKS[range] - 1));

  const [sessions, allCount, firstEver, records] = await Promise.all([
    WorkoutSession.find({ user: userId, status: 'completed', 'exercises.exercise': exId, ...(from ? { startedAt: { $gte: from } } : {}) })
      .sort({ startedAt: 1 })
      .select('name startedAt exercises')
      .lean(),
    WorkoutSession.countDocuments({ user: userId, status: 'completed', 'exercises.exercise': exId }),
    WorkoutSession.findOne({ user: userId, status: 'completed', 'exercises.exercise': exId }).sort({ startedAt: 1 }).select('startedAt').lean(),
    PersonalRecord.aggregate<{ _id: string; value: number; weightKg: number | null; reps: number | null; achievedAt: Date; exerciseName: string }>([
      { $match: { user: userId, exercise: exId } },
      { $sort: { value: -1, achievedAt: 1 } },
      { $group: { _id: '$type', value: { $first: '$value' }, weightKg: { $first: '$weightKg' }, reps: { $first: '$reps' }, achievedAt: { $first: '$achievedAt' }, exerciseName: { $first: '$exerciseName' } } },
    ]),
  ]);

  let name: string | null = records[0]?.exerciseName ?? null;
  let category: string | null = null;
  let type: string | null = null;

  const points = sessions.map((s) => {
    const entries = s.exercises.filter((e) => e.exercise.toString() === exerciseId);
    name ??= entries[0]?.exerciseName ?? null;
    category ??= entries[0]?.category ?? null;
    type ??= entries[0]?.exerciseType ?? null;
    const sets = entries.flatMap((e) => e.sets).filter((x) => x.completed !== false);
    let maxWeight = 0;
    let e1rm = 0;
    let volume = 0;
    let reps = 0;
    let maxReps = 0;
    let bestSet: { reps: number; weightKg: number | null } | null = null;
    let durationSeconds = 0;
    let distanceKm = 0;
    for (const x of sets) {
      const r = x.reps ?? 0;
      const w = x.weightKg ?? 0;
      reps += r;
      maxReps = Math.max(maxReps, r);
      volume += r * w;
      durationSeconds += x.durationSeconds ?? 0;
      distanceKm += x.distanceKm ?? 0;
      if (w > maxWeight || (w === maxWeight && r > (bestSet?.reps ?? 0))) {
        maxWeight = w;
        bestSet = { reps: r, weightKg: x.weightKg ?? null };
      }
      e1rm = Math.max(e1rm, estimateOneRepMax(w, r) ?? 0);
    }
    return {
      sessionId: s._id.toString(),
      sessionName: s.name,
      date: s.startedAt,
      sets: sets.length,
      reps,
      maxReps,
      maxWeightKg: maxWeight || null,
      estimated1rmKg: e1rm || null,
      volumeKg: round(volume, 1),
      durationSeconds,
      distanceKm: round(distanceKm, 2),
      bestSet,
    };
  });

  if (!name && !allCount) throw ApiError.notFound('Exercise history');

  const firstE1rm = points.find((p) => p.estimated1rmKg)?.estimated1rmKg ?? null;
  const lastE1rm = [...points].reverse().find((p) => p.estimated1rmKg)?.estimated1rmKg ?? null;
  const firstVol = points[0]?.volumeKg ?? null;
  const lastVol = points[points.length - 1]?.volumeKg ?? null;
  const weeksSinceFirst = firstEver ? Math.max(1, (now.getTime() - firstEver.startedAt.getTime()) / (7 * 86_400_000)) : 1;

  const best = Object.fromEntries(records.map((r) => [r._id, { value: r.value, weightKg: r.weightKg, reps: r.reps, achievedAt: r.achievedAt }]));

  return {
    exerciseId,
    name,
    category,
    type: type ?? 'strength',
    range,
    points,
    summary: {
      totalSessions: allCount,
      sessionsInRange: points.length,
      perWeek: round(allCount / weeksSinceFirst, 1),
      firstPerformedAt: firstEver?.startedAt ?? null,
      lastPerformedAt: points[points.length - 1]?.date ?? null,
      strengthChangePercent: firstE1rm && lastE1rm && points.length > 1 ? round(((lastE1rm - firstE1rm) / firstE1rm) * 100, 1) : null,
      volumeChangePercent: firstVol && lastVol != null && points.length > 1 ? round(((lastVol - firstVol) / firstVol) * 100, 1) : null,
    },
    records: {
      maxWeight: best.max_weight ?? null,
      maxReps: best.max_reps ?? null,
      maxVolume: best.max_volume ?? null,
      estimated1rm: best.estimated_1rm ?? null,
    },
  };
}

/** Weekly / monthly average weight and change percentages. */
export async function weightAnalytics(userIdStr: string, tzOffset: number) {
  const userId = new Types.ObjectId(userIdStr);
  const user = await User.findById(userId).select('currentWeightKg startingWeightKg targetWeightKg').lean();
  if (!user) throw ApiError.notFound('User');
  const now = new Date();
  const thisWeek = startOfWeek(now, tzOffset);
  const weeksFrom = addDays(thisWeek, -7 * 11);
  const monthsFrom = startOfMonth(addDays(startOfMonth(now, tzOffset), -330), tzOffset);
  const from = weeksFrom < monthsFrom ? weeksFrom : monthsFrom;

  const records = await WeightRecord.find({ user: userId, recordedAt: { $gte: from } }).sort({ recordedAt: 1 }).select('weightKg recordedAt').lean();

  const weekly: { weekStart: string; label: string; averageKg: number | null; entries: number }[] = [];
  for (let w = weeksFrom; w <= thisWeek; w = addDays(w, 7)) {
    const key = localDateKey(w, tzOffset);
    weekly.push({ weekStart: key, label: keyLabel(key), averageKg: null, entries: 0 });
  }
  const monthly: { month: string; label: string; averageKg: number | null; entries: number }[] = [];
  for (let m = monthsFrom; m <= now; m = nextMonth(m, tzOffset)) {
    const key = localDateKey(m, tzOffset).slice(0, 7);
    monthly.push({ month: key, label: MONTHS[Number(key.slice(5, 7)) - 1], averageKg: null, entries: 0 });
  }

  const sums = new Map<string, number>();
  const add = (bucket: { averageKg: number | null; entries: number }, id: string, kg: number) => {
    sums.set(id, (sums.get(id) ?? 0) + kg);
    bucket.entries += 1;
    bucket.averageKg = round(sums.get(id)! / bucket.entries, 2);
  };
  const weekBy = new Map(weekly.map((w) => [w.weekStart, w]));
  const monthBy = new Map(monthly.map((m) => [m.month, m]));
  for (const r of records) {
    const wk = weekBy.get(localDateKey(startOfWeek(r.recordedAt, tzOffset), tzOffset));
    if (wk) add(wk, `w${wk.weekStart}`, r.weightKg);
    const mo = monthBy.get(localDateKey(r.recordedAt, tzOffset).slice(0, 7));
    if (mo) add(mo, `m${mo.month}`, r.weightKg);
  }

  /** % change between the last two periods that have data. */
  const lastChange = (list: { averageKg: number | null }[]) => {
    const withData = list.filter((x) => x.averageKg != null);
    if (withData.length < 2) return null;
    const [a, b] = withData.slice(-2);
    return { fromKg: a.averageKg!, toKg: b.averageKg!, changeKg: round(b.averageKg! - a.averageKg!, 2), changePercent: round(((b.averageKg! - a.averageKg!) / a.averageKg!) * 100, 2) };
  };

  const current = user.currentWeightKg ?? null;
  const starting = user.startingWeightKg ?? null;
  return {
    weekly,
    monthly,
    weekChange: lastChange(weekly),
    monthChange: lastChange(monthly),
    overall: {
      currentKg: current,
      startingKg: starting,
      targetKg: user.targetWeightKg ?? null,
      changeKg: current != null && starting != null ? round(current - starting, 2) : null,
      changePercent: current != null && starting ? round(((current - starting) / starting) * 100, 1) : null,
      progressPercent: progressTowards(starting, current, user.targetWeightKg),
    },
  };
}
