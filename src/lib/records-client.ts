import { mapRecord, type RecordDoc } from "@/lib/records";

export type OpenedRecord = {
  blob: Blob;
  record: RecordDoc;
  fileName: string;
};
/** "gone" = not found or out of scope (the same answer); "failed" = anything else. */
export class RecordOpenError extends Error {
  constructor(readonly kind: "gone" | "failed") {
    super(kind);
  }
}

/**
 * Opens a document through our own route (never the storage URL). `view` marks a patient's
 * upload as seen; `download` does not. A fresh link is asked for on every call.
 */
export async function openRecord(
  id: string,
  mode: "view" | "download",
): Promise<OpenedRecord> {
  let response: Response;
  try {
    response = await fetch(`/api/records/${encodeURIComponent(id)}/open`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
  } catch {
    throw new RecordOpenError("failed");
  }
  if (response.status === 404 || response.status === 403)
    throw new RecordOpenError("gone");
  if (!response.ok) throw new RecordOpenError("failed");
  try {
    const record = JSON.parse(
      decodeURIComponent(response.headers.get("X-Record") ?? ""),
    );
    return {
      blob: await response.blob(),
      record: mapRecord(record),
      fileName: decodeURIComponent(response.headers.get("X-File-Name") ?? ""),
    };
  } catch {
    throw new RecordOpenError("failed");
  }
}

/** Saves the bytes under `fileName` (the storage key name is not used). */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
