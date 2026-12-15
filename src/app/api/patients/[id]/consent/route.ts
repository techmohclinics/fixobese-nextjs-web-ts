import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapConsentView } from "@/lib/patient/app-account";

/** GET /api/patients/<id>/consent (portal.patient.accepted_consent): the notice the patient accepted, read only. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.accepted_consent",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess(mapConsentView(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error)) {
      if (error.code === "NOT_FOUND") return apiFailure("not_accepted", 404);
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
    }
    return failFromError(error);
  }
}
