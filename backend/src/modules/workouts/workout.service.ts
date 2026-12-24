import { Workout } from '../../models/Workout';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/response';
import { resolveExercises } from '../exercises/exercise.service';
import type { ListWorkoutsQuery, UpdateWorkoutBody, WorkoutBody } from './workout.schemas';

const EXERCISE_FIELDS = 'name category type primaryMuscle equipment difficulty imageUrl recommendedSets recommendedReps restSeconds';

type PopulatedExercise = {
  _id: { toString(): string };
  name: string;
  category: string;
  type: string;
  [k: string]: unknown;
};

function serializeWorkout(w: Record<string, any>) {
  // Exercises deleted from the library after the workout was saved are dropped.
  const exercises = (w.exercises as Record<string, any>[])
    .filter((e) => e.exercise && typeof e.exercise === 'object' && 'name' in e.exercise)
    .map((e) => {
      const { _id, ...ex } = e.exercise as PopulatedExercise;
      return {
        id: e._id.toString(),
        exercise: { id: _id.toString(), ...ex },
        sets: (e.sets as Record<string, unknown>[]).map(({ reps, weightKg, durationSeconds, restSeconds }) => ({ reps, weightKg, durationSeconds, restSeconds })),
        notes: e.notes ?? '',
      };
    });
  return {
    id: w._id.toString(),
    name: w.name,
    notes: w.notes ?? '',
    isTemplate: !!w.isTemplate,
    lastPerformedAt: w.lastPerformedAt ?? null,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
    exercises,
    exerciseCount: exercises.length,
    setCount: exercises.reduce((n, e) => n + e.sets.length, 0),
    categories: [...new Set(exercises.map((e) => e.exercise.category))],
  };
}

async function ownedWorkout(userId: string, id: string) {
  const workout = await Workout.findOne({ _id: id, user: userId });
  if (!workout) throw ApiError.notFound('Workout');
  return workout;
}

async function assertExercisesVisible(userId: string, exercises?: { exercise: string }[]) {
  if (exercises?.length) await resolveExercises(userId, exercises.map((e) => e.exercise));
}

export async function listWorkouts(userId: string, q: ListWorkoutsQuery) {
  const filter: Record<string, unknown> = { user: userId };
  if (q.template !== undefined) filter.isTemplate = q.template;
  const [rows, total] = await Promise.all([
    Workout.find(filter)
      .sort({ updatedAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate('exercises.exercise', EXERCISE_FIELDS)
      .lean(),
    Workout.countDocuments(filter),
  ]);
  return { items: rows.map(serializeWorkout), meta: paginationMeta(q.page, q.limit, total) };
}

export async function getWorkout(userId: string, id: string) {
  const w = await Workout.findOne({ _id: id, user: userId }).populate('exercises.exercise', EXERCISE_FIELDS).lean();
  if (!w) throw ApiError.notFound('Workout');
  return serializeWorkout(w);
}

export async function createWorkout(userId: string, input: WorkoutBody) {
  await assertExercisesVisible(userId, input.exercises);
  const w = await Workout.create({ ...input, user: userId });
  return getWorkout(userId, w.id);
}

export async function updateWorkout(userId: string, id: string, input: UpdateWorkoutBody) {
  const w = await ownedWorkout(userId, id);
  await assertExercisesVisible(userId, input.exercises);
  w.set(input);
  await w.save();
  return getWorkout(userId, id);
}

export async function deleteWorkout(userId: string, id: string) {
  const w = await ownedWorkout(userId, id);
  // Sessions keep their own snapshot, so history stays intact; they just lose the link.
  await w.deleteOne();
}

export async function duplicateWorkout(userId: string, id: string, name?: string) {
  const w = await ownedWorkout(userId, id);
  const copy = await Workout.create({
    user: userId,
    name: (name ?? `${w.name} (copy)`).slice(0, 100),
    notes: w.notes,
    isTemplate: w.isTemplate,
    exercises: w.exercises.map((e) => ({ exercise: e.exercise, sets: e.sets.map((s) => ({ ...s })), notes: e.notes })),
  });
  return getWorkout(userId, copy.id);
}
