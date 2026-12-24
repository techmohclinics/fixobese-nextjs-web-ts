import { apiFailure } from "@/lib/api/response";
import { mapDefaults } from "@/lib/trainer/plan-builder";
import { planCall } from "@/lib/trainer/plan-routes";

/** GET /api/trainer/plans/defaults?patient= (`workout_plan_defaults`, `workout_plan.edit`): what a new plan starts with. */
export async function GET(request: Request) {
  const patient = new URL(request.url).searchParams.get("patient");
  if (!patient || patient.length > 140)
    return apiFailure("validation_error", 422);
  return planCall("portal.workout_plans.workout_plan_defaults", mapDefaults, {
    query: { patient },
  });
}
