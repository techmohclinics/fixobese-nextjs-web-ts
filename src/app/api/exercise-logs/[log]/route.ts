import { apiFailure } from "@/lib/api/response";
import { activityRead } from "@/lib/patient/activity-routes";
import { mapExerciseLog } from "@/lib/patient/activity";

/** GET /api/exercise-logs/<log> (`portal.exercise_logs.exercise_log`, `workout_plan.view`): the read-only side panel. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ log: string }> },
) {
  const { log } = await params;
  if (!log || log.length > 140) return apiFailure("not_found", 404);
  return activityRead(
    "portal.exercise_logs.exercise_log",
    { log },
    mapExerciseLog,
  );
}
