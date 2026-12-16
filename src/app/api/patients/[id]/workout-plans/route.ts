import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapPlans } from "@/lib/patient/workout-plan";

/**
 * GET /api/patients/<id>/workout-plans (`portal.workout_plans.workout_plans`,
 * `workout_plan.view`): the patient's plans, latest start first. The ERP lists drafts only
 * for someone who may edit the plan. Out of scope is the same 404 as an unknown patient.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.workout_plans.workout_plans",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess({ plans: mapPlans(data) });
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
