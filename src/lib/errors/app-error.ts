import type { LabelPlaceholders, UiLabelKey } from "@/types";

/**
 * Error taxonomy shared by browser and server (FND-001).
 *
 * | HTTP            | kind            |
 * | --------------- | --------------- |
 * | 400, 422        | validation      |
 * | 401             | unauthenticated |
 * | 403             | forbidden       |
 * | 404             | not_found       |
 * | 409             | conflict        |
 * | 410             | expired         |
 * | 423             | locked          |
 * | 429             | rate_limited    |
 * | 5xx             | server          |
 * | fetch rejected  | network         |
 * | deadline hit    | timeout         |
 *
 * An `AppError` never carries the raw backend message. `message` is the stable
 * `code`; UI text always comes from `errorToLabelKey`.
 */
export const APP_ERROR_KINDS = [
  "validation",
  "unauthenticated",
  "forbidden",
  "not_found",
  "conflict",
  "locked",
  "expired",
  "rate_limited",
  "network",
  "timeout",
  "server",
  "unknown",
] as const;

export type AppErrorKind = (typeof APP_ERROR_KINDS)[number];

export type AppErrorInit = {
  kind: AppErrorKind;
  code?: string;
  status?: number;
  fieldErrors?: Record<string, string[]>;
  retryAfterSeconds?: number;
  requestId?: string;
  /** Structured, non-sensitive facts for callers (e.g. attempts left). */
  details?: unknown;
};

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly code: string;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;
  readonly retryAfterSeconds?: number;
  readonly requestId?: string;
  readonly details?: unknown;

  constructor(init: AppErrorInit) {
    const code = init.code ?? init.kind;
    super(code);
    this.name = "AppError";
    this.kind = init.kind;
    this.code = code;
    this.status = init.status ?? 0;
    this.fieldErrors = init.fieldErrors;
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.requestId = init.requestId;
    this.details = init.details;
  }

  /** Browser-safe JSON (what API routes return in `error`). */
  toJSON() {
    return {
      code: this.code,
      kind: this.kind,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {}),
      ...(this.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: this.retryAfterSeconds }
        : {}),
      ...(this.details !== undefined ? { details: this.details } : {}),
    };
  }
}

export function kindFromStatus(status: number): AppErrorKind {
  if (status === 400 || status === 422) return "validation";
  if (status === 401) return "unauthenticated";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 410) return "expired";
  if (status === 423) return "locked";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "server";
  return "unknown";
}

/** HTTP status an API route should answer with for a kind. */
export function statusFromKind(kind: AppErrorKind): number {
  const map: Record<AppErrorKind, number> = {
    validation: 400,
    unauthenticated: 401,
    forbidden: 403,
    not_found: 404,
    conflict: 409,
    expired: 410,
    locked: 423,
    rate_limited: 429,
    network: 503,
    timeout: 504,
    server: 502,
    unknown: 500,
  };
  return map[kind];
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

const LABEL_KEY = {
  validation: "ERR_VALIDATION",
  unauthenticated: "ERR_UNAUTHENTICATED",
  forbidden: "ERR_FORBIDDEN",
  not_found: "ERR_NOT_FOUND",
  conflict: "ERR_CONFLICT",
  locked: "ERR_LOCKED",
  expired: "ERR_EXPIRED",
  rate_limited: "ERR_RATE_LIMITED",
  network: "ERR_NETWORK",
  timeout: "ERR_TIMEOUT",
  server: "ERR_SERVER",
  unknown: "ERR_UNKNOWN",
} as const satisfies Record<AppErrorKind, UiLabelKey>;

type ErrorLabelKey = (typeof LABEL_KEY)[AppErrorKind];
// All ERR_* keys used here must be placeholder-free so callers need no values.
type _NoPlaceholders = [LabelPlaceholders<ErrorLabelKey>] extends [never]
  ? true
  : never;
const _check: _NoPlaceholders = true;
void _check;

/** Label key to show for any thrown value; unknown values map to ERR_UNKNOWN. */
export function errorToLabelKey(error: unknown): ErrorLabelKey {
  return isAppError(error) ? LABEL_KEY[error.kind] : LABEL_KEY.unknown;
}
