import { Types } from 'mongoose';
import { Exercise } from '../../models/Exercise';
import { PersonalRecord } from '../../models/PersonalRecord';
import { WorkoutSession } from '../../models/WorkoutSession';
import type { RECORD_TYPES } from '../../models/enums';
import { round } from '../../utils/fitness';
import { paginationMeta } from '../../utils/response';
import { workoutStreaks } from '../../utils/streaks';

type RecordType = (typeof RECORD_TYPES)[number];

interface SetLike {
  reps?: number | null;
  weightKg?: number | null;
  completed?: boolean | null;
}

interface SessionLike {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  startedAt: Date;
  completedAt?: Date | null;
  exercises: { exercise: Types.ObjectId; exerciseName: string; exerciseType?: string | null; sets: SetLike[] }[];
}

interface Best {
  type: RecordType;
  value: number;
  weightKg: number | null;
  reps: number | null;
}

/** Epley formula; only meaningful for low-rep sets, so higher reps are ignored. */
export function estimateOneRepMax(weightKg: number, reps: number): number | null {
  if (weightKg <= 0 || reps < 1 || reps > 12) return null;
  return reps === 1 ? weightKg : round(weightKg * (1 + reps / 30), 1);
}

/**
 * Best performances of one exercise within one session. Cardio is skipped (no comparable metric);
 * weight-based records need at least one loaded set, so bodyweight moves track max reps.
 */
export function sessionBests(exerciseType: string | null | undefined, sets: SetLike[]): Best[] {
  if (exerciseType === 'cardio') return [];
  const done = sets.filter((s) => s.completed !== false && (s.reps ?? 0) > 0);
  if (!done.length) return [];

  const bests: Best[] = [];
  const byReps = done.reduce((a, b) => ((b.reps ?? 0) > (a.reps ?? 0) ? b : a));
  bests.push({ type: 'max_reps', value: byReps.reps!, weightKg: byReps.weightKg ?? null, reps: byReps.reps! });

  const loaded = done.filter((s) => (s.weightKg ?? 0) > 0);
  if (loaded.length) {
    const heaviest = loaded.reduce((a, b) => (b.weightKg! > a.weightKg! || (b.weightKg === a.weightKg && b.reps! > a.reps!) ? b : a));
    bests.push({ type: 'max_weight', value: heaviest.weightKg!, weightKg: heaviest.weightKg!, reps: heaviest.reps! });

    const volume = round(loaded.reduce((n, s) => n + s.reps! * s.weightKg!, 0), 1);
    bests.push({ type: 'max_volume', value: volume, weightKg: null, reps: null });

    let e1rm: Best | null = null;
    for (const s of loaded) {
      const v = estimateOneRepMax(s.weightKg!, s.reps!);
      if (v != null && (!e1rm || v > e1rm.value)) e1rm = { type: 'estimated_1rm', value: v, weightKg: s.weightKg!, reps: s.reps! };
    }
    if (e1rm) bests.push(e1rm);
  }
  return bests;
}

/**
 * (Re)computes the personal records set by a completed session. Any records previously attributed
 * to it are removed first, so this is safe to call again after the session is edited.
 * A first-ever performance is stored with previousValue = null (a baseline, not shown as a PR).
 * Returns the records that beat an earlier best.
 */
export async function detectSessionRecords(session: SessionLike) {
  await PersonalRecord.deleteMany({ session: session._id });

  // The same exercise can appear twice in one session; merge its sets.
  const byExercise = new Map<string, { name: string; type?: string | null; sets: SetLike[] }>();
  for (const ex of session.exercises) {
    const key = ex.exercise.toString();
    const entry = byExercise.get(key) ?? { name: ex.exerciseName, type: ex.exerciseType, sets: [] };
    entry.sets.push(...ex.sets);
    byExercise.set(key, entry);
  }

  const achievedAt = session.completedAt ?? session.startedAt;
  const created = [];
  for (const [exerciseId, ex] of byExercise) {
    for (const best of sessionBests(ex.type, ex.sets)) {
      const previous = await PersonalRecord.findOne({ user: session.user, exercise: exerciseId, type: best.type }).sort({ value: -1 }).lean();
      if (previous && best.value <= previous.value + 1e-9) continue;
      created.push(
        await PersonalRecord.create({
          user: session.user,
          exercise: exerciseId,
          exerciseName: ex.name,
          type: best.type,
          value: best.value,
          weightKg: best.weightKg,
          reps: best.reps,
          previousValue: previous?.value ?? null,
          session: session._id,
          achievedAt,
        }),
      );
    }
  }
  return created.filter((r) => r.previousValue != null).map(serializeRecord);
}

export function serializeRecord(r: {
  _id: Types.ObjectId;
  exercise: Types.ObjectId;
  exerciseName: string;
  type: string;
  value: number;
  weightKg?: number | null;
  reps?: number | null;
  previousValue?: number | null;
  achievedAt: Date;
}) {
  return {
    id: r._id.toString(),
    exerciseId: r.exercise.toString(),
    exerciseName: r.exerciseName,
    type: r.type,
    value: r.value,
    weightKg: r.weightKg ?? null,
    reps: r.reps ?? null,
    previousValue: r.previousValue ?? null,
    achievedAt: r.achievedAt,
  };
}

/* ───────────── Personal records screen ───────────── */

type BestDoc = { value: number; weightKg: number | null; reps: number | null; achievedAt: Date };

/**
 * Current bests per exercise (including first-time baselines, which are the best so far),
 * all-time achievements and streaks.
 */
export async function recordsOverview(userIdStr: string, tzOffset: number) {
  const userId = new Types.ObjectId(userIdStr);
  const [rows, totals, sessionDates, heaviest, longest, mostSets, recordCount] = await Promise.all([
    PersonalRecord.aggregate<{ _id: { exercise: Types.ObjectId; type: RecordType }; exerciseName: string } & BestDoc>([
      { $match: { user: userId } },
      { $sort: { value: -1, achievedAt: 1 } },
      {
        $group: {
          _id: { exercise: '$exercise', type: '$type' },
          exerciseName: { $first: '$exerciseName' },
          value: { $first: '$value' },
          weightKg: { $first: '$weightKg' },
          reps: { $first: '$reps' },
          achievedAt: { $first: '$achievedAt' },
        },
      },
    ]),
    WorkoutSession.aggregate<{ workouts: number; volumeKg: number; durationSeconds: number; sets: number; reps: number; first: Date }>([
      { $match: { user: userId, status: 'completed' } },
      {
        $group: {
          _id: null,
          workouts: { $sum: 1 },
          volumeKg: { $sum: '$totalVolumeKg' },
          durationSeconds: { $sum: '$durationSeconds' },
          sets: { $sum: '$totalSets' },
          reps: { $sum: '$totalReps' },
          first: { $min: '$startedAt' },
        },
      },
    ]),
    WorkoutSession.find({ user: userId, status: 'completed' }).select('startedAt').lean(),
    WorkoutSession.findOne({ user: userId, status: 'completed', totalVolumeKg: { $gt: 0 } }).sort({ totalVolumeKg: -1 }).select(BEST_SESSION_FIELDS).lean(),
    WorkoutSession.findOne({ user: userId, status: 'completed', durationSeconds: { $gt: 0 } }).sort({ durationSeconds: -1 }).select(BEST_SESSION_FIELDS).lean(),
    WorkoutSession.findOne({ user: userId, status: 'completed', totalSets: { $gt: 0 } }).sort({ totalSets: -1 }).select(BEST_SESSION_FIELDS).lean(),
    PersonalRecord.countDocuments({ user: userId, previousValue: { $ne: null } }),
  ]);

  const ids = [...new Set(rows.map((r) => r._id.exercise.toString()))];
  const exercises = await Exercise.find({ _id: { $in: ids } }).select('category type').lean();
  const meta = new Map(exercises.map((e) => [e._id.toString(), e]));

  const byExercise = new Map<string, { exerciseId: string; exerciseName: string; category: string | null; type: string | null; lastAchievedAt: Date; records: Partial<Record<RecordType, BestDoc>> }>();
  for (const r of rows) {
    const id = r._id.exercise.toString();
    const entry = byExercise.get(id) ?? {
      exerciseId: id,
      exerciseName: r.exerciseName,
      category: meta.get(id)?.category ?? null,
      type: meta.get(id)?.type ?? null,
      lastAchievedAt: r.achievedAt,
      records: {},
    };
    entry.records[r._id.type] = { value: r.value, weightKg: r.weightKg ?? null, reps: r.reps ?? null, achievedAt: r.achievedAt };
    if (r.achievedAt > entry.lastAchievedAt) entry.lastAchievedAt = r.achievedAt;
    byExercise.set(id, entry);
  }

  const t = totals[0];
  return {
    summary: {
      totalWorkouts: t?.workouts ?? 0,
      totalVolumeKg: round(t?.volumeKg ?? 0, 1),
      totalDurationSeconds: t?.durationSeconds ?? 0,
      totalSets: t?.sets ?? 0,
      totalReps: t?.reps ?? 0,
      firstWorkoutAt: t?.first ?? null,
      personalRecords: recordCount,
      ...workoutStreaks(sessionDates.map((s) => s.startedAt), tzOffset),
    },
    bestWorkouts: {
      mostVolume: heaviest ? bestSession(heaviest) : null,
      longest: longest ? bestSession(longest) : null,
      mostSets: mostSets ? bestSession(mostSets) : null,
    },
    exercises: [...byExercise.values()].sort((a, b) => b.lastAchievedAt.getTime() - a.lastAchievedAt.getTime()),
  };
}

const BEST_SESSION_FIELDS = 'name startedAt durationSeconds totalSets totalReps totalVolumeKg';

function bestSession(s: { _id: Types.ObjectId; name: string; startedAt: Date; durationSeconds?: number | null; totalSets?: number | null; totalReps?: number | null; totalVolumeKg?: number | null }) {
  return {
    id: s._id.toString(),
    name: s.name,
    startedAt: s.startedAt,
    durationSeconds: s.durationSeconds ?? 0,
    totalSets: s.totalSets ?? 0,
    totalReps: s.totalReps ?? 0,
    totalVolumeKg: s.totalVolumeKg ?? 0,
  };
}

/** Achievement history: every record that beat an earlier best, newest first. */
export async function recordHistory(userId: string, page: number, limit: number, exerciseId?: string) {
  const filter: Record<string, unknown> = { user: userId, previousValue: { $ne: null } };
  if (exerciseId) filter.exercise = exerciseId;
  const [rows, total] = await Promise.all([
    PersonalRecord.find(filter).sort({ achievedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    PersonalRecord.countDocuments(filter),
  ]);
  return { items: rows.map(serializeRecord), meta: paginationMeta(page, limit, total) };
}
