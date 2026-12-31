/** Client-side upload checks (FND-016). The server must re-validate everything. */

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_MB = 10;

export type UploadKind = "pdf" | "jpeg" | "png";
export type UploadRejection = "single" | "size" | "type";
export type UploadCheck =
  | { ok: true; file: File; kind: UploadKind }
  | { ok: false; reason: UploadRejection };

const EXTENSIONS: Record<string, UploadKind> = {
  pdf: "pdf",
  jpg: "jpeg",
  jpeg: "jpeg",
  png: "png",
};
const MIME: Record<UploadKind, string[]> = {
  pdf: ["application/pdf"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
};

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((byte, index) => bytes[index] === byte);
}

/** Detects the real type from the first bytes: `%PDF-`, FFD8FF, 89504E47. */
export function sniffKind(bytes: Uint8Array): UploadKind | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])) return "png";
  return null;
}

function readHead(file: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file.slice(0, 8));
  });
}

/**
 * Exactly one file; at most 10 MiB; the last extension must be pdf/jpg/jpeg/png
 * (so `x.pdf.exe` fails); a non-empty MIME type must agree; and the bytes must
 * really be that type (a text file renamed `.pdf` fails).
 */
export async function validateUpload(files: File[]): Promise<UploadCheck> {
  if (files.length !== 1) return { ok: false, reason: "single" };
  const [file] = files;
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, reason: "size" };
  const extension = file.name.includes(".")
    ? file.name.split(".").pop()!.toLowerCase()
    : "";
  const expected = EXTENSIONS[extension];
  if (!expected) return { ok: false, reason: "type" };
  if (file.type && !MIME[expected].includes(file.type.toLowerCase())) {
    return { ok: false, reason: "type" };
  }
  const actual = sniffKind(await readHead(file));
  if (actual !== expected) return { ok: false, reason: "type" };
  return { ok: true, file, kind: expected };
}

/** `RX-YYYY-NNNN.pdf`; the number is zero-padded to at least 4 digits. */
export const RX_FILE_NAME = /^RX-\d{4}-\d{4,}\.pdf$/;
export function prescriptionFileName(year: number, sequence: number) {
  return `RX-${year}-${String(sequence).padStart(4, "0")}.pdf`;
}
export function isPrescriptionFileName(name: string) {
  return RX_FILE_NAME.test(name);
}
