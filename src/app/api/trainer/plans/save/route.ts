import { apiFailure } from "@/lib/api/response";
import { mapBuilderPlan, saveInput } from "@/lib/trainer/plan-builder";
import { planCall } from "@/lib/trainer/plan-routes";

/**
 * POST /api/trainer/plans/save (`save_workout_plan`, `workout_plan.edit`): the whole draft,
 * new (no `plan`) or replacing the draft `plan` with its `modified`. The ERP has no
 * Idempotency-Key here, so a repeated new draft makes a second one; the screen saves once and
 * keeps the plan's id from then on.
 */
export async function POST(request: Request) {
  const parsed = saveInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { planName, startDate, plan, modified, ...rest } = parsed.data;
  return planCall("portal.workout_plans.save_workout_plan", mapBuilderPlan, {
    body: {
      ...rest,
      plan_name: planName,
      start_date: startDate,
      ...(plan ? { plan, modified } : {}),
    },
  });
}
