import { Router } from 'express';
import { authRouter } from './modules/auth/auth.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { exerciseRouter } from './modules/exercises/exercise.routes';
import { favouriteRouter } from './modules/favourites/favourite.routes';
import { sessionRouter } from './modules/sessions/session.routes';
import { userRouter } from './modules/users/user.routes';
import { weightRouter } from './modules/weight/weight.routes';
import { workoutRouter } from './modules/workouts/workout.routes';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/exercises', exerciseRouter);
apiRouter.use('/favourites', favouriteRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/weights', weightRouter);
apiRouter.use('/workouts', workoutRouter);
apiRouter.use('/sessions', sessionRouter);
