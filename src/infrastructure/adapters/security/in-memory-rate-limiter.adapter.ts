import type { ClockPort } from '../../../domain/ports/outbound/clock.port';
import type {
  RateLimiterPort,
  RateLimitResult,
} from '../../../domain/ports/outbound/rate-limiter.port';

export class InMemorySlidingWindowRateLimiterAdapter implements RateLimiterPort {
  private readonly hitsByKey = new Map<string, number[]>();

  constructor(
    private readonly clockPort: ClockPort,
    private readonly defaultLimit = 20,
    private readonly defaultWindowMs = 60_000
  ) {}

  public async consume(
    key: string,
    limit = this.defaultLimit,
    windowMs = this.defaultWindowMs
  ): Promise<RateLimitResult> {
    const nowMs = this.clockPort.now().getTime();
    const windowStart = nowMs - windowMs;

    const existing = this.hitsByKey.get(key) ?? [];
    const validHits = existing.filter((ts) => ts > windowStart);

    if (validHits.length >= limit) {
      const oldestHit = validHits[0] ?? nowMs;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestHit + windowMs - nowMs) / 1000)
      );
      this.hitsByKey.set(key, validHits);
      return {
        allowed: false,
        limit,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    validHits.push(nowMs);
    this.hitsByKey.set(key, validHits);

    // Limpeza periódica para evitar crescimento infinito do Map
    if (this.hitsByKey.size > 5000) {
      for (const [k, timestamps] of this.hitsByKey.entries()) {
        if (timestamps.every((ts) => ts <= windowStart)) {
          this.hitsByKey.delete(k);
        }
      }
    }

    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - validHits.length),
      retryAfterSeconds: 0,
    };
  }
}
