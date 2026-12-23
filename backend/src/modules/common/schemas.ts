import { Types } from 'mongoose';
import { z } from 'zod';

export const objectId = z.string().refine((v) => Types.ObjectId.isValid(v), 'Invalid id');
export const idParams = z.object({ id: objectId });

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

/** Client's `new Date().getTimezoneOffset()` (minutes). */
export const tzOffsetQuery = z.object({
  tzOffset: z.coerce.number().int().min(-840).max(840).default(0),
});

export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

/** Escape user input before using it inside a RegExp. */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
