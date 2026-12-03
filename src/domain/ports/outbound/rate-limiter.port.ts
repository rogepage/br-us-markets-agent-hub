export interface RateLimitResult {
  readonly allowed: boolean;
  readonly limit: number;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiterPort {
  consume(key: string, limit?: number, windowMs?: number): Promise<RateLimitResult>;
}
