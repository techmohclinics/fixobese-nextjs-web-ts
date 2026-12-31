import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  mapSettings,
  settingsInput,
  toSettingsBody,
} from "@/lib/masters/activity";
import { failMasterSave } from "@/lib/masters/route-helpers";

/** GET /api/activity-settings (`settings.activity_view`): the one set of settings for every clinic. */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.activity_masters.activity_settings",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess(mapSettings(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/**
 * POST /api/activity-settings (`settings.activity`, Business Admin only): saves the whole
 * screen with the `modified` that was read. The ERP checks each range and names the field;
 * a stale token is a 409. The Undo window is a fixed rule and is not sent.
 */
export async function POST(request: Request) {
  const parsed = settingsInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.activity_masters.save_activity_settings",
      toSettingsBody(parsed.data),
    );
    return finish(apiSuccess(mapSettings(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("forbidden", 403);
    return failMasterSave(error, {
      default_plan_weeks: "planWeeks",
      ending_soon_days: "endingSoonDays",
      backdated_days: "backdatedDays",
      inactivity_days: "inactivityDays",
    });
  }
}
