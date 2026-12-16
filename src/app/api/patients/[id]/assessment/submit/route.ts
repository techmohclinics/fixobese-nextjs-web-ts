import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapRecordState } from "@/lib/patient/assessment-record";

const input = z.object({ expectedModified: z.string().nullable() });

/**
 * POST /api/patients/<id>/assessment/submit: "Submit for the patient"
 * (`portal.assessment.submit`, capability `assessment.edit`). Writes no answer: changes are
 * saved first and the token from that save is sent. Needs an Idempotency-Key so a retry
 * submits once. The ERP's refusal text is turned into a fixed code here.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const key = request.headers.get("Idempotency-Key");
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  if (!key) return apiFailure("idempotency_key_required", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.assessment.submit",
      { patient: id, expected_modified: parsed.data.expectedModified },
      { idempotencyKey: key },
    );
    const res = apiSuccess({ state: mapRecordState(data) });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: {
            fields: {
              submit: /already submitted/i.test(error.fields.submit ?? "")
                ? "already_submitted"
                : "too_few_sections",
            },
          },
        });
    }
    return failFromError(error);
  }
}
