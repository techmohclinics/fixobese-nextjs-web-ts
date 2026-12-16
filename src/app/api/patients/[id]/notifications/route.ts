import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapNotificationsCard } from "@/lib/patient/notifications";

/**
 * GET /api/patients/<id>/notifications (`portal.profile_settings.profile_settings`,
 * `patient.view`): the patient's notification choices and research consent, read only. The
 * card is null for a user without `notification_choice.view`; the screen then draws nothing.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.profile_settings.profile_settings",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess({ card: mapNotificationsCard(data) });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
