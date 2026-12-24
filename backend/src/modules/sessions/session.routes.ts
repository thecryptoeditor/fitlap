import { Router, type Request, type Response } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess } from '../../utils/response';
import { idParams } from '../common/schemas';
import {
  completeSessionSchema,
  listSessionsQuery,
  saveTemplateSchema,
  startSessionSchema,
  updateSessionSchema,
  type ListSessionsQuery,
} from './session.schemas';
import * as service from './session.service';

/** Performed workouts: live sessions and workout history. */
export const sessionRouter = Router();
sessionRouter.use(authenticate);

/** GET /sessions?status=completed&page&limit&from&to&exercise - history, newest first. */
sessionRouter.get('/', validate({ query: listSessionsQuery }), async (req: Request, res: Response) => {
  const { items, meta } = await service.listSessions(currentUserId(req), req.query as unknown as ListSessionsQuery);
  sendSuccess(res, items, 200, meta as unknown as Record<string, unknown>);
});

/** GET /sessions/active - the in-progress session, or null. */
sessionRouter.get('/active', async (req: Request, res: Response) => {
  sendSuccess(res, await service.getActiveSession(currentUserId(req)));
});

sessionRouter.get('/:id', validate({ params: idParams }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.getSession(currentUserId(req), req.params.id as string));
});

sessionRouter.post('/', validate({ body: startSessionSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.startSession(currentUserId(req), req.body), 201);
});

sessionRouter.patch('/:id', validate({ params: idParams, body: updateSessionSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.updateSession(currentUserId(req), req.params.id as string, req.body));
});

sessionRouter.post('/:id/complete', validate({ params: idParams, body: completeSessionSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.completeSession(currentUserId(req), req.params.id as string, req.body ?? {}));
});

sessionRouter.post('/:id/repeat', validate({ params: idParams }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.repeatSession(currentUserId(req), req.params.id as string), 201);
});

sessionRouter.post('/:id/template', validate({ params: idParams, body: saveTemplateSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.saveAsTemplate(currentUserId(req), req.params.id as string, req.body?.name), 201);
});

sessionRouter.delete('/:id', validate({ params: idParams }), async (req: Request, res: Response) => {
  await service.deleteSession(currentUserId(req), req.params.id as string);
  sendSuccess(res, { deleted: true });
});
