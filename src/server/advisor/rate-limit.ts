/**
 * In-memory sliding-window rate limiter with a global daily cap.
 *
 * Suitable for a single server instance. For multi-instance deployments,
 * replace with a shared store (for example Redis) behind the same interface.
 */
interface LimiterState {
  hits: Map<string, number[]>;
  day: string;
  dayCount: number;
}

const g = globalThis as typeof globalThis & { __advisorLimiter?: LimiterState };
const state: LimiterState = (g.__advisorLimiter ??= { hits: new Map(), day: "", dayCount: 0 });

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; reason: "visitor" | "daily"; retryAfterSeconds: number };

export function checkRateLimit(
  key: string,
  max: number,
  windowMs: number,
  dailyCap: number,
  now = Date.now(),
): RateLimitResult {
  const today = new Date(now).toISOString().slice(0, 10);
  if (state.day !== today) {
    state.day = today;
    state.dayCount = 0;
  }
  if (state.dayCount >= dailyCap) {
    const midnight = Date.parse(`${today}T00:00:00.000Z`) + 86_400_000;
    return { allowed: false, reason: "daily", retryAfterSeconds: Math.ceil((midnight - now) / 1000) };
  }

  const recent = (state.hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    state.hits.set(key, recent);
    return {
      allowed: false,
      reason: "visitor",
      retryAfterSeconds: Math.ceil((windowMs - (now - recent[0])) / 1000),
    };
  }

  recent.push(now);
  state.hits.set(key, recent);
  state.dayCount += 1;

  // Opportunistic cleanup to bound memory.
  if (state.hits.size > 5000) {
    for (const [k, v] of state.hits) {
      if (v.every((t) => now - t >= windowMs)) state.hits.delete(k);
    }
  }
  return { allowed: true };
}

export function resetRateLimiter() {
  state.hits.clear();
  state.day = "";
  state.dayCount = 0;
}
