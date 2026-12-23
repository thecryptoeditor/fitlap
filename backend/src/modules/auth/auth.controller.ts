import type { Request, Response } from 'express';
import { env } from '../../config/env';
import { currentUserId } from '../../middleware/auth';
import { sendSuccess } from '../../utils/response';
import * as authService from './auth.service';

export async function register(req: Request, res: Response) {
  sendSuccess(res, await authService.register(req.body, req.get('user-agent')), 201);
}

export async function login(req: Request, res: Response) {
  sendSuccess(res, await authService.login(req.body, req.get('user-agent')));
}

export async function refresh(req: Request, res: Response) {
  sendSuccess(res, await authService.refresh(req.body.refreshToken, req.get('user-agent')));
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.body.refreshToken);
  sendSuccess(res, { loggedOut: true });
}

export async function forgotPassword(req: Request, res: Response) {
  const code = await authService.forgotPassword(req.body.email);
  // TODO(production): deliver `code` by email (e.g. SES / SendGrid). No provider is configured yet.
  if (code && !env.isProd && !env.isTest) {
    // eslint-disable-next-line no-console
    console.info(`[dev] Password reset code for ${req.body.email}: ${code}`);
  }
  sendSuccess(res, {
    message: 'If an account exists for this email, a 6-digit reset code has been sent.',
    ...(code && !env.isProd ? { devResetCode: code } : {}),
  });
}

export async function resetPassword(req: Request, res: Response) {
  await authService.resetPassword(req.body);
  sendSuccess(res, { message: 'Password updated. Please log in with your new password.' });
}

export async function changePassword(req: Request, res: Response) {
  await authService.changePassword(currentUserId(req), req.body.currentPassword, req.body.newPassword);
  sendSuccess(res, { message: 'Password changed' });
}
