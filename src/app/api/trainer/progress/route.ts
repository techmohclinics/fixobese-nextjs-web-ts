import { apiFailure } from "@/lib/api/response";
import { mapProgress, progressQuery } from "@/lib/trainer/progress";
import { planCall } from "@/lib/trainer/plan-routes";

/** GET /api/trainer/progress?patient&weekOf&plan (`trainer_progress`, `workout_plan.view`): the patient's week grid, plan completion, heaviest weights and earlier plans. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const parsed = progressQuery.safeParse({
    patient: q.get("patient") ?? "",
    weekOf: q.get("weekOf") || undefined,
    plan: q.get("plan") || undefined,
  });
  if (!parsed.success) return apiFailure("invalid_request", 422);
  const { patient, weekOf, plan } = parsed.data;
  return planCall("portal.trainer.trainer_progress", mapProgress, {
    query: {
      patient,
      ...(weekOf ? { week_of: weekOf } : {}),
      ...(plan ? { plan } : {}),
    },
  });
}
