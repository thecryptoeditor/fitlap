import { z } from 'zod';
import { WEIGHT_UNITS } from '../../models/enums';
import { paginationQuery, tzOffsetQuery } from '../common/schemas';

/** Recording dates may not be in the future (small allowance for clock skew between phone and server). */
const recordedAt = z.coerce
  .date()
  .refine((d) => d.getTime() <= Date.now() + 5 * 60_000, 'Date cannot be in the future')
  .refine((d) => d.getFullYear() >= 1900, 'Invalid date');

/** Weights are kilograms; `unit` records what the user entered so the history can show it. */
export const createWeightSchema = z
  .object({
    weightKg: z.number().min(20).max(500),
    unit: z.enum(WEIGHT_UNITS).default('kg'),
    recordedAt: recordedAt.optional(),
    note: z.string().trim().max(300).default(''),
  })
  .strict();

export const updateWeightSchema = z
  .object({
    weightKg: z.number().min(20).max(500),
    unit: z.enum(WEIGHT_UNITS),
    recordedAt,
    note: z.string().trim().max(300),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const listWeightsQuery = paginationQuery.extend({
  limit: z.coerce.number().int().min(1).max(200).default(30),
});

export const WEIGHT_RANGES = ['7d', '30d', '3m', '6m', '1y', 'all', 'custom'] as const;
export type WeightRange = (typeof WEIGHT_RANGES)[number];

export const weightStatsQuery = tzOffsetQuery
  .extend({
    range: z.enum(WEIGHT_RANGES).default('30d'),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .refine((q) => q.range !== 'custom' || (q.from && q.to), { message: 'from and to are required for a custom range', path: ['from'] })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: 'from must be before to', path: ['from'] });

export type CreateWeightInput = z.infer<typeof createWeightSchema>;
export type UpdateWeightInput = z.infer<typeof updateWeightSchema>;
export type WeightStatsQuery = z.infer<typeof weightStatsQuery>;
