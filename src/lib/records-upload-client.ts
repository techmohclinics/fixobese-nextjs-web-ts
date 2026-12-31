import { apiRequest } from "@/lib/api/client";
import { AppError } from "@/lib/errors/app-error";
import type { UploadCategory } from "@/lib/records-upload-rules";

export type UploadInit = {
  patient: string;
  fileName: string;
  size: number;
  category: UploadCategory;
  docType: string;
  documentName: string | null;
  note: string | null;
  documentDate: string | null;
};
type Init = {
  uploadUrl: string;
  method: string;
  headers: Record<string, string>;
  ticket: string;
};
/** Held in memory only while a dialog is open. Never rendered, logged or stored. */
export type UploadSession = { ticket: string; sent: boolean };

/** PUT of the raw bytes to the signed URL: exactly the returned headers, no Authorization, with progress. */
export function putFile(
  init: Init,
  file: File,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(init.method, init.uploadUrl);
    for (const [name, value] of Object.entries(init.headers))
      xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(
            new AppError({
              kind: "server",
              status: xhr.status,
              code: "put_failed",
            }),
          );
    xhr.onerror = () =>
      reject(new AppError({ kind: "network", code: "put_failed" }));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    if (signal.aborted) return xhr.abort();
    xhr.send(file);
  });
}

/**
 * The three steps. `session` is set once the bytes are stored, so a repeat after a failed
 * `complete` only repeats `complete` with the same ticket (no second PUT).
 */
export async function uploadDocument(
  input: UploadInit,
  file: File,
  session: { current: UploadSession | null },
  onProgress: (percent: number) => void,
  signal: AbortSignal,
): Promise<string> {
  if (!session.current?.sent) {
    const { data } = await apiRequest<Init>("/api/records/upload/init", {
      method: "POST",
      body: input,
      signal,
    });
    session.current = { ticket: data.ticket, sent: false };
    await putFile(data, file, onProgress, signal);
    session.current.sent = true;
  }
  const { data } = await apiRequest<{ document: string }>(
    "/api/records/upload/complete",
    { method: "POST", body: { ticket: session.current.ticket }, signal },
  );
  session.current = null;
  return data.document;
}
