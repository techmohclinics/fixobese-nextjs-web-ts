import "server-only";

import env from "@/env";
import { randomUUID } from "node:crypto";
import { withRetry } from "@/lib/api/retry";
import { parseResponse } from "@/lib/api/parse";
import {
  AppError,
  kindFromStatus,
  type AppErrorKind,
} from "@/lib/errors/app-error";
import { actorHeaders, type Actor } from "@/lib/security/actor";
import { safeLog } from "@/lib/security/redact";
import type { ApiParams, ApiSuccess } from "@/types/api";

const baseUrl = env.ERPNEXT_BASE_URL;

const DEFAULT_TIMEOUT_MS = 15_000;

type ERPNextResponse<T> = {
  data?: T;
  message?: T;
};

function getAuthorizationHeader(): string {
  const apiKey = env.ERPNEXT_API_KEY;
  const apiSecret = env.ERPNEXT_API_SECRET;

  if (!apiKey || !apiSecret) {
    throw new AppError({ kind: "server", code: "not_configured" });
  }

  return `token ${apiKey}:${apiSecret}`;
}

/**
 * Choose an error kind from a failed ERPNext response. `exc_type` is read only
 * to pick the kind; it (and `_server_messages`, `exc`) is dropped immediately.
 * Frappe answers validation errors with 417.
 */
export function classifyERPNextFailure(
  status: number,
  bodyText: string,
): AppErrorKind {
  let excType = "";
  try {
    const parsed = JSON.parse(bodyText) as { exc_type?: unknown };
    if (typeof parsed.exc_type === "string") excType = parsed.exc_type;
  } catch {
    // Non-JSON error body: classify by status alone.
  }
  if (/PermissionError/.test(excType)) return "forbidden";
  if (/DoesNotExistError|NotFound/.test(excType)) return "not_found";
  if (
    /DuplicateEntryError|TimestampMismatchError|LinkExistsError/.test(excType)
  )
    return "conflict";
  if (/ValidationError|MandatoryError|InvalidEmail/.test(excType))
    return "validation";
  if (status === 417) return "validation";
  return kindFromStatus(status);
}

function sanitizePath(path: string) {
  return path.split("?")[0];
}

async function attemptFetch(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  requestId: string,
  logPath: string,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch {
    const kind: AppErrorKind = controller.signal.aborted
      ? "timeout"
      : "network";
    safeLog.warn("erpnext request failed", {
      requestId,
      method: init.method ?? "GET",
      path: logPath,
      kind,
    });
    throw new AppError({ kind, requestId });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    const kind = classifyERPNextFailure(response.status, bodyText);
    const retryAfter = Number(response.headers.get("Retry-After"));
    safeLog.warn("erpnext request failed", {
      requestId,
      method: init.method ?? "GET",
      path: logPath,
      status: response.status,
      kind,
    });
    throw new AppError({
      kind,
      status: response.status,
      requestId,
      ...(Number.isFinite(retryAfter) && retryAfter > 0
        ? { retryAfterSeconds: retryAfter }
        : {}),
    });
  }

  try {
    return await response.json();
  } catch {
    throw new AppError({
      kind: "server",
      code: "invalid_response",
      status: response.status,
      requestId,
    });
  }
}

export async function erpNextFetch<T>(
  path: string,
  init: RequestInit = {},
  options: {
    timeoutMs?: number;
    idempotent?: boolean;
    requestId?: string;
  } = {},
): Promise<T> {
  if (!baseUrl) {
    throw new AppError({ kind: "server", code: "not_configured" });
  }
  const authorization = getAuthorizationHeader();
  const requestId = options.requestId ?? randomUUID();
  const method = init.method ?? "GET";

  const result = (await withRetry(
    { method, idempotent: options.idempotent },
    () =>
      attemptFetch(
        `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`,
        {
          ...init,
          headers: {
            Accept: "application/json",
            Authorization: authorization,
            "X-Request-Id": requestId,
            ...(init.body ? { "Content-Type": "application/json" } : {}),
            ...init.headers,
          },
        },
        options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        requestId,
        sanitizePath(path),
      ),
  )) as ERPNextResponse<T>;

  if (result.data !== undefined) return result.data;
  if (result.message !== undefined) return result.message;
  throw new AppError({ kind: "server", code: "invalid_response", requestId });
}

type ERPNextRequestOptions = {
  /** Verified staff actor forwarded to ERPNext (see `withUserSession`). */
  actor?: Actor;
  method?: string;
  timeoutMs?: number;
  /** Allow retries for a non-GET call that carries an idempotency key. */
  idempotent?: boolean;
  requestId?: string;
  /** Zod schema for the response data (trust boundary). */
  schema?: import("zod").ZodType;
  params?: ApiParams;
  body?: unknown;
};

/** Standard server-only ERPNext API function with normalized success data. */
export async function erpNextRequest<T>(
  path: string,
  options: ERPNextRequestOptions = {},
): Promise<ApiSuccess<T>> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.params ?? {})) {
    if (value === null || value === undefined) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) query.append(key, String(item));
  }
  const queryString = query.toString();
  const requestPath = `${path}${queryString ? `${path.includes("?") ? "&" : "?"}${queryString}` : ""}`;
  const raw = await erpNextFetch<T>(
    requestPath,
    {
      method: options.method ?? (options.body === undefined ? "GET" : "POST"),
      ...(options.actor ? { headers: actorHeaders(options.actor) } : {}),
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
    },
    {
      timeoutMs: options.timeoutMs,
      idempotent: options.idempotent,
      requestId: options.requestId,
    },
  );
  const result = options.schema
    ? (parseResponse(options.schema, raw, options.requestId) as T)
    : raw;
  return typeof result === "string"
    ? { success: true, data: result as T, message: result }
    : { success: true, data: result };
}

/** Read a document list from the ERPNext REST resource API. */
export async function getERPNextResource<T>(
  doctype: string,
  query = "",
): Promise<T[]> {
  const resource = encodeURIComponent(doctype);
  const result = await erpNextRequest<T[]>(
    `/api/resource/${resource}${query ? `?${query}` : ""}`,
  );
  return result.data;
}

/** Read a whitelisted ERPNext method response. */
export function callERPNextMethod<T>(
  method: string,
  body?: Record<string, unknown>,
): Promise<T> {
  return erpNextRequest<T>(`/api/method/${method.replace(/^\/+/, "")}`, {
    method: body ? "POST" : "GET",
    ...(body ? { body } : {}),
  }).then((result) => result.data);
}
