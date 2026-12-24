import { apiFailure } from "@/lib/api/response";
import { copyInput, mapCopied } from "@/lib/trainer/plan-builder";
import { planCall } from "@/lib/trainer/plan-routes";

/** POST /api/trainer/plans/copy (`copy_workout_days`, `workout_plan.edit`): "Copy day to" and "Copy week to" with "Increase by". Stateless: it returns the days with the copies made; nothing is stored. */
export async function POST(request: Request) {
  const parsed = copyInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { weeks, days, copy } = parsed.data;
  return planCall("portal.workout_plans.copy_workout_days", mapCopied, {
    body: {
      weeks,
      days,
      copy: {
        kind: copy.kind,
        from_week: copy.fromWeek,
        ...(copy.fromDay ? { from_day: copy.fromDay } : {}),
        all_weeks: copy.allWeeks ?? false,
        to_days: copy.toDays ?? [],
        to_weeks: copy.toWeeks ?? [],
        increase_reps: copy.increaseReps ?? 0,
        increase_weight: copy.increaseWeight ?? 0,
      },
    },
  });
}
