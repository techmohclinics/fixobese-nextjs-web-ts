export type ApiSuccess<T> = {
  success: true;
  data: T;
  message?: string;
};

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message?: string;
    details?: unknown;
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
};
