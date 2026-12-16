import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  detailsUpdateInput,
  mapDetailsFieldErrors,
  mapPersonalDetails,
} from "@/lib/patient/personal-details";

/**
 * GET /api/patients/<id>/details: the personal details of a patient
 * (`portal.patient.details`, capability `patient.view`). An unknown patient and one outside
 * the user's scope answer the same 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.details",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess(mapPersonalDetails(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    return failFromError(error);
  }
}

/**
 * POST /api/patients/<id>/details: save the changed fields (`portal.patient.update_details`,
 * capability `patient.edit_demographics`). The mobile number has its own route. A stale token
 * is a 409; the ERP checks scope, capability and every rule.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = detailsUpdateInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  const b = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.update_details",
      {
        patient: id,
        expected_modified: b.expectedModified,
        ...(b.firstName !== undefined ? { first_name: b.firstName } : {}),
        ...(b.middleName !== undefined ? { middle_name: b.middleName } : {}),
        ...(b.lastName !== undefined ? { last_name: b.lastName } : {}),
        ...(b.gender !== undefined ? { gender: b.gender } : {}),
        ...(b.email !== undefined ? { email: b.email } : {}),
        ...(b.dateOfBirth !== undefined
          ? { date_of_birth: b.dateOfBirth }
          : {}),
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
