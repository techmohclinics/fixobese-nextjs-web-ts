import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";

export const UPLOAD_CATEGORIES = ["Prescriptions", "Reports"] as const;
export type UploadCategory = (typeof UPLOAD_CATEGORIES)[number];
export const NAME_MAX = 60;
export const NOTE_MAX = 300;
export const FILE_NAME_MAX = 140;

export const initInput = z.object({
  patient: z.string().min(1).max(140),
  fileName: z.string().min(1).max(FILE_NAME_MAX),
  size: z
    .number()
    .int()
    .min(0)
    .max(100 * 1024 * 1024),
  category: z.enum(UPLOAD_CATEGORIES),
  docType: z.string().min(1).max(140),
  documentName: z.string().max(200).nullable(),
  note: z.string().max(1000).nullable(),
  documentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
});
export const completeInput = z.object({ ticket: z.string().min(1).max(4000) });

const initAnswer = z.object({
  upload_url: z.string(),
  method: z.string(),
  headers: z.record(z.string(), z.string()),
  ticket: z.string(),
});
const completeAnswer = z.object({ document: z.string() });

/**
 * `files.init_upload` then (in the browser) the PUT, then `files.complete`. The signed URL and
 * the ticket go to the browser's memory only: they are never stored, logged or shown, and the
 * ERP's own wording is never passed on (a refused field comes back as its name).
 */
export async function initUpload(input: z.infer<typeof initInput>) {
  try {
    const { data, finish } = await staffCall<unknown>("files.init_upload", {
      patient: input.patient,
      file_name: input.fileName,
      size: input.size,
      category: input.category,
      doc_type: input.docType,
      document_name: input.documentName,
      note: input.note?.trim() ? input.note : null,
      document_date: input.documentDate,
    });
    const d = initAnswer.parse(data);
    const res = apiSuccess({
      uploadUrl: d.upload_url,
      method: d.method,
      headers: d.headers,
      ticket: d.ticket,
    });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}

export async function completeUpload(input: z.infer<typeof completeInput>) {
  try {
    const { data, finish } = await staffCall<unknown>("files.complete", {
      ticket: input.ticket,
    });
    return finish(
      apiSuccess({ document: completeAnswer.parse(data).document }),
    );
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
