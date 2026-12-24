import { Router, type Request, type Response } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess } from '../../utils/response';
import { objectId, paginationQuery, tzOffsetQuery } from '../common/schemas';
import { recordHistory, recordsOverview } from './record.service';

export const recordRouter = Router();
recordRouter.use(authenticate);

/** GET /records?tzOffset - bests per exercise, all-time totals, streaks and best workouts. */
recordRouter.get('/', validate({ query: tzOffsetQuery }), async (req: Request, res: Response) => {
  const { tzOffset } = req.query as unknown as { tzOffset: number };
  sendSuccess(res, await recordsOverview(currentUserId(req), tzOffset));
});

/** GET /records/history?page&limit&exercise - achievement history, newest first. */
recordRouter.get(
  '/history',
  validate({ query: paginationQuery.extend({ exercise: objectId.optional() }) }),
  async (req: Request, res: Response) => {
    const { page, limit, exercise } = req.query as unknown as { page: number; limit: number; exercise?: string };
    const { items, meta } = await recordHistory(currentUserId(req), page, limit, exercise);
    sendSuccess(res, items, 200, meta as unknown as Record<string, unknown>);
  },
);
