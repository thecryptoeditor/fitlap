import { Types, type PipelineStage } from 'mongoose';
import { Exercise } from '../../models/Exercise';
import { FavouriteExercise } from '../../models/FavouriteExercise';
import { EXERCISE_CATEGORIES } from '../../models/enums';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/response';
import { escapeRegex } from '../common/schemas';
import type { ListExercisesQuery } from './exercise.schemas';

const DIFFICULTY_RANK = { $indexOfArray: [['beginner', 'intermediate', 'advanced'], '$difficulty'] };

/** Exercises a user may see: the global library plus their own custom exercises. */
function visibleTo(userId: string) {
  return { $or: [{ createdBy: null }, { createdBy: new Types.ObjectId(userId) }] };
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function favouriteIdSet(userId: string, exerciseIds?: Types.ObjectId[]) {
  const filter: Record<string, unknown> = { user: userId };
  if (exerciseIds) filter.exercise = { $in: exerciseIds };
  const favs = await FavouriteExercise.find(filter).select('exercise').lean();
  return new Set(favs.map((f) => f.exercise.toString()));
}

function serialize(ex: Record<string, any>, favourites: Set<string>, userId: string) {
  const { _id, __v, createdBy, ...rest } = ex;
  return {
    id: _id.toString(),
    ...rest,
    isCustom: createdBy != null,
    isOwner: createdBy?.toString() === userId,
    isFavourite: favourites.has(_id.toString()),
  };
}

export async function listExercises(userId: string, q: ListExercisesQuery) {
  const match: Record<string, unknown> = { ...visibleTo(userId) };
  const and: Record<string, unknown>[] = [];

  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    and.push({ $or: [{ name: rx }, { primaryMuscle: rx }, { secondaryMuscles: rx }] });
  }
  if (q.category?.length) match.category = { $in: q.category };
  if (q.difficulty?.length) match.difficulty = { $in: q.difficulty };
  if (q.type?.length) match.type = { $in: q.type };
  if (q.equipment?.length) match.equipment = { $in: q.equipment };
  if (q.favourites) {
    const favIds = [...(await favouriteIdSet(userId))].map((id) => new Types.ObjectId(id));
    match._id = { $in: favIds };
  }
  if (and.length) match.$and = and;

  const sortStage: Record<string, 1 | -1> = {
    name: { name: 1 },
    '-name': { name: -1 },
    difficulty: { difficultyRank: 1, name: 1 },
    '-difficulty': { difficultyRank: -1, name: 1 },
    newest: { createdAt: -1 },
  }[q.sort] as Record<string, 1 | -1>;

  const pipeline: PipelineStage[] = [
    { $match: match },
    { $addFields: { difficultyRank: DIFFICULTY_RANK } },
    { $sort: sortStage },
    {
      $facet: {
        items: [{ $skip: (q.page - 1) * q.limit }, { $limit: q.limit }, { $project: { difficultyRank: 0, instructions: 0, tips: 0 } }],
        total: [{ $count: 'count' }],
      },
    },
  ];

  const [result] = await Exercise.aggregate(pipeline);
  const items: Record<string, any>[] = result.items;
  const total: number = result.total[0]?.count ?? 0;
  const favs = await favouriteIdSet(userId, items.map((i) => i._id));

  return { items: items.map((i) => serialize(i, favs, userId)), meta: paginationMeta(q.page, q.limit, total) };
}

export async function getExercise(userId: string, id: string) {
  const ex = await Exercise.findOne({ _id: id, ...visibleTo(userId) }).lean();
  if (!ex) throw ApiError.notFound('Exercise');
  const favs = await favouriteIdSet(userId, [ex._id]);
  return serialize(ex, favs, userId);
}

export type ExerciseSnapshot = { name: string; category: string; type: string; restSeconds: number; recommendedSets: number };

/**
 * Resolves exercise ids the user may use (library + own custom) to the fields that
 * workouts and sessions snapshot. Throws 404 naming the first id that is missing or not visible,
 * unless `lenient` is set, in which case missing ids are simply left out of the map.
 */
export async function resolveExercises(userId: string, ids: string[], { lenient = false } = {}): Promise<Map<string, ExerciseSnapshot>> {
  const unique = [...new Set(ids)];
  if (!unique.length) return new Map();
  const found = await Exercise.find({ _id: { $in: unique }, ...visibleTo(userId) })
    .select('name category type restSeconds recommendedSets')
    .lean();
  const map = new Map(found.map((e) => [e._id.toString(), { name: e.name, category: e.category, type: e.type, restSeconds: e.restSeconds ?? 60, recommendedSets: e.recommendedSets ?? 3 }]));
  const missing = unique.find((id) => !map.has(id));
  if (missing && !lenient) throw new ApiError(404, 'NOT_FOUND', `Exercise ${missing} not found`);
  return map;
}

/** Number of exercises per category, used for the category grid. */
export async function categorySummary(userId: string) {
  const counts = await Exercise.aggregate<{ _id: string; count: number }>([
    { $match: visibleTo(userId) },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const byCategory = new Map(counts.map((c) => [c._id, c.count]));
  return EXERCISE_CATEGORIES.map((category) => ({ category, count: byCategory.get(category) ?? 0 }));
}

export async function createCustomExercise(userId: string, input: Record<string, unknown> & { name: string }) {
  const slug = `${slugify(input.name)}-${new Types.ObjectId().toString().slice(-6)}`;
  const ex = await Exercise.create({ ...input, slug, createdBy: userId });
  return getExercise(userId, ex.id);
}

async function ownedCustomExercise(userId: string, id: string) {
  const ex = await Exercise.findOne({ _id: id, createdBy: userId });
  if (!ex) throw ApiError.notFound('Custom exercise');
  return ex;
}

export async function updateCustomExercise(userId: string, id: string, input: Record<string, unknown>) {
  const ex = await ownedCustomExercise(userId, id);
  ex.set(input);
  await ex.save();
  return getExercise(userId, id);
}

export async function deleteCustomExercise(userId: string, id: string) {
  const ex = await ownedCustomExercise(userId, id);
  await FavouriteExercise.deleteMany({ exercise: ex._id });
  await ex.deleteOne();
}
