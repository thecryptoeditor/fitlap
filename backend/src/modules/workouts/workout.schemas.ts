import { z } from 'zod';
import { objectId, paginationQuery } from '../common/schemas';

const optionalNumber = (max: number) => z.number().min(0).max(max).nullable().default(null);

export const plannedSetSchema = z
  .object({
    reps: optionalNumber(1000),
    weightKg: optionalNumber(1000),
    durationSeconds: optionalNumber(86_400),
    restSeconds: optionalNumber(900),
  })
  .strict();

export const workoutExerciseSchema = z
  .object({
    exercise: objectId,
    sets: z.array(plannedSetSchema).max(30).default([]),
    notes: z.string().trim().max(500).default(''),
  })
  .strict();

export const workoutBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Give the workout a name').max(100),
    notes: z.string().trim().max(2000).default(''),
    exercises: z.array(workoutExerciseSchema).max(50).default([]),
    isTemplate: z.boolean().default(false),
  })
  .strict();

export const updateWorkoutSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    notes: z.string().trim().max(2000),
    exercises: z.array(workoutExerciseSchema).max(50),
    isTemplate: z.boolean(),
  })
  .partial()
  .strict();

export const listWorkoutsQuery = paginationQuery.extend({
  template: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const duplicateWorkoutSchema = z.object({ name: z.string().trim().min(1).max(100).optional() }).strict();

export type WorkoutBody = z.infer<typeof workoutBodySchema>;
export type UpdateWorkoutBody = z.infer<typeof updateWorkoutSchema>;
export type ListWorkoutsQuery = z.infer<typeof listWorkoutsQuery>;
