/**
 * A small per-key sliding-window rate limiter for inbound BLE messages.
 * Pure and synchronous so it can be unit tested without the radio layer.
 */
export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly limit: number;
  private readonly windowMs: number;

  constructor(options: { limit: number; windowMs: number }) {
    if (!Number.isFinite(options.limit) || options.limit < 1) {
      throw new Error('Rate limit must be at least 1');
    }
    if (!Number.isFinite(options.windowMs) || options.windowMs <= 0) {
      throw new Error('Rate limit window must be positive');
    }
    this.limit = Math.floor(options.limit);
    this.windowMs = options.windowMs;
  }

  /** Records an attempt for `key` if it fits inside the current window. */
  allow(key: string, now: number = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((at) => at > cutoff);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  /** Drops expired keys so long-running sessions do not grow without bound. */
  prune(now: number = Date.now()): void {
    const cutoff = now - this.windowMs;
    for (const [key, timestamps] of this.hits) {
      const recent = timestamps.filter((at) => at > cutoff);
      if (recent.length === 0) {
        this.hits.delete(key);
      } else {
        this.hits.set(key, recent);
      }
    }
  }

  reset(): void {
    this.hits.clear();
  }
}
