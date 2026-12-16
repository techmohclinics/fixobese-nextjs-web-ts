import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapPersonalPlan } from "@/lib/patient/workout-plan";

/**
 * GET /api/patients/<id>/personal-plan (`portal.personal_plan.personal_plan`,
 * `workout_plan.view`): what the patient added to their own plan. Staff only read it; there
 * is no write route.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.personal_plan.personal_plan",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess(mapPersonalPlan(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
