import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  mapDetailsFieldErrors,
  mapPersonalDetails,
  mobileChangeInput,
} from "@/lib/patient/personal-details";

/**
 * POST /api/patients/<id>/details/mobile: change the number the patient signs in with
 * (`portal.patient.change_mobile`, capability `patient.edit_demographics`, 30 an hour).
 * There is no idempotency key: after a lost answer the screen reads the details again.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = mobileChangeInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.change_mobile",
      {
        patient: id,
        mobile: parsed.data.mobile,
        expected_modified: parsed.data.expectedModified,
      },
    );
    const res = apiSuccess(mapPersonalDetails(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: { fields: mapDetailsFieldErrors(error.fields) },
        });
    }
    return failFromError(error);
  }
}
