import "server-only";

import env from "@/env";
import { actorHeaders, type Actor } from "@/lib/security/actor";
import type { ApiParams, ApiSuccess } from "@/types/api";

const baseUrl = env.ERPNEXT_BASE_URL;

export class ERPNextError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ERPNextError";
  }
}

type ERPNextResponse<T> = {
  data?: T;
  message?: T;
};

function getAuthorizationHeader(): string {
  const apiKey = env.ERPNEXT_API_KEY;
  const apiSecret = env.ERPNEXT_API_SECRET;

  if (!apiKey || !apiSecret) {
    throw new Error(
      "ERPNEXT_API_KEY and ERPNEXT_API_SECRET must be configured.",
    );
  }

  return `token ${apiKey}:${apiSecret}`;
}

export async function erpNextFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (!baseUrl) {
    throw new Error("ERPNEXT_BASE_URL must be configured.");
  }
  const authorization = getAuthorizationHeader();

  let response: Response;
  try {
    response = await fetch(
      `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`,
      {
        ...init,
        headers: {
          Accept: "application/json",
          Authorization: authorization,
          ...(init.body ? { "Content-Type": "application/json" } : {}),
          ...init.headers,
        },
        cache: "no-store",
      },
    );
  } catch {
    throw new ERPNextError("ERPNext service could not be reached.", 0);
  }

  if (!response.ok) {
    const detail = await response.text();
    throw new ERPNextError(
      detail || `ERPNext request failed with status ${response.status}.`,
      response.status,
    );
  }

  let result: ERPNextResponse<T>;
  try {
    result = (await response.json()) as ERPNextResponse<T>;
  } catch {
    throw new ERPNextError(
      "ERPNext returned an invalid response.",
      response.status,
    );
  }
  if (result.data !== undefined) return result.data;
  if (result.message !== undefined) return result.message;
  throw new ERPNextError(
    "ERPNext returned an unexpected response.",
    response.status,
  );
}

type ERPNextRequestOptions = {
  /** Verified staff actor forwarded to ERPNext (see `withUserSession`). */
  actor?: Actor;
  method?: string;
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
  const result = await erpNextFetch<T>(requestPath, {
    method: options.method ?? (options.body === undefined ? "GET" : "POST"),
    ...(options.actor ? { headers: actorHeaders(options.actor) } : {}),
    ...(options.body === undefined
      ? {}
      : { body: JSON.stringify(options.body) }),
  });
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
