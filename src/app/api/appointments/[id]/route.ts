import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { mapAppointmentDetail } from "@/lib/appointments";
import { failScheduling } from "@/lib/scheduling-errors";

/**
 * GET /api/appointments/<id>: one visit with its history (`portal.scheduling.appointment`,
 * `appointment.view`). A visit outside the user's scope is the same 404 as an unknown one.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.appointment",
      undefined,
      { http: "GET", query: { appointment: id } },
    );
    const res = apiSuccess(mapAppointmentDetail(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
