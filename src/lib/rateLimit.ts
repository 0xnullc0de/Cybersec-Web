/**
 * Lightweight in-memory sliding-window rate limiter for Next.js API routes.
 * Note: In multi-instance serverless deployments, this limits bursts per warm instance.
 */

interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();
let lastCleanup = Date.now();

export function getClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();

  // Periodic cleanup to keep memory bounded
  if (now - lastCleanup > 60_000) {
    lastCleanup = now;
    Array.from(store.entries()).forEach(([k, entry]) => {
      const recent = entry.timestamps.filter((t) => now - t < windowMs);
      if (recent.length === 0) {
        store.delete(k);
      } else {
        entry.timestamps = recent;
      }
    });
  }

  const entry = store.get(key) || { timestamps: [] };
  const valid = entry.timestamps.filter((t) => now - t < windowMs);

  if (valid.length >= maxRequests) {
    const oldest = valid[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    entry.timestamps = valid;
    store.set(key, entry);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  valid.push(now);
  entry.timestamps = valid;
  store.set(key, entry);

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - valid.length),
    retryAfterSeconds: 0,
  };
}
