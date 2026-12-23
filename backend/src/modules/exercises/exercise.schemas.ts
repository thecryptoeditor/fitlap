import { z } from 'zod';
import { DIFFICULTIES, EQUIPMENT, EXERCISE_CATEGORIES, EXERCISE_TYPES } from '../../models/enums';
import { paginationQuery } from '../common/schemas';

/** Accepts `?equipment=barbell,dumbbell` or repeated params. */
const csvEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform((v) => (Array.isArray(v) ? v : v.split(',')).map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.enum(values)));

export const EXERCISE_SORTS = ['name', '-name', 'difficulty', '-difficulty', 'newest'] as const;

export const listExercisesQuery = paginationQuery.extend({
  search: z.string().trim().max(100).optional(),
  category: csvEnum(EXERCISE_CATEGORIES).optional(),
  equipment: csvEnum(EQUIPMENT).optional(),
  difficulty: csvEnum(DIFFICULTIES).optional(),
  type: csvEnum(EXERCISE_TYPES).optional(),
  favourites: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sort: z.enum(EXERCISE_SORTS).default('name'),
  limit: z.coerce.number().int().min(1).max(200).default(30),
});

export const exerciseBodySchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(EXERCISE_CATEGORIES),
  primaryMuscle: z.string().trim().min(2).max(60),
  secondaryMuscles: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  description: z.string().max(2000).default(''),
  instructions: z.array(z.string().trim().min(1).max(500)).max(20).default([]),
  tips: z.array(z.string().trim().min(1).max(300)).max(10).default([]),
  difficulty: z.enum(DIFFICULTIES),
  equipment: z.array(z.enum(EQUIPMENT)).min(1).default(['none']),
  type: z.enum(EXERCISE_TYPES),
  recommendedSets: z.number().int().min(1).max(20).default(3),
  recommendedReps: z.string().trim().max(30).default('8-12'),
  restSeconds: z.number().int().min(0).max(900).default(60),
  imageUrl: z.url().nullable().optional(),
  videoUrl: z.url().nullable().optional(),
});

export const updateExerciseSchema = exerciseBodySchema.partial();

export type ListExercisesQuery = z.infer<typeof listExercisesQuery>;
