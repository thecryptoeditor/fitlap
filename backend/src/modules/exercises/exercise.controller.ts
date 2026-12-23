import type { Request, Response } from 'express';
import { currentUserId } from '../../middleware/auth';
import { sendSuccess } from '../../utils/response';
import type { ListExercisesQuery } from './exercise.schemas';
import * as service from './exercise.service';

export async function list(req: Request, res: Response) {
  const { items, meta } = await service.listExercises(currentUserId(req), req.query as unknown as ListExercisesQuery);
  sendSuccess(res, items, 200, meta as unknown as Record<string, unknown>);
}

export async function categories(req: Request, res: Response) {
  sendSuccess(res, await service.categorySummary(currentUserId(req)));
}

export async function getOne(req: Request, res: Response) {
  sendSuccess(res, await service.getExercise(currentUserId(req), req.params.id as string));
}

export async function create(req: Request, res: Response) {
  sendSuccess(res, await service.createCustomExercise(currentUserId(req), req.body), 201);
}

export async function update(req: Request, res: Response) {
  sendSuccess(res, await service.updateCustomExercise(currentUserId(req), req.params.id as string, req.body));
}

export async function remove(req: Request, res: Response) {
  await service.deleteCustomExercise(currentUserId(req), req.params.id as string);
  sendSuccess(res, { deleted: true });
}
