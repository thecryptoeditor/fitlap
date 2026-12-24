import { Router, type Request, type Response } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess } from '../../utils/response';
import { tzOffsetQuery } from '../common/schemas';
import { analyticsQuery, exerciseParams, type AnalyticsQuery } from './analytics.schemas';
import * as service from './analytics.service';

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

/** GET /analytics/workouts?range=4w|12w|6m|1y|all&tzOffset - totals, weekly/monthly buckets, muscle groups, consistency. */
analyticsRouter.get('/workouts', validate({ query: analyticsQuery }), async (req: Request, res: Response) => {
  const { range, tzOffset } = req.query as unknown as AnalyticsQuery;
  sendSuccess(res, await service.workoutOverview(currentUserId(req), range, tzOffset));
});

/** GET /analytics/exercises - exercises the user has performed, most recent first. */
analyticsRouter.get('/exercises', async (req: Request, res: Response) => {
  sendSuccess(res, await service.performedExercises(currentUserId(req)));
});

/** GET /analytics/exercises/:exerciseId?range - per-session history and current bests. */
analyticsRouter.get('/exercises/:exerciseId', validate({ params: exerciseParams, query: analyticsQuery }), async (req: Request, res: Response) => {
  const { range, tzOffset } = req.query as unknown as AnalyticsQuery;
  sendSuccess(res, await service.exerciseProgress(currentUserId(req), req.params.exerciseId as string, range, tzOffset));
});

/** GET /analytics/weight?tzOffset - weekly and monthly averages, change percentages. */
analyticsRouter.get('/weight', validate({ query: tzOffsetQuery }), async (req: Request, res: Response) => {
  const { tzOffset } = req.query as unknown as { tzOffset: number };
  sendSuccess(res, await service.weightAnalytics(currentUserId(req), tzOffset));
});
