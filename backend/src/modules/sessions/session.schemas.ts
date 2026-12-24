import { z } from 'zod';
import { SESSION_STATUSES } from '../../models/enums';
import { objectId, paginationQuery } from '../common/schemas';

const optionalNumber = (max: number) => z.number().min(0).max(max).nullable().default(null);
const MAX_DURATION = 24 * 3600;

const pastDate = z.coerce
  .date()
  .refine((d) => d.getTime() <= Date.now() + 5 * 60_000, 'Date cannot be in the future')
  .refine((d) => d.getFullYear() >= 2000, 'Invalid date');

export const performedSetSchema = z
  .object({
    reps: optionalNumber(1000),
    weightKg: optionalNumber(1000),
    durationSeconds: optionalNumber(MAX_DURATION),
    distanceKm: optionalNumber(1000),
    restSeconds: optionalNumber(900),
    completed: z.boolean().default(false),
  })
  .strict();

export const sessionExerciseSchema = z
  .object({
    exercise: objectId,
    sets: z.array(performedSetSchema).max(50).default([]),
    notes: z.string().trim().max(500).default(''),
  })
  .strict();

/**
 * POST /sessions
 * - live session: `{ workoutId? , name?, exercises? }` → status in_progress, started now
 * - log a past workout: `{ status: 'completed', startedAt, durationSeconds, name, exercises }`
 */
export const startSessionSchema = z
  .object({
    workoutId: objectId.optional(),
    name: z.string().trim().min(1).max(100).optional(),
    notes: z.string().trim().max(2000).default(''),
    exercises: z.array(sessionExerciseSchema).max(50).optional(),
    status: z.enum(SESSION_STATUSES).default('in_progress'),
    startedAt: pastDate.optional(),
    durationSeconds: z.number().int().min(0).max(MAX_DURATION).optional(),
  })
  .strict()
  .refine((v) => v.status === 'in_progress' || v.startedAt, { message: 'startedAt is required when logging a completed workout', path: ['startedAt'] });

export const updateSessionSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    notes: z.string().trim().max(2000),
    exercises: z.array(sessionExerciseSchema).max(50),
    startedAt: pastDate,
    durationSeconds: z.number().int().min(0).max(MAX_DURATION),
  })
  .partial()
  .strict();

export const completeSessionSchema = z
  .object({
    durationSeconds: z.number().int().min(0).max(MAX_DURATION).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict();

export const listSessionsQuery = paginationQuery.extend({
  status: z.enum(SESSION_STATUSES).default('completed'),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  exercise: objectId.optional(),
});

export const saveTemplateSchema = z.object({ name: z.string().trim().min(1).max(100).optional() }).strict();

export type StartSessionBody = z.infer<typeof startSessionSchema>;
export type UpdateSessionBody = z.infer<typeof updateSessionSchema>;
export type SessionExerciseInput = z.infer<typeof sessionExerciseSchema>;
export type ListSessionsQuery = z.infer<typeof listSessionsQuery>;
