import { Types } from 'mongoose';
import { PersonalRecord } from '../../models/PersonalRecord';
import type { RECORD_TYPES } from '../../models/enums';
import { round } from '../../utils/fitness';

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
