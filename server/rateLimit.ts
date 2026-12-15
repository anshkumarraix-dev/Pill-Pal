import {
  SCAN_RATE_LIMIT_MAX,
  SCAN_RATE_LIMIT_WINDOW_MS,
} from './config.ts';

interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

const requestTimestampsByIp = new Map<string, number[]>();
const MAX_TRACKED_KEYS = 5_000;

function pruneStaleKeys(now: number, windowMs: number): void {
  if (requestTimestampsByIp.size <= MAX_TRACKED_KEYS) return;
  for (const [key, timestamps] of requestTimestampsByIp.entries()) {
    const fresh = timestamps.filter((ts) => now - ts < windowMs);
    if (fresh.length === 0) {
      requestTimestampsByIp.delete(key);
    } else {
      requestTimestampsByIp.set(key, fresh);
    }
  }
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first && first.length > 0 && first.length <= 128) {
      return first;
    }
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp && realIp.length > 0 && realIp.length <= 128) {
    return realIp;
  }
  return 'default-client';
}

export function checkSlidingWindowRateLimit(
  ip: string,
  now: number = Date.now(),
  maxRequests: number = SCAN_RATE_LIMIT_MAX,
  windowMs: number = SCAN_RATE_LIMIT_WINDOW_MS
): RateLimitResult {
  pruneStaleKeys(now, windowMs);

  const existing = requestTimestampsByIp.get(ip) ?? [];
  const withinWindow = existing.filter((ts) => now - ts < windowMs);

  if (withinWindow.length >= maxRequests) {
    const oldest = withinWindow[0];
    const retryAfterMs = Math.max(1_000, windowMs - (now - oldest));
    requestTimestampsByIp.set(ip, withinWindow);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1_000),
      remaining: 0,
    };
  }

  withinWindow.push(now);
  requestTimestampsByIp.set(ip, withinWindow);
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxRequests - withinWindow.length),
  };
}

export function resetRateLimiterForTests(): void {
  requestTimestampsByIp.clear();
}
