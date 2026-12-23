import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { ApiError } from '../utils/ApiError';

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates and coerces request input. Parsed values replace the originals,
 * so controllers can trust req.body / req.query / req.params.
 */
export function validate(schemas: Schemas) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const issues: { location: string; path: string; message: string }[] = [];

    for (const location of ['params', 'query', 'body'] as const) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location] ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.push({ location, path: issue.path.join('.'), message: issue.message });
        }
        continue;
      }
      // Express 5 exposes req.query via a getter, so redefine instead of assigning.
      Object.defineProperty(req, location, { value: result.data, writable: true, configurable: true, enumerable: true });
    }

    if (issues.length) {
      const first = issues[0];
      const message = first.path ? `${first.path}: ${first.message}` : first.message;
      throw new ApiError(422, 'VALIDATION_ERROR', message, issues);
    }
    next();
  };
}
