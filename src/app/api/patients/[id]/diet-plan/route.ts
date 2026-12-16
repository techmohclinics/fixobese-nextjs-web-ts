import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapDietPlan } from "@/lib/patient/diet-plan";

/**
 * GET /api/patients/<id>/diet-plan: the published plan, its targets and the version list
 * (`portal.diet_plans.plan`, `food_log.view`). Read only: building and publishing belong
 * to the Dietitian (`diet_plan.edit`), so there is no write route here. Out of scope is
 * the same 404 as an unknown patient.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.plan",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess(mapDietPlan(data));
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
