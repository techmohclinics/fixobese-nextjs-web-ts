import { apiFailure } from "@/lib/api/response";
import { mapBuilderPlan, publishInput } from "@/lib/trainer/plan-builder";
import { planCall } from "@/lib/trainer/plan-routes";

/** POST /api/trainer/plans/publish {plan, modified} (`publish_workout_plan`, `workout_plan.edit`): publishes the saved draft; the patient is told by the ERP. Needs an Idempotency-Key. */
export async function POST(request: Request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = publishInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return planCall("portal.workout_plans.publish_workout_plan", mapBuilderPlan, {
    body: parsed.data,
    idempotencyKey: key,
  });
}
