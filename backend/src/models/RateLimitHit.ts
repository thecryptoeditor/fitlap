import { Schema, model } from 'mongoose';

/**
 * Hit counters for rate limiting, one document per client per time window.
 * Kept in the database so every Lambda instance sees the same counts.
 * A TTL index drops each window once it has expired.
 */
const rateLimitHitSchema = new Schema(
  {
    _id: { type: String, required: true },
    key: { type: String, required: true, index: true },
    hits: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

rateLimitHitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimitHit = model('RateLimitHit', rateLimitHitSchema);
