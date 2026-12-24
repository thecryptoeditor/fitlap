import { Router, type Request, type Response } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess } from '../../utils/response';
import { idParams } from '../common/schemas';
import { duplicateWorkoutSchema, listWorkoutsQuery, updateWorkoutSchema, workoutBodySchema, type ListWorkoutsQuery } from './workout.schemas';
import * as service from './workout.service';

/** Workout plans and templates (what to do). Performed workouts live under /sessions. */
export const workoutRouter = Router();
workoutRouter.use(authenticate);

workoutRouter.get('/', validate({ query: listWorkoutsQuery }), async (req: Request, res: Response) => {
  const { items, meta } = await service.listWorkouts(currentUserId(req), req.query as unknown as ListWorkoutsQuery);
  sendSuccess(res, items, 200, meta as unknown as Record<string, unknown>);
});

workoutRouter.get('/:id', validate({ params: idParams }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.getWorkout(currentUserId(req), req.params.id as string));
});

workoutRouter.post('/', validate({ body: workoutBodySchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.createWorkout(currentUserId(req), req.body), 201);
});

workoutRouter.patch('/:id', validate({ params: idParams, body: updateWorkoutSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.updateWorkout(currentUserId(req), req.params.id as string, req.body));
});

workoutRouter.delete('/:id', validate({ params: idParams }), async (req: Request, res: Response) => {
  await service.deleteWorkout(currentUserId(req), req.params.id as string);
  sendSuccess(res, { deleted: true });
});

workoutRouter.post('/:id/duplicate', validate({ params: idParams, body: duplicateWorkoutSchema }), async (req: Request, res: Response) => {
  sendSuccess(res, await service.duplicateWorkout(currentUserId(req), req.params.id as string, req.body?.name), 201);
});
