import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

/** Centralized error handler: converts every error into the standard error envelope. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let error: ApiError;

  if (err instanceof ApiError) {
    error = err;
  } else if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
    error = new ApiError(422, 'VALIDATION_ERROR', details[0]?.message ?? 'Validation failed', details);
  } else if (err instanceof mongoose.Error.CastError) {
    error = new ApiError(400, 'INVALID_ID', `Invalid value for ${err.path}`);
  } else if (isDuplicateKeyError(err)) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    error = ApiError.conflict(`A record with this ${field} already exists`);
  } else if (err instanceof multer.MulterError) {
    error = new ApiError(400, 'UPLOAD_ERROR', err.message);
  } else if (isBodyParseError(err)) {
    error = ApiError.badRequest('Malformed JSON body');
  } else {
    // eslint-disable-next-line no-console
    console.error(err);
    error = new ApiError(500, 'INTERNAL_ERROR', env.isProd ? 'Something went wrong' : String((err as Error)?.message ?? err));
  }

  res.status(error.status).json({
    success: false,
    error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) },
  });
}

function isDuplicateKeyError(err: unknown): err is { code: number; keyValue?: Record<string, unknown> } {
  return typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000;
}

function isBodyParseError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { type?: string }).type === 'entity.parse.failed';
}
