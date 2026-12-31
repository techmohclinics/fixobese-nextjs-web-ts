import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapPlan } from "@/lib/patient/workout-plan";

/**
 * GET /api/workout-plans/<plan> (`portal.workout_plans.workout_plan`, `workout_plan.view`):
 * one plan, week by week. A missing plan, one out of reach and a draft the user may not edit
 * all get the same 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ plan: string }> },
) {
  const { plan } = await params;
  if (!plan || plan.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.workout_plans.workout_plan",
      undefined,
      { http: "GET", query: { plan } },
    );
    const res = apiSuccess(mapPlan(data));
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
