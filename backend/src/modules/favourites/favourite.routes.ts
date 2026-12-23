import { Router, type Request, type Response } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { Exercise } from '../../models/Exercise';
import { FavouriteExercise } from '../../models/FavouriteExercise';
import { ApiError } from '../../utils/ApiError';
import { sendSuccess } from '../../utils/response';
import { objectId } from '../common/schemas';

export const favouriteRouter = Router();
favouriteRouter.use(authenticate);

/** GET /favourites - favourited exercises (newest first) with exercise summary populated. */
favouriteRouter.get('/', async (req: Request, res: Response) => {
  const favs = await FavouriteExercise.find({ user: currentUserId(req) })
    .sort({ createdAt: -1 })
    .populate('exercise', 'name category primaryMuscle difficulty equipment type imageUrl recommendedSets recommendedReps restSeconds')
    .lean();
  sendSuccess(
    res,
    favs
      .filter((f) => f.exercise) // exercise may have been deleted
      .map((f) => {
        const { _id, ...ex } = f.exercise as unknown as Record<string, any>;
        return { id: f._id.toString(), collections: f.collections, createdAt: f.createdAt, exercise: { id: _id.toString(), ...ex, isFavourite: true } };
      }),
  );
});

/** POST /favourites { exerciseId } - idempotent. */
favouriteRouter.post(
  '/',
  validate({ body: z.object({ exerciseId: objectId }) }),
  async (req: Request, res: Response) => {
    const userId = currentUserId(req);
    const visible = await Exercise.exists({
      _id: req.body.exerciseId,
      $or: [{ createdBy: null }, { createdBy: new Types.ObjectId(userId) }],
    });
    if (!visible) throw ApiError.notFound('Exercise');
    await FavouriteExercise.updateOne(
      { user: userId, exercise: req.body.exerciseId },
      { $setOnInsert: { user: userId, exercise: req.body.exerciseId } },
      { upsert: true },
    );
    sendSuccess(res, { exerciseId: req.body.exerciseId, isFavourite: true }, 201);
  },
);

/** DELETE /favourites/:exerciseId - idempotent. */
favouriteRouter.delete(
  '/:exerciseId',
  validate({ params: z.object({ exerciseId: objectId }) }),
  async (req: Request, res: Response) => {
    await FavouriteExercise.deleteOne({ user: currentUserId(req), exercise: req.params.exerciseId });
    sendSuccess(res, { exerciseId: req.params.exerciseId, isFavourite: false });
  },
);
