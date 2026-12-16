import { createHash } from "node:crypto";

/**
 * Fixed-window counter kept in this server instance's memory (FND-007 AC-12). It is a first
 * line in front of the ERP's own limits: with several instances each keeps its own count, so
 * the real ceiling is the ERP's. Keys are hashed so an email address is never held in clear.
 */
type Entry = { count: number; resetAt: number };
const windows = new Map<string, Entry>();

export const hashKey = (value: string) =>
  createHash("sha256").update(value).digest("hex").slice(0, 32);

/** Counts one hit; `allowed` is false once `limit` is passed inside the window. */
export function hit(
  key: string,
  limit: number,
  windowMs = 60_000,
  now = Date.now(),
) {
  if (windows.size > 5000)
    for (const [k, e] of windows) if (e.resetAt <= now) windows.delete(k);
  const entry = windows.get(key);
  if (!entry || entry.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  entry.count += 1;
  return {
    allowed: entry.count <= limit,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

export const resetRateLimits = () => windows.clear();

/** The client address as the platform reports it; empty when unknown (then only the email limit applies). */
export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
  request.headers.get("x-real-ip") ??
  "";
