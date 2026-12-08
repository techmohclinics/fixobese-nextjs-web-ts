import type {
  ApiEnvelope,
  ApiParams,
  ApiRequestOptions,
  ApiSuccess,
} from "@/types/api";

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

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

  const { params: _params, body: _body, ...requestOptions } = options;
  let response: Response;
  try {
    response = await fetch(url, {
      ...requestOptions,
      method: requestOptions.method ?? (hasBody ? "POST" : "GET"),
      body,
      headers,
      credentials: requestOptions.credentials ?? "same-origin",
      cache: requestOptions.cache ?? "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiClientError(
      "The service could not be reached.",
      "NETWORK_ERROR",
      0,
    );
  }
  const payload = await readResponse(response);

  if (isApiEnvelope<T>(payload)) {
    if (!response.ok || !payload.success) {
      const failure = payload.success ? undefined : payload.error;
      throw new ApiClientError(
        failure?.message ?? "The request could not be completed.",
        failure?.code ?? "HTTP_ERROR",
        response.status,
        failure?.details,
      );
    }
    return payload;
  }

  if (!response.ok) {
    throw new ApiClientError(
      "The request could not be completed.",
      "HTTP_ERROR",
      response.status,
    );
  }

  // Supports standard JSON route payloads while new routes adopt ApiEnvelope.
  return { success: true, data: payload as T };
}
