import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

/**
 * POST /api/consultations/<id>/attended (portal.scheduling.mark_attended).
 * An Idempotency-Key from the browser makes a double click safe. A visit that
 * has not started, or already has an outcome, answers 409 with a stable code.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const key = request.headers.get("Idempotency-Key") ?? undefined;
  try {
    const { finish } = await staffCall(
      "portal.scheduling.mark_attended",
      { appointment: id },
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ status: "ATTENDED" }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (
        ["VISIT_NOT_STARTED", "VISIT_NOT_OPEN", "OUTCOME_RECORDED"].includes(
          error.code,
        )
      )
        return apiFailure(error.code.toLowerCase(), 409);
    }
    return failFromError(error);
  }
}
