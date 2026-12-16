import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  RECORD_CATEGORIES,
  RECORD_FORMATS,
  RECORD_UPLOADERS,
  mapRecords,
} from "@/lib/records";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const query = z
  .object({
    category: z.enum(RECORD_CATEGORIES).optional(),
    format: z.enum(RECORD_FORMATS).optional(),
    uploadedBy: z.enum(RECORD_UPLOADERS).optional(),
    search: z.string().trim().max(140).optional(),
    dateFrom: day.optional(),
    dateTo: day.optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .refine((n) => [20, 100, 500, 2500].includes(n))
      .default(20),
  })
  .refine((q) => !q.dateFrom || !q.dateTo || q.dateFrom <= q.dateTo);

/**
 * GET /api/patients/<id>/records (`portal.records.documents`, `document.view`): the
 * patient's documents newest first with the three tile counts (which ignore the filters).
 * It does not mark anything as seen. An out-of-scope patient is the same 404 as an unknown one.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.records.documents",
      undefined,
      {
        http: "GET",
        query: {
          patient: id,
          category: q.category,
          format: q.format,
          uploaded_by: q.uploadedBy,
          search: q.search || undefined,
          date_from: q.dateFrom,
          date_to: q.dateTo,
          page: q.page,
          page_size: q.pageSize,
        },
      },
    );
    const res = apiSuccess(mapRecords(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
