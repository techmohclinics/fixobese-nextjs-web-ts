import { apiFailure } from "@/lib/api/response";
import { mapExercise1 } from "@/lib/masters/activity";
import { newExerciseInput } from "@/lib/trainer/exercise-library";
import { planCall } from "@/lib/trainer/plan-routes";

/**
 * POST /api/trainer/exercises (`add_exercise`, `exercise.add`): "+ New exercise". The ERP saves it
 * active, added by the caller and not shown to patients; nothing else can be set from here, and
 * the trainer cannot change it afterwards. No Idempotency-Key exists for it: a second try after
 * a lost answer gets the "name already exists" field error.
 */
export async function POST(request: Request) {
  const parsed = newExerciseInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  const i = parsed.data;
  return planCall("portal.activity_masters.add_exercise", mapExercise1, {
    body: {
      exercise: i.name,
      body_part: i.bodyPart,
      type: i.type,
      tracking: i.tracking,
      default_sets: i.sets ?? null,
      default_reps: i.reps ?? null,
      default_weight: i.weight ?? null,
      default_duration: i.duration ?? null,
      image_tickets: i.tickets,
    },
  });
}
