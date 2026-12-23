import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { avatarUpload } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import * as ctrl from './user.controller';
import { deleteAccountSchema, updateProfileSchema } from './user.schemas';

export const userRouter = Router();
userRouter.use(authenticate);

userRouter.get('/me', ctrl.getMe);
userRouter.patch('/me', validate({ body: updateProfileSchema }), ctrl.updateMe);
userRouter.post('/me/avatar', avatarUpload.single('avatar'), ctrl.uploadAvatar);
userRouter.delete('/me/avatar', ctrl.deleteAvatar);
userRouter.delete('/me', validate({ body: deleteAccountSchema }), ctrl.deleteMe);
