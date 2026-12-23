import { Router, type Request, type Response } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess } from '../../utils/response';
import { tzOffsetQuery } from '../common/schemas';
import { getDashboard } from './dashboard.service';

export const dashboardRouter = Router();

dashboardRouter.get('/', authenticate, validate({ query: tzOffsetQuery }), async (req: Request, res: Response) => {
  const { tzOffset } = req.query as unknown as { tzOffset: number };
  sendSuccess(res, await getDashboard(currentUserId(req), tzOffset));
});
