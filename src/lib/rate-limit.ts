interface Bucket {
  count: number;
  resetAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var _hirebingeRateLimits: Map<string, Bucket> | undefined;
}

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

function getStore(): Map<string, Bucket> {
  if (!globalThis._hirebingeRateLimits) {
    globalThis._hirebingeRateLimits = new Map<string, Bucket>();
  }
  return globalThis._hirebingeRateLimits;
}

export function getClientKey(request: Request, scope: string, identifier = ""): string {
  const forwardedFor = request.headers.get("x-forwarded-for") || "";
  const ip = forwardedFor.split(",")[0].trim() || "local";
  return `${scope}:${ip}:${identifier.toLowerCase()}`;
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const store = getStore();
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLogin(key: string): void {
  const store = getStore();
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  existing.count += 1;
  store.set(key, existing);
}

export function clearLoginRateLimit(key: string): void {
  getStore().delete(key);
}
