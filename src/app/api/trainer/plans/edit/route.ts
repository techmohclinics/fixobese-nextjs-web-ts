import { apiFailure } from "@/lib/api/response";
import { editInput, mapEdited } from "@/lib/trainer/plan-builder";
import { planCall } from "@/lib/trainer/plan-routes";

/** POST /api/trainer/plans/edit (`edit_workout_plan`, `workout_plan.edit`): a published plan's days from today on, with the row names. The ERP keeps the past days and the markings, versions the plan and tells the patient. Needs an Idempotency-Key. */
export async function POST(request: Request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = editInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { planName, ...rest } = parsed.data;
  return planCall("portal.workout_plans.edit_workout_plan", mapEdited, {
    body: { ...rest, plan_name: planName },
    idempotencyKey: key,
  });
}
