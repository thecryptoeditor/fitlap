import type { ClientRateLimitInfo, Options, Store } from 'express-rate-limit';
import { RateLimitHit } from '../models/RateLimitHit';

/**
 * express-rate-limit store backed by MongoDB, using fixed time windows.
 * The in-memory default would give every Lambda instance its own count,
 * which makes the limit easy to get around.
 */
export class MongoRateLimitStore implements Store {
  prefix: string;
  localKeys = false;
  private windowMs = 60_000;

  constructor(prefix = 'rl:') {
    this.prefix = prefix;
  }

  init(options: Options) {
    this.windowMs = options.windowMs;
  }

  private window(key: string) {
    const start = Math.floor(Date.now() / this.windowMs) * this.windowMs;
    const fullKey = this.prefix + key;
    return { id: `${fullKey}:${start}`, key: fullKey, resetTime: new Date(start + this.windowMs) };
  }

  async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    const w = this.window(key);
    const doc = await RateLimitHit.findById(w.id).lean();
    return doc ? { totalHits: doc.hits, resetTime: w.resetTime } : undefined;
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const w = this.window(key);
    const doc = await RateLimitHit.findByIdAndUpdate(
      w.id,
      { $inc: { hits: 1 }, $setOnInsert: { key: w.key, expiresAt: w.resetTime } },
      { upsert: true, returnDocument: 'after', lean: true },
    );
    return { totalHits: doc?.hits ?? 1, resetTime: w.resetTime };
  }

  async decrement(key: string) {
    await RateLimitHit.updateOne({ _id: this.window(key).id, hits: { $gt: 0 } }, { $inc: { hits: -1 } });
  }

  async resetKey(key: string) {
    await RateLimitHit.deleteMany({ key: this.prefix + key });
  }
}
