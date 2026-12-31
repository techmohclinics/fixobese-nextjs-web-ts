import { AppError, kindFromStatus } from "@/lib/errors/app-error";

export type UploadOptions = {
  signal?: AbortSignal;
  onProgress?: (percent: number) => void;
  timeoutMs?: number;
  /** Extra form fields sent with the file. */
  fields?: Record<string, string>;
};

/**
 * Multipart upload with progress (fetch has no upload progress). Rejects with an
 * `AppError` of kind `network` / `timeout` / HTTP kind, or an `AbortError` when
 * cancelled. Nothing is retried here; a retry restarts from zero (FND-016 AC-7).
 */
export function uploadWithProgress<T = unknown>(
  url: string,
  file: File,
  { fields, onProgress, signal, timeoutMs = 60_000 }: UploadOptions = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    request.open("POST", url);
    request.responseType = "json";
    request.timeout = timeoutMs;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable)
        onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      signal?.removeEventListener("abort", abort);
      if (request.status >= 200 && request.status < 300)
        resolve(request.response as T);
      else
        reject(
          new AppError({
            kind: kindFromStatus(request.status),
            status: request.status,
          }),
        );
    };
    request.onerror = () => reject(new AppError({ kind: "network" }));
    request.ontimeout = () => reject(new AppError({ kind: "timeout" }));
    request.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    if (signal?.aborted)
      return reject(new DOMException("Aborted", "AbortError"));
    signal?.addEventListener("abort", abort, { once: true });
    const body = new FormData();
    for (const [name, value] of Object.entries(fields ?? {}))
      body.append(name, value);
    body.append("file", file);
    request.send(body);
  });
}
