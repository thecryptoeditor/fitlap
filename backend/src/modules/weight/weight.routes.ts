import { Router, type Request, type Response } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess } from '../../utils/response';
import { idParams } from '../common/schemas';
import { createWeightSchema, listWeightsQuery, updateWeightSchema, weightStatsQuery, type WeightStatsQuery } from './weight.schemas';
import * as service from './weight.service';

export const weightRouter = Router();
weightRouter.use(authenticate);

/** GET /weights - history, newest first (paginated). */
weightRouter.get('/', validate({ query: listWeightsQuery }), async (req: Request, res: Response) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const { items, meta } = await service.listWeights(currentUserId(req), page, limit);
  sendSuccess(res, items, 200, meta as unknown as Record<string, unknown>);
});

/** GET /weights/stats?range=7d|30d|3m|6m|1y|all|custom&from&to&tzOffset - chart + summary. */
weightRouter.get('/stats', validate({ query: weightStatsQuery }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.weightStats(currentUserId(req), req.query as unknown as WeightStatsQuery));
});

weightRouter.get('/:id', validate({ params: idParams }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.getWeight(currentUserId(req), req.params.id as string));
});

weightRouter.post('/', validate({ body: createWeightSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.createWeight(currentUserId(req), req.body), 201);
});

weightRouter.patch('/:id', validate({ params: idParams, body: updateWeightSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.updateWeight(currentUserId(req), req.params.id as string, req.body));
});

weightRouter.delete('/:id', validate({ params: idParams }), async (req: Request, res: Response) => {
  await service.deleteWeight(currentUserId(req), req.params.id as string);
  sendSuccess(res, { deleted: true });
});
