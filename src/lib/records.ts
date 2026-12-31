import { z } from "zod";

export const RECORD_CATEGORIES = ["Prescriptions", "Reports", "Bills"] as const;
export const RECORD_FORMATS = ["Document", "Image"] as const;
export const RECORD_UPLOADERS = ["clinic", "patient"] as const;

const seen = z.object({ at: z.string(), by: z.string().nullable() });
export const recordSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  document_type: z.string().nullable(),
  format: z.string(),
  source: z.string(),
  uploaded_by: z.string(),
  uploaded_at: z.string(),
  note: z.string().nullable(),
  size: z.number().nullable(),
  pages: z.number().nullable(),
  new: z.boolean(),
  seen: seen.nullable(),
  /** The date on the report or prescription (the upload day unless one was given). */
  document_date: z.string().nullish(),
  /** A patient's own delete whose archived copy the clinic kept (C29). */
  removed: z.object({ at: z.string(), how: z.string() }).nullish(),
});
const documents = z.object({
  documents: z.array(recordSchema),
  page: z.number(),
  page_size: z.number(),
  total: z.number(),
  tiles: z.object({
    prescriptions: z.number(),
    reports: z.number(),
    // Decision 0127; 0 until the ERP sends it.
    bills: z.number().default(0),
    new_from_patient: z.number(),
  }),
});

export type RecordDoc = {
  id: string;
  name: string;
  category: string;
  documentType: string | null;
  format: "Image" | "Document";
  /** app = the patient, clinic = staff, system = generated. */
  source: "app" | "clinic" | "system";
  uploadedBy: string;
  uploadedAt: string;
  note: string | null;
  size: number | null;
  isNew: boolean;
  seenBy: string | null;
  seen: boolean;
  documentDate: string | null;
  removed: { at: string; how: string } | null;
};
export type RecordList = {
  rows: RecordDoc[];
  page: number;
  pageSize: number;
  total: number;
  tiles: {
    prescriptions: number;
    reports: number;
    bills: number;
    newFromPatient: number;
  };
};

export const mapRecord = (d: z.infer<typeof recordSchema>): RecordDoc => ({
  id: d.id,
  name: d.name,
  category: d.category,
  documentType: d.document_type,
  format: d.format === "Image" ? "Image" : "Document",
  source: d.source === "app" || d.source === "system" ? d.source : "clinic",
  uploadedBy: d.uploaded_by,
  uploadedAt: d.uploaded_at,
  note: d.note,
  size: d.size,
  isNew: d.new,
  seenBy: d.seen?.by ?? null,
  seen: d.seen !== null,
  documentDate: d.document_date ?? null,
  removed: d.removed ?? null,
});
export const mapRecords = (data: unknown): RecordList => {
  const d = documents.parse(data);
  return {
    rows: d.documents.map(mapRecord),
    page: d.page,
    pageSize: d.page_size,
    total: d.total,
    tiles: {
      prescriptions: d.tiles.prescriptions,
      reports: d.tiles.reports,
      bills: d.tiles.bills,
      newFromPatient: d.tiles.new_from_patient,
    },
  };
};

/** "420 KB", "1.2 MB"; null (unknown) is "-". */
export const formatSize = (bytes: number | null) => {
  if (bytes === null) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
};

const CLINIC_TZ = "Asia/Kolkata";
/** "15 Dec 2025" in clinic time. */
export const recordDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: CLINIC_TZ,
  }).format(new Date(iso));
/** "15 Dec 2025, 11:00 am" for the hover. */
export const recordDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: CLINIC_TZ,
  }).format(new Date(iso));
