import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../utils/tokens';

/** Requires a valid `Authorization: Bearer <access token>` header. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw ApiError.unauthorized();

  let userId: string;
  try {
    userId = verifyAccessToken(header.slice(7)).sub;
  } catch {
    throw new ApiError(401, 'TOKEN_INVALID', 'Access token is invalid or expired');
  }

  // Make sure the account still exists (e.g. it was not deleted after the token was issued).
  const exists = await User.exists({ _id: userId });
  if (!exists) throw ApiError.unauthorized('Account no longer exists');

  req.user = { id: userId };
  next();
}

/** Helper for controllers behind `authenticate`. */
export function currentUserId(req: Request): string {
  if (!req.user) throw ApiError.unauthorized();
  return req.user.id;
}
