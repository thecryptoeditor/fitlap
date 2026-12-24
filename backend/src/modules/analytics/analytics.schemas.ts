import { z } from 'zod';
import { objectId, tzOffsetQuery } from '../common/schemas';

export const ANALYTICS_RANGES = ['4w', '12w', '6m', '1y', 'all'] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

export const analyticsQuery = tzOffsetQuery.extend({ range: z.enum(ANALYTICS_RANGES).default('12w') });
export const exerciseParams = z.object({ exerciseId: objectId });

export type AnalyticsQuery = z.infer<typeof analyticsQuery>;
