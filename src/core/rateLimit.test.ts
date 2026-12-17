import { describe, expect, it } from 'vitest';

import { SlidingWindowRateLimiter } from '@/core/rateLimit';

describe('SlidingWindowRateLimiter', () => {
  it('allows up to the limit inside the window and blocks the rest', () => {
    const limiter = new SlidingWindowRateLimiter({ limit: 3, windowMs: 10_000 });
    expect(limiter.allow('central-a', 1000)).toBe(true);
    expect(limiter.allow('central-a', 2000)).toBe(true);
    expect(limiter.allow('central-a', 3000)).toBe(true);
    expect(limiter.allow('central-a', 4000)).toBe(false);
    expect(limiter.allow('central-a', 5000)).toBe(false);
  });

  it('refills once old hits leave the window', () => {
    const limiter = new SlidingWindowRateLimiter({ limit: 2, windowMs: 1_000 });
    expect(limiter.allow('k', 100)).toBe(true);
    expect(limiter.allow('k', 900)).toBe(true);
    expect(limiter.allow('k', 1_050)).toBe(false);
    // At 1_101 the first hit (100) has expired, the second (900) is still active.
    expect(limiter.allow('k', 1_101)).toBe(true);
    expect(limiter.allow('k', 1_102)).toBe(false);
  });

  it('tracks keys independently', () => {
    const limiter = new SlidingWindowRateLimiter({ limit: 1, windowMs: 5_000 });
    expect(limiter.allow('a', 0)).toBe(true);
    expect(limiter.allow('a', 1)).toBe(false);
    expect(limiter.allow('b', 1)).toBe(true);
  });

  it('prunes expired keys and can be reset', () => {
    const limiter = new SlidingWindowRateLimiter({ limit: 1, windowMs: 1_000 });
    limiter.allow('old', 0);
    limiter.allow('fresh', 5_000);
    limiter.prune(5_000);
    // The old key was dropped, so it gets a fresh allowance.
    expect(limiter.allow('old', 5_000)).toBe(true);
    limiter.reset();
    expect(limiter.allow('fresh', 5_000)).toBe(true);
  });

  it('validates its options', () => {
    expect(() => new SlidingWindowRateLimiter({ limit: 0, windowMs: 100 })).toThrow();
    expect(() => new SlidingWindowRateLimiter({ limit: 1, windowMs: 0 })).toThrow();
  });
});
