import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapMedicationSettings } from "@/lib/masters/medication-settings";

/**
 * GET /api/masters/medication-settings (`portal.medication_settings.medication_settings`,
 * `medication_settings.view`): the four settings that apply to all clinics. Read only:
 * they are edited in the ERP. The ERP refuses a user without the capability (403).
 */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.medication_settings.medication_settings",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess(mapMedicationSettings(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
