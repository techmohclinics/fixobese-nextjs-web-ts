import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

const answer = z.object({
  retake_requested: z.object({ at: z.string(), by_name: z.string() }),
});

/**
 * POST /api/patients/<id>/assessment/retake: "Trigger re-take" (`portal.assessment.request_retake`,
 * capability `assessment.request_retake`: Business Admin, Clinic Admin, Endocrinologist, Counsellor).
 * The patient's app then shows "Re-do your assessment" until a re-take is submitted. Asking again
 * keeps the first request. Needs an Idempotency-Key. Answers who asked and when, never the record
 * (the Counsellor may not read it). An assessment not submitted yet is 422 `not_submitted`.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.assessment.request_retake",
      { patient: id },
      { idempotencyKey: key },
    );
    const a = answer.parse(data);
    const res = apiSuccess({
      requestedAt: a.retake_requested.at,
      requestedBy: a.retake_requested.by_name,
    });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (error.code === "VALIDATION_ERROR")
        return apiFailure("not_submitted", 422);
    }
    return failFromError(error);
  }
}
