import { apiFailure } from "@/lib/api/response";
import { activityRead } from "@/lib/patient/activity-routes";
import { isDate, mapWeekGrid } from "@/lib/patient/activity";

/** GET /api/patients/<id>/week-grid?date=YYYY-MM-DD (`portal.activity.week_grid`, `workout_plan.view`): Monday to Sunday of that date. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const date = new URL(request.url).searchParams.get("date");
  if (!isDate(date)) return apiFailure("validation_error", 422);
  return activityRead(
    "portal.activity.week_grid",
    { patient: id, date },
    mapWeekGrid,
  );
}
