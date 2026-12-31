import type { Request, Response } from 'express';
import { currentUserId } from '../../middleware/auth';
import { sendSuccess } from '../../utils/response';
import * as userService from './user.service';

export async function getMe(req: Request, res: Response) {
  sendSuccess(res, await userService.getProfile(currentUserId(req)));
}

export async function updateMe(req: Request, res: Response) {
  sendSuccess(res, await userService.updateProfile(currentUserId(req), req.body));
}

export async function uploadAvatar(req: Request, res: Response) {
  sendSuccess(res, await userService.setAvatar(currentUserId(req), req.file), 200, { message: 'Image uploaded successfully' });
}

export async function deleteAvatar(req: Request, res: Response) {
  sendSuccess(res, await userService.removeAvatar(currentUserId(req)));
}

export async function deleteMe(req: Request, res: Response) {
  await userService.deleteAccount(currentUserId(req), req.body.password);
  sendSuccess(res, { deleted: true });
}
