import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParams } from '../common/schemas';
import * as ctrl from './exercise.controller';
import { exerciseBodySchema, listExercisesQuery, updateExerciseSchema } from './exercise.schemas';

export const exerciseRouter = Router();
exerciseRouter.use(authenticate);

exerciseRouter.get('/', validate({ query: listExercisesQuery }), ctrl.list);
exerciseRouter.get('/categories', ctrl.categories);
exerciseRouter.get('/:id', validate({ params: idParams }), ctrl.getOne);
exerciseRouter.post('/', validate({ body: exerciseBodySchema }), ctrl.create);
exerciseRouter.patch('/:id', validate({ params: idParams, body: updateExerciseSchema }), ctrl.update);
exerciseRouter.delete('/:id', validate({ params: idParams }), ctrl.remove);
