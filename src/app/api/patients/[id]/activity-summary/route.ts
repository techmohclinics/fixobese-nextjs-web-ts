import { apiFailure } from "@/lib/api/response";
import { activityRead } from "@/lib/patient/activity-routes";
import { mapActivitySummary } from "@/lib/patient/activity";

/** GET /api/patients/<id>/activity-summary (`portal.activity.patient_summary`, `workout_plan.view`): the Activity tab header. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  return activityRead(
    "portal.activity.patient_summary",
    { patient: id },
    mapActivitySummary,
  );
}
