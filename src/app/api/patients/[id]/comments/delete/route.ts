import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

const input = z.object({ comment: z.string().min(1).max(140) });

/**
 * POST /api/patients/<id>/comments/delete: the author deletes their own comment within
 * 15 minutes (`portal.patient.delete_comment`; the ERP takes the comment id only and
 * decides who may). A comment that is already gone is reported as `not_found`.
 */
export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { finish } = await staffCall<unknown>(
      "portal.patient.delete_comment",
      { comment: parsed.data.comment },
    );
    return finish(apiSuccess({ deleted: true }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "NOT_FOUND") return apiFailure("not_found", 404);
      if (error.code === "CONFLICT")
        return apiFailure("delete_window_over", 409);
      if (error.code === "FORBIDDEN") return apiFailure("not_author", 403);
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
    }
    return failFromError(error);
  }
}
