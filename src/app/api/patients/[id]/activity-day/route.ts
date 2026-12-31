import { apiFailure } from "@/lib/api/response";
import { activityRead } from "@/lib/patient/activity-routes";
import { isDate, mapActivityDay } from "@/lib/patient/activity";

/** GET /api/patients/<id>/activity-day?date=YYYY-MM-DD (`portal.activity.activity_day`, `workout_plan.view`): one day, read only. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const date = new URL(request.url).searchParams.get("date");
  if (!isDate(date)) return apiFailure("validation_error", 422);
  return activityRead(
    "portal.activity.activity_day",
    { patient: id, date },
    mapActivityDay,
  );
}
