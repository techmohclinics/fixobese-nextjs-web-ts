export type ApiSuccess<T> = {
  success: true;
  data: T;
  message?: string;
};

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    kind?: string;
    message?: string;
    details?: unknown;
    fieldErrors?: Record<string, string[]>;
    retryAfterSeconds?: number;
  };
};

export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

export type ApiParams = Record<
  string,
  string | number | boolean | null | undefined | Array<string | number>
>;

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
  params?: ApiParams;
  body?: unknown;
  /** Deadline in ms. Default 15000; 60000 for FormData uploads. */
  timeoutMs?: number;
  /** Allow retries for a non-GET request that carries an idempotency key. */
  idempotent?: boolean;
  /** Zod schema for `data`; a mismatch fails as `server` / `invalid_response`. */
  schema?: import("zod").ZodType;
};
