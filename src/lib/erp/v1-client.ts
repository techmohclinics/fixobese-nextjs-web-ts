import "server-only";

import { randomUUID } from "node:crypto";
import {
  AppError,
  kindFromStatus,
  type AppErrorKind,
} from "@/lib/errors/app-error";
import { safeLog } from "@/lib/security/redact";
import { logEvent } from "@/lib/logging/log";

/**
 * Client for the ERP team's portal API (`fixobese.api.v1.*`, see ERP API Docs
 * auth.md / portal.md). Envelope: `{ data, message? }` or `{ error: { code,
 * message, details?, fields?, ref? } }`. Logic must use `code`, never `message`.
 */
export type V1Failure = {
  status: number;
  code: string;
  message?: string;
  details?: Record<string, unknown>;
  fields?: Record<string, string>;
  ref?: string;
};

/** A well-formed error envelope from the ERP API. Carries fixed codes only. */
export class V1Error extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;
  readonly fields?: Record<string, string>;
  readonly ref?: string;
  /** The ERP `message` (shown to users only where the docs say so). */
  readonly serverMessage?: string;

  constructor(failure: V1Failure) {
    super(failure.code);
    this.name = "V1Error";
    this.status = failure.status;
    this.code = failure.code;
    this.details = failure.details ?? {};
    this.fields = failure.fields;
    this.ref = failure.ref;
    this.serverMessage = failure.message;
  }

  /** Seconds to wait (`details.retry_in`), when the API sent it. */
  get retryIn() {
    const value = this.details.retry_in;
    return typeof value === "number" ? value : undefined;
  }
  get attemptsLeft() {
    const value = this.details.attempts_left;
    return typeof value === "number" ? value : undefined;
  }
}

export const isV1Error = (value: unknown): value is V1Error =>
  value instanceof V1Error;

const CODE_KIND: Record<string, AppErrorKind> = {
  UNAUTHENTICATED: "unauthenticated",
  SESSION_IDLE: "unauthenticated",
  SESSION_EXPIRED: "unauthenticated",
  REFRESH_INVALID: "unauthenticated",
  INVALID_CREDENTIALS: "unauthenticated",
  FORBIDDEN: "forbidden",
  OUT_OF_SCOPE: "forbidden",
  NO_PORTAL_ACCESS: "forbidden",
  CONSENT_REQUIRED: "forbidden",
  ACCOUNT_DEACTIVATED: "forbidden",
  NOT_FOUND: "not_found",
  VALIDATION_ERROR: "validation",
  IDEMPOTENCY_KEY_REUSED: "conflict",
  NOTICE_OUTDATED: "conflict",
  ACCOUNT_LOCKED: "locked",
  OTP_LOCKED: "locked",
  RESET_LINK_INVALID: "expired",
  INVITE_EXPIRED: "expired",
  SIGNUP_TICKET_INVALID: "expired",
  RATE_LIMITED: "rate_limited",
  OTP_BUSY: "rate_limited",
  OTP_SEND_LIMIT: "rate_limited",
  OTP_RESEND_TOO_SOON: "rate_limited",
  PROVIDER_UNAVAILABLE: "server",
  SERVICE_UNAVAILABLE: "server",
  INTERNAL_ERROR: "server",
};

/** Normalise any `V1Error` to the FND-001 taxonomy; backend text is dropped. */
export function v1ToAppError(error: V1Error): AppError {
  const kind = CODE_KIND[error.code] ?? kindFromStatus(error.status);
  return new AppError({
    kind,
    code: error.code.toLowerCase(),
    status: error.status,
    ...(error.retryIn !== undefined
      ? { retryAfterSeconds: error.retryIn }
      : {}),
    ...(error.fields
      ? {
          fieldErrors: Object.fromEntries(
            Object.entries(error.fields).map(([k, v]) => [k, [v]]),
          ),
        }
      : {}),
    ...(error.ref ? { requestId: error.ref } : {}),
  });
}

export type V1Request = {
  /** Method name without the `fixobese.api.v1.` prefix, for example `auth.staff_login`. */
  method: string;
  /** Default `POST`; the documented GET methods are listed in the docs. */
  http?: "GET" | "POST";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** Bearer access token. Never send one to sign-in, password, invite or refresh. */
  accessToken?: string;
  idempotencyKey?: string;
  timeoutMs?: number;
};

export type V1Response<T> = { data: T; message?: string };

const PREFIX = "fixobese.api.v1.";
const DEFAULT_TIMEOUT_MS = 15_000;

/** Methods that must never carry an `Authorization` header (auth.md "Basics"). */
const NO_AUTH_METHODS = new Set([
  "auth.staff_login",
  "auth.staff_resend_otp",
  "auth.staff_verify_otp",
  "auth.forgot_password",
  "auth.reset_password",
  "auth.invite_inspect",
  "auth.invite_activate",
  "auth.refresh",
]);

export function createV1Client(baseUrl: string | undefined) {
  return async function request<T>(req: V1Request): Promise<V1Response<T>> {
    if (!baseUrl)
      throw new AppError({ kind: "server", code: "not_configured" });
    const requestId = randomUUID();
    const started = Date.now();
    const url = new URL(`/api/method/${PREFIX}${req.method}`, baseUrl);
    for (const [key, value] of Object.entries(req.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Request-Id": requestId,
    };
    const http = req.http ?? "POST";
    if (http === "POST") headers["Content-Type"] = "application/json";
    if (req.accessToken && !NO_AUTH_METHODS.has(req.method)) {
      headers.Authorization = `Bearer ${req.accessToken}`;
    }
    if (req.idempotencyKey) headers["Idempotency-Key"] = req.idempotencyKey;

    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    let response: Response;
    try {
      response = await fetch(url, {
        method: http,
        headers,
        body: http === "POST" ? JSON.stringify(req.body ?? {}) : undefined,
        signal: controller.signal,
        cache: "no-store",
      });
    } catch {
      const kind: AppErrorKind = controller.signal.aborted
        ? "timeout"
        : "network";
      safeLog.warn("erp v1 request failed", {
        requestId,
        method: req.method,
        kind,
        durationMs: Date.now() - started,
      });
      throw new AppError({ kind, requestId });
    } finally {
      clearTimeout(timer);
    }

    const json = (await response.json().catch(() => null)) as {
      data?: T;
      message?: string;
      error?: {
        code?: string;
        message?: string;
        details?: Record<string, unknown>;
        fields?: Record<string, string>;
        ref?: string;
      };
    } | null;

    if (!response.ok) {
      const failure = json?.error;
      safeLog.warn("erp v1 request failed", {
        requestId,
        method: req.method,
        status: response.status,
        code: failure?.code,
        durationMs: Date.now() - started,
      });
      if (failure?.code) {
        throw new V1Error({
          status: response.status,
          code: failure.code,
          message: failure.message,
          details: failure.details,
          fields: failure.fields,
          ref: failure.ref,
        });
      }
      throw new AppError({
        kind: kindFromStatus(response.status),
        status: response.status,
        requestId,
      });
    }
    if (!json || json.data === undefined) {
      throw new AppError({
        kind: "server",
        code: "invalid_response",
        status: response.status,
        requestId,
      });
    }
    logEvent("info", "erp_call", {
      requestId,
      method: req.method,
      status: response.status,
      durationMs: Date.now() - started,
    });
    return {
      data: json.data,
      ...(json.message ? { message: json.message } : {}),
    };
  };
}

export type V1Client = ReturnType<typeof createV1Client>;
