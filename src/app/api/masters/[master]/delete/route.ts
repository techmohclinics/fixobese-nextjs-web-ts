import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  MASTERS,
  deleteInputSchema,
  isMasterSlug,
} from "@/lib/masters/erp-masters";

/**
 * POST /api/masters/<master>/delete. A record that other records use is refused
 * by the ERP (422 without fields): it comes back as 409 `master_in_use`.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ master: string }> },
) {
  const { master } = await params;
  if (!isMasterSlug(master)) return apiFailure("not_found", 404);
  const parsed = deleteInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { finish } = await staffCall<unknown>(MASTERS[master].remove, {
      id: parsed.data.id,
      modified: parsed.data.modified ?? null,
    });
    return finish(apiSuccess({ id: parsed.data.id }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "VALIDATION_ERROR" && !error.fields?.modified)
        return apiFailure("master_in_use", 409);
      if (error.code === "NOT_FOUND") return apiFailure("not_found", 404);
      if (error.code === "CONFLICT") return apiFailure("conflict", 409);
    }
    return failFromError(error);
  }
}
