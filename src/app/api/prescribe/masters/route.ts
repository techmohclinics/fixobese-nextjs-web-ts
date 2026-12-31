import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapMasters } from "@/lib/prescribing/erp-masters";

/** GET /api/prescribe/masters: the lists the Prescribe form picks from (active medications only). */
export async function GET() {
  try {
    // One after another so a token refresh happens once, not four times.
    const get = async (method: string) =>
      staffCall<unknown>(method, undefined, { http: "GET" });
    const medications = await get("portal.masters.medications");
    const dosageForms = await get("portal.masters.dosage_forms");
    const dosages = await get("portal.masters.dosages");
    const durations = await get("portal.masters.durations");
    const options = await get("portal.masters.medication_options");
    const res = apiSuccess(
      mapMasters({
        medications: medications.data,
        dosageForms: dosageForms.data,
        dosages: dosages.data,
        durations: durations.data,
        options: options.data,
      }),
    );
    res.headers.set("Cache-Control", "no-store");
    return options.finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
