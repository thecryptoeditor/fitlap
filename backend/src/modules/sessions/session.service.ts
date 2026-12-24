import { Types } from 'mongoose';
import { PersonalRecord } from '../../models/PersonalRecord';
import { Workout } from '../../models/Workout';
import { WorkoutSession } from '../../models/WorkoutSession';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/response';
import { resolveExercises } from '../exercises/exercise.service';
import { detectSessionRecords, serializeRecord } from '../records/record.service';
import type { ListSessionsQuery, SessionExerciseInput, StartSessionBody, UpdateSessionBody } from './session.schemas';

const MAX_DURATION = 24 * 3600;

type SessionDoc = InstanceType<typeof WorkoutSession>;
type SetFields = { reps?: number | null; weightKg?: number | null; durationSeconds?: number | null; distanceKm?: number | null; restSeconds?: number | null; completed?: boolean | null };

const pickSet = (s: SetFields) => ({
  reps: s.reps ?? null,
  weightKg: s.weightKg ?? null,
  durationSeconds: s.durationSeconds ?? null,
  distanceKm: s.distanceKm ?? null,
  restSeconds: s.restSeconds ?? null,
  completed: s.completed ?? false,
});

/** Builds session exercises with name/category/type snapshots, checking the user may use each exercise. */
async function buildExercises(userId: string, inputs: SessionExerciseInput[]) {
  const snapshots = await resolveExercises(userId, inputs.map((e) => e.exercise));
  return inputs.map((e) => {
    const snap = snapshots.get(e.exercise)!;
    return {
      exercise: new Types.ObjectId(e.exercise),
      exerciseName: snap.name,
      category: snap.category,
      exerciseType: snap.type,
      sets: e.sets.map(pickSet),
      notes: e.notes ?? '',
    };
  });
}

async function ownedSession(userId: string, id: string) {
  const session = await WorkoutSession.findOne({ _id: id, user: userId });
  if (!session) throw ApiError.notFound('Workout session');
  return session;
}

async function assertNoActiveSession(userId: string) {
  const active = await WorkoutSession.findOne({ user: userId, status: 'in_progress' }).select('_id').lean();
  if (active) {
    throw new ApiError(409, 'SESSION_IN_PROGRESS', 'Finish or discard your current workout first', { sessionId: active._id.toString() });
  }
}

async function markWorkoutPerformed(session: SessionDoc) {
  if (!session.workout) return;
  await Workout.updateOne(
    { _id: session.workout, user: session.user, $or: [{ lastPerformedAt: null }, { lastPerformedAt: { $lt: session.startedAt } }] },
    { $set: { lastPerformedAt: session.startedAt } },
  );
}

function serializeSet(s: SetFields) {
  return pickSet(s);
}

function serializeSession(s: Record<string, any>) {
  return {
    id: s._id.toString(),
    workoutId: s.workout?.toString() ?? null,
    name: s.name,
    status: s.status,
    startedAt: s.startedAt,
    completedAt: s.completedAt ?? null,
    durationSeconds: s.durationSeconds ?? 0,
    notes: s.notes ?? '',
    totalSets: s.totalSets ?? 0,
    totalReps: s.totalReps ?? 0,
    totalVolumeKg: s.totalVolumeKg ?? 0,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    exercises: (s.exercises as Record<string, any>[]).map((e) => ({
      id: e._id.toString(),
      exerciseId: e.exercise.toString(),
      exerciseName: e.exerciseName,
      category: e.category,
      exerciseType: e.exerciseType ?? 'strength',
      notes: e.notes ?? '',
      sets: (e.sets as SetFields[]).map(serializeSet),
    })),
  };
}

function serializeSummary(s: Record<string, any>) {
  const exercises = s.exercises as { exerciseName: string; category: string; sets: unknown[] }[];
  return {
    id: s._id.toString(),
    workoutId: s.workout?.toString() ?? null,
    name: s.name,
    status: s.status,
    startedAt: s.startedAt,
    completedAt: s.completedAt ?? null,
    durationSeconds: s.durationSeconds ?? 0,
    totalSets: s.totalSets ?? 0,
    totalReps: s.totalReps ?? 0,
    totalVolumeKg: s.totalVolumeKg ?? 0,
    exerciseCount: exercises.length,
    exerciseNames: exercises.map((e) => e.exerciseName),
    categories: [...new Set(exercises.map((e) => e.category))],
  };
}

/** For each exercise, the sets performed the last time it was done (before this session). */
async function previousPerformance(session: SessionDoc) {
  const ids = [...new Set(session.exercises.map((e) => e.exercise.toString()))];
  if (!ids.length) return {};
  const earlier = await WorkoutSession.find({
    user: session.user,
    _id: { $ne: session._id },
    status: 'completed',
    startedAt: { $lt: session.startedAt },
    'exercises.exercise': { $in: ids.map((id) => new Types.ObjectId(id)) },
  })
    .sort({ startedAt: -1 })
    .limit(30)
    .select('startedAt exercises.exercise exercises.sets')
    .lean();

  const result: Record<string, { date: Date; sets: ReturnType<typeof serializeSet>[] }> = {};
  for (const s of earlier) {
    for (const e of s.exercises) {
      const key = e.exercise.toString();
      if (!ids.includes(key) || result[key]) continue;
      result[key] = { date: s.startedAt, sets: e.sets.filter((x) => x.completed !== false).map(serializeSet) };
    }
  }
  return result;
}

/** Full session with the records it set and last-time performance per exercise. */
export async function getSession(userId: string, id: string) {
  const session = await ownedSession(userId, id);
  const [records, previous] = await Promise.all([
    PersonalRecord.find({ session: session._id, previousValue: { $ne: null } }).sort({ exerciseName: 1 }).lean(),
    previousPerformance(session),
  ]);
  return { ...serializeSession(session.toObject()), records: records.map(serializeRecord), previous };
}

export async function getActiveSession(userId: string) {
  const active = await WorkoutSession.findOne({ user: userId, status: 'in_progress' }).select('_id').lean();
  return active ? getSession(userId, active._id.toString()) : null;
}

export async function listSessions(userId: string, q: ListSessionsQuery) {
  const filter: Record<string, unknown> = { user: new Types.ObjectId(userId), status: q.status };
  if (q.from || q.to) filter.startedAt = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lt: q.to } : {}) };
  if (q.exercise) filter['exercises.exercise'] = new Types.ObjectId(q.exercise);
  const [rows, total] = await Promise.all([
    WorkoutSession.find(filter)
      .sort({ startedAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .select('workout name status startedAt completedAt durationSeconds totalSets totalReps totalVolumeKg exercises.exerciseName exercises.category')
      .lean(),
    WorkoutSession.countDocuments(filter),
  ]);
  return { items: rows.map(serializeSummary), meta: paginationMeta(q.page, q.limit, total) };
}

/** Blank sets for an exercise added without a plan: the library's recommended set count. */
function blankSets(count: number, restSeconds: number | null) {
  return Array.from({ length: Math.max(1, Math.min(count, 10)) }, () => ({ reps: null, weightKg: null, durationSeconds: null, distanceKm: null, restSeconds, completed: false }));
}

export async function startSession(userId: string, input: StartSessionBody) {
  const isLog = input.status === 'completed';
  if (!isLog) await assertNoActiveSession(userId);

  let name = input.name;
  let exercises = input.exercises ? await buildExercises(userId, input.exercises) : [];
  let workoutId: Types.ObjectId | null = null;

  if (input.workoutId) {
    const workout = await Workout.findOne({ _id: input.workoutId, user: userId }).lean();
    if (!workout) throw ApiError.notFound('Workout');
    workoutId = workout._id;
    name ??= workout.name;
    if (!input.exercises) {
      // Exercises deleted from the library since the plan was saved are skipped.
      const visible = await resolveExercises(userId, workout.exercises.map((e) => e.exercise.toString()), { lenient: true });
      exercises = workout.exercises
        .filter((e) => visible.has(e.exercise.toString()))
        .map((e) => {
          const snap = visible.get(e.exercise.toString())!;
          return {
            exercise: e.exercise,
            exerciseName: snap.name,
            category: snap.category,
            exerciseType: snap.type,
            notes: e.notes ?? '',
            sets: e.sets.length
              ? e.sets.map((s) => ({ ...pickSet(s), restSeconds: s.restSeconds ?? snap.restSeconds, completed: isLog }))
              : blankSets(snap.recommendedSets, snap.restSeconds),
          };
        });
    }
  }

  const startedAt = input.startedAt ?? new Date();
  const durationSeconds = input.durationSeconds ?? 0;
  const session = new WorkoutSession({
    user: userId,
    workout: workoutId,
    name: name ?? 'Quick Workout',
    notes: input.notes,
    exercises,
    status: input.status,
    startedAt,
    durationSeconds: isLog ? durationSeconds : 0,
    completedAt: isLog ? new Date(startedAt.getTime() + durationSeconds * 1000) : null,
  });
  await session.save();

  if (isLog) {
    await detectSessionRecords(session);
    await markWorkoutPerformed(session);
  }
  return getSession(userId, session.id);
}

export async function updateSession(userId: string, id: string, input: UpdateSessionBody) {
  const session = await ownedSession(userId, id);
  const { exercises, ...rest } = input;
  session.set(rest);
  if (exercises) session.set('exercises', await buildExercises(userId, exercises));

  const completed = session.status === 'completed';
  if (completed) session.completedAt = new Date(session.startedAt.getTime() + (session.durationSeconds ?? 0) * 1000);
  await session.save();

  if (completed) {
    await detectSessionRecords(session);
    await markWorkoutPerformed(session);
  }
  return getSession(userId, id);
}

/**
 * Finishes a live session: drops sets that were never ticked off (and exercises left empty),
 * stamps the duration, then detects personal records. Returns the session and its new PRs.
 */
export async function completeSession(userId: string, id: string, input: { durationSeconds?: number; notes?: string }) {
  const session = await ownedSession(userId, id);
  if (session.status !== 'in_progress') throw ApiError.conflict('This workout is already completed');

  const kept = session.exercises
    .map((e) => ({ ...e.toObject(), sets: e.sets.filter((s) => s.completed) }))
    .filter((e) => e.sets.length > 0);
  if (!kept.length) throw new ApiError(422, 'EMPTY_SESSION', 'Complete at least one set before finishing the workout');

  const now = new Date();
  session.set('exercises', kept);
  session.status = 'completed';
  session.completedAt = now;
  session.durationSeconds = input.durationSeconds ?? Math.min(MAX_DURATION, Math.round((now.getTime() - session.startedAt.getTime()) / 1000));
  if (input.notes !== undefined) session.notes = input.notes;
  await session.save();

  const newRecords = await detectSessionRecords(session);
  await markWorkoutPerformed(session);
  return { session: await getSession(userId, id), newRecords };
}

export async function deleteSession(userId: string, id: string) {
  const session = await ownedSession(userId, id);
  await PersonalRecord.deleteMany({ session: session._id });
  await session.deleteOne();
}

/** Starts a new live session that repeats a previous one (same exercises, weights and reps, unticked). */
export async function repeatSession(userId: string, id: string) {
  const source = await ownedSession(userId, id);
  await assertNoActiveSession(userId);
  const session = await WorkoutSession.create({
    user: userId,
    workout: source.workout,
    name: source.name,
    status: 'in_progress',
    startedAt: new Date(),
    exercises: source.exercises.map((e) => ({
      exercise: e.exercise,
      exerciseName: e.exerciseName,
      category: e.category,
      exerciseType: e.exerciseType,
      notes: e.notes,
      sets: e.sets.map((s) => ({ ...pickSet(s), completed: false })),
    })),
  });
  return getSession(userId, session.id);
}

/** Saves a session's exercises and sets as a reusable workout template. */
export async function saveAsTemplate(userId: string, id: string, name?: string) {
  const session = await ownedSession(userId, id);
  if (!session.exercises.length) throw ApiError.badRequest('This workout has no exercises to save');
  const workout = await Workout.create({
    user: userId,
    name: (name ?? session.name).slice(0, 100),
    notes: session.notes,
    isTemplate: true,
    exercises: session.exercises.map((e) => ({
      exercise: e.exercise,
      notes: e.notes,
      sets: e.sets.map(({ reps, weightKg, durationSeconds, restSeconds }) => ({ reps, weightKg, durationSeconds, restSeconds })),
    })),
  });
  return { id: workout.id, name: workout.name };
}
