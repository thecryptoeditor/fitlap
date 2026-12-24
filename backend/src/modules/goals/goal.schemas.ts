import { z } from 'zod';
import { GOAL_STATUSES, GOAL_TYPES } from '../../models/enums';
import { objectId, tzOffsetQuery } from '../common/schemas';

/** Valid target range per goal type (weights in kg). */
export const GOAL_LIMITS: Record<(typeof GOAL_TYPES)[number], { min: number; max: number; unit: string; integer: boolean }> = {
  target_weight: { min: 20, max: 500, unit: 'kg', integer: false },
  weekly_workouts: { min: 1, max: 14, unit: 'workouts', integer: true },
  daily_activity: { min: 5, max: 600, unit: 'min', integer: true },
  exercise_strength: { min: 1, max: 1000, unit: 'kg', integer: false },
  exercise_reps: { min: 1, max: 1000, unit: 'reps', integer: true },
};

const futureDate = z.coerce.date().refine((d) => d.getTime() > Date.now() - 86_400_000, 'Deadline must be in the future');

export const createGoalSchema = z
  .object({
    type: z.enum(GOAL_TYPES),
    title: z.string().trim().min(1).max(100).optional(),
    exercise: objectId.optional(),
    targetValue: z.number().positive(),
    deadline: futureDate.nullable().optional(),
  })
  .strict()
  .superRefine((g, ctx) => {
    const limit = GOAL_LIMITS[g.type];
    if (g.targetValue < limit.min || g.targetValue > limit.max) {
      ctx.addIssue({ code: 'custom', path: ['targetValue'], message: `Target must be between ${limit.min} and ${limit.max} ${limit.unit}` });
    }
    if (limit.integer && !Number.isInteger(g.targetValue)) ctx.addIssue({ code: 'custom', path: ['targetValue'], message: 'Target must be a whole number' });
    const needsExercise = g.type === 'exercise_strength' || g.type === 'exercise_reps';
    if (needsExercise && !g.exercise) ctx.addIssue({ code: 'custom', path: ['exercise'], message: 'Pick an exercise for this goal' });
    if (!needsExercise && g.exercise) ctx.addIssue({ code: 'custom', path: ['exercise'], message: 'This goal type has no exercise' });
  });

export const updateGoalSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    targetValue: z.number().positive(),
    deadline: futureDate.nullable(),
    status: z.enum(GOAL_STATUSES),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const listGoalsQuery = tzOffsetQuery.extend({
  status: z.enum([...GOAL_STATUSES, 'all'] as const).default('all'),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
