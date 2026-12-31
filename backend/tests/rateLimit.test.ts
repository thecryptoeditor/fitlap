import { RateLimitHit } from '../src/models';
import { MongoRateLimitStore } from '../src/utils/mongoRateLimitStore';
import type { Options } from 'express-rate-limit';

describe('MongoDB rate limit store', () => {
  const make = () => {
    const store = new MongoRateLimitStore('test:');
    store.init({ windowMs: 60_000 } as Options);
    return store;
  };

  it('shares counts between store instances, like separate Lambda containers', async () => {
    const a = make();
    const b = make();
    expect((await a.increment('1.2.3.4')).totalHits).toBe(1);
    expect((await b.increment('1.2.3.4')).totalHits).toBe(2);
    expect((await a.increment('5.6.7.8')).totalHits).toBe(1);
    expect((await b.get('1.2.3.4'))?.totalHits).toBe(2);
  });

  it('decrements, resets and sets an expiry for the window', async () => {
    const store = make();
    const { resetTime } = await store.increment('ip');
    await store.increment('ip');
    await store.decrement('ip');
    expect((await store.get('ip'))?.totalHits).toBe(1);

    const doc = await RateLimitHit.findOne({ key: 'test:ip' }).lean();
    expect(doc?.expiresAt.getTime()).toBe(resetTime?.getTime());
    expect(resetTime!.getTime()).toBeGreaterThan(Date.now());

    await store.resetKey('ip');
    expect(await store.get('ip')).toBeUndefined();
  });
});
