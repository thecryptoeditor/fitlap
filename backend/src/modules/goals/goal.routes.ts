import { Router, type Request, type Response } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess } from '../../utils/response';
import { idParams, tzOffsetQuery } from '../common/schemas';
import { createGoalSchema, listGoalsQuery, updateGoalSchema } from './goal.schemas';
import * as service from './goal.service';

export const goalRouter = Router();
goalRouter.use(authenticate);

const tz = (req: Request) => (req.query as unknown as { tzOffset: number }).tzOffset;

/** GET /goals?status=active|completed|abandoned|all&tzOffset - goals with live progress. */
goalRouter.get('/', validate({ query: listGoalsQuery }), async (req: Request, res: Response) => {
  const { status, tzOffset } = req.query as unknown as { status: string; tzOffset: number };
  sendSuccess(res, await service.listGoals(currentUserId(req), status, tzOffset));
});

goalRouter.get('/:id', validate({ params: idParams, query: tzOffsetQuery }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.getGoal(currentUserId(req), req.params.id as string, tz(req)));
});

goalRouter.post('/', validate({ body: createGoalSchema, query: tzOffsetQuery }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.createGoal(currentUserId(req), req.body, tz(req)), 201);
});

goalRouter.patch('/:id', validate({ params: idParams, body: updateGoalSchema, query: tzOffsetQuery }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.updateGoal(currentUserId(req), req.params.id as string, req.body, tz(req)));
});

goalRouter.delete('/:id', validate({ params: idParams }), async (req: Request, res: Response) => {
  await service.deleteGoal(currentUserId(req), req.params.id as string);
  sendSuccess(res, { deleted: true });
});
