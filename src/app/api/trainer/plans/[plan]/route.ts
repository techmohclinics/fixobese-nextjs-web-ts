import { apiFailure } from "@/lib/api/response";
import { mapBuilderPlan } from "@/lib/trainer/plan-builder";
import { planCall } from "@/lib/trainer/plan-routes";

/** GET /api/trainer/plans/<plan> (`workout_plan`, `workout_plan.view`): one plan with row names, tracking and the edit flags, for the builder. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ plan: string }> },
) {
  const { plan } = await params;
  if (!plan || plan.length > 140) return apiFailure("not_found", 404);
  return planCall("portal.workout_plans.workout_plan", mapBuilderPlan, {
    query: { plan },
  });
}
