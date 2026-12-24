import { apiFailure } from "@/lib/api/response";
import { mapTemplate, templateQuery } from "@/lib/trainer/plan-builder";
import { planCall } from "@/lib/trainer/plan-routes";

/** GET /api/trainer/plans/template?patient=&source= (`workout_plan_template`, `workout_plan.edit`): "Start from", `source` "last" or a published plan's id. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const parsed = templateQuery.safeParse({
    patient: q.get("patient"),
    source: q.get("source") ?? undefined,
  });
  if (!parsed.success) return apiFailure("validation_error", 422);
  return planCall("portal.workout_plans.workout_plan_template", mapTemplate, {
    query: parsed.data,
  });
}
