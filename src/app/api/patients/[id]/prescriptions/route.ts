import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapPrescriptionsCard } from "@/lib/patient/erp-prescriptions";

/** GET /api/patients/<id>/prescriptions (portal.medicines.card). Missing and out-of-scope answer the same 404. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.medicines.card",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess(mapPrescriptionsCard(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (
      isV1Error(error) &&
      (error.code === "OUT_OF_SCOPE" || error.code === "NOT_FOUND")
    )
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
