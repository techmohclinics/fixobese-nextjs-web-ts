import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapAppLinkState, mapSendFieldErrors } from "@/lib/patient/app-link";

const input = z.object({ patientAgreed: z.boolean().optional() });

/**
 * POST /api/patients/<id>/app-link: send or resend the app link by WhatsApp
 * (`portal.patient.send_app_link`, capability `app_account.manage`). Needs an
 * Idempotency-Key so a retry sends no second message. The ERP checks scope and consent.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const key = request.headers.get("Idempotency-Key");
  const parsed = input.safeParse(await request.json().catch(() => ({})));
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  if (!key) return apiFailure("idempotency_key_required", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.send_app_link",
      { patient: id, patient_agreed: parsed.data.patientAgreed === true },
      { idempotencyKey: key },
    );
    const res = apiSuccess(mapAppLinkState(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("out_of_scope", 403);
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: { fields: mapSendFieldErrors(error.fields) },
        });
    }
    return failFromError(error);
  }
}
