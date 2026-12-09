import { AppError } from "@/lib/errors/app-error";

export const RETRY_DELAYS_MS = [300, 900] as const;
export const MAX_RETRY_AFTER_SECONDS = 5;

const RETRYABLE_STATUS = new Set([502, 503, 504]);

export type RetryPolicy = {
  method: string;
  /** Opt-in for non-GET requests that carry an idempotency key. */
  idempotent?: boolean;
};

export function isRetryAllowed(policy: RetryPolicy) {
  const method = policy.method.toUpperCase();
  return method === "GET" || method === "HEAD" || policy.idempotent === true;
}

function shouldRetry(error: AppError) {
  if (error.kind === "network" || error.kind === "timeout") return true;
  if (RETRYABLE_STATUS.has(error.status)) return true;
  if (error.kind === "rate_limited") {
    return (
      error.retryAfterSeconds !== undefined &&
      error.retryAfterSeconds <= MAX_RETRY_AFTER_SECONDS
    );
  }
  return false;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Run `attempt`, retrying per the platform policy: only GET/HEAD or flagged
 * idempotent calls; max 2 retries with 300 ms / 900 ms back-off; only on
 * network, timeout, 502/503/504, or 429 with Retry-After <= 5 s. 4xx never.
 */
export async function withRetry<T>(
  policy: RetryPolicy,
  attempt: () => Promise<T>,
): Promise<T> {
  const allowed = isRetryAllowed(policy);
  for (let retry = 0; ; retry++) {
    try {
      return await attempt();
    } catch (error) {
      if (
        !allowed ||
        !(error instanceof AppError) ||
        retry >= RETRY_DELAYS_MS.length ||
        !shouldRetry(error)
      ) {
        throw error;
      }
      const delay =
        error.kind === "rate_limited" && error.retryAfterSeconds !== undefined
          ? error.retryAfterSeconds * 1000
          : RETRY_DELAYS_MS[retry];
      await wait(delay);
    }
  }
}
