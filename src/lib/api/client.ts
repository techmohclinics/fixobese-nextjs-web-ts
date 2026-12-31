import type {
  ApiEnvelope,
  ApiParams,
  ApiRequestOptions,
  ApiSuccess,
} from "@/types/api";
import { countsAsActivity, markActivity } from "@/lib/idle";
import { parseResponse } from "@/lib/api/parse";
import { withRetry } from "@/lib/api/retry";
import { reportSectionRefusal } from "@/lib/api/scope-lost";
import { endSessionIfOver } from "@/lib/api/session-end";
import {
  APP_ERROR_KINDS,
  AppError,
  kindFromStatus,
  type AppErrorKind,
} from "@/lib/errors/app-error";

/** Browser-facing error type; same class as the server-side `AppError`. */
export { AppError as ApiClientError } from "@/lib/errors/app-error";

export const DEFAULT_TIMEOUT_MS = 15_000;
export const UPLOAD_TIMEOUT_MS = 60_000;
export const REQUEST_ID_HEADER = "X-Request-Id";

function appendParams(url: URL, params: ApiParams = {}) {
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) url.searchParams.append(key, String(item));
  }
}

function isApiEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    typeof value.success === "boolean"
  );
}

async function readResponse(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().includes("application/json")) {
    return response.json().catch(() => null);
  }
  const text = await response.text().catch(() => "");
  return text || null;
}

function newRequestId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function parseRetryAfter(header: string | null) {
  if (!header) return undefined;
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}

function isKind(value: unknown): value is AppErrorKind {
  return (
    typeof value === "string" &&
    (APP_ERROR_KINDS as readonly string[]).includes(value)
  );
}

type ErrorBody = {
  code?: string;
  kind?: string;
  details?: unknown;
  fieldErrors?: Record<string, string[]>;
  retryAfterSeconds?: number;
};

function toAppError(
  response: Response,
  failure: ErrorBody | undefined,
  requestId: string,
) {
  const kind = isKind(failure?.kind)
    ? failure.kind
    : kindFromStatus(response.status);
  return new AppError({
    kind,
    code: failure?.code ?? kind,
    status: response.status,
    fieldErrors: failure?.fieldErrors,
    retryAfterSeconds:
      failure?.retryAfterSeconds ??
      parseRetryAfter(response.headers.get("Retry-After")),
    details: failure?.details,
    requestId,
  });
}

/** Browser-side requests must target a same-origin Next.js API route. */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiSuccess<T>> {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new TypeError("Client API requests must use a same-origin path.");
  }

  const url = new URL(path, window.location.origin);
  appendParams(url, options.params);

  const headers = new Headers(options.headers);
  const hasBody = options.body !== undefined;
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  let body: BodyInit | undefined;
  if (hasBody && isFormData) {
    body = options.body as FormData;
  } else if (
    hasBody &&
    (typeof options.body === "string" || options.body instanceof Blob)
  ) {
    body = options.body as BodyInit;
  } else if (hasBody) {
    headers.set(
      "Content-Type",
      headers.get("Content-Type") ?? "application/json",
    );
    body = JSON.stringify(options.body);
  }
  headers.set("Accept", headers.get("Accept") ?? "application/json");
  const requestId = headers.get(REQUEST_ID_HEADER) ?? newRequestId();
  headers.set(REQUEST_ID_HEADER, requestId);

  const {
    params: _params,
    body: _body,
    timeoutMs,
    idempotent,
    schema,
    signal: callerSignal,
    ...requestOptions
  } = options;
  void _params;
  void _body;
  const method = requestOptions.method ?? (hasBody ? "POST" : "GET");
  const deadline =
    timeoutMs ?? (isFormData ? UPLOAD_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);

  let refreshRetried = false;
  const attempt = async (): Promise<ApiSuccess<T>> => {
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), deadline);
    const signal = callerSignal
      ? AbortSignal.any([callerSignal, timeout.signal])
      : timeout.signal;
    let response: Response;
    try {
      response = await fetch(url, {
        ...requestOptions,
        method,
        body,
        headers,
        signal,
        credentials: requestOptions.credentials ?? "same-origin",
        cache: requestOptions.cache ?? "no-store",
      });
    } catch (error) {
      if (callerSignal?.aborted) throw error;
      if (timeout.signal.aborted) {
        throw new AppError({ kind: "timeout", requestId });
      }
      throw new AppError({ kind: "network", requestId });
    } finally {
      clearTimeout(timer);
    }
    const payload = await readResponse(response);
    if (response.ok && countsAsActivity(path)) markActivity();

    if (isApiEnvelope<T>(payload)) {
      if (!response.ok || !payload.success) {
        const failed = toAppError(
          response,
          payload.success ? undefined : payload.error,
          requestId,
        );
        if (failed.status === 401 && failed.code === "refresh_invalid") {
          // Another tab may have refreshed the session meanwhile: its cookie is in this
          // browser now, so one more try. A second refusal ends the session for real.
          if (!refreshRetried) {
            refreshRetried = true;
            return attempt();
          }
          void fetch("/api/auth/logout", { method: "POST" }).catch(
            () => undefined,
          );
        }
        reportSectionRefusal(path, failed.status ?? 0);
        endSessionIfOver(path, failed.status ?? 0, failed.code ?? "");
        throw failed;
      }
      if (schema) parseResponse(schema, payload.data, requestId);
      return payload;
    }

    if (!response.ok) throw toAppError(response, undefined, requestId);
    if (schema) parseResponse(schema, payload, requestId);
    // Supports standard JSON route payloads while new routes adopt ApiEnvelope.
    return { success: true, data: payload as T };
  };

  return withRetry({ method, idempotent }, attempt);
}
