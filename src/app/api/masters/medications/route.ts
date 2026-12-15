import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import {
  mapMedications,
  medicationInput,
  toMedicationBody,
  mapMedications as mapOne,
} from "@/lib/masters/erp-records";
import { failMasterSave } from "@/lib/masters/route-helpers";

const get = (method: string) =>
  staffCall<unknown>(method, undefined, { http: "GET" });

/** GET /api/masters/medications: the records plus the lists the dialog picks from. */
export async function GET() {
  try {
    // One after another so a token refresh happens once.
    const list = await get("portal.masters.medications");
    const forms = await get("portal.masters.dosage_forms");
    const dosages = await get("portal.masters.dosages");
    const durations = await get("portal.masters.durations");
    const options = await get("portal.masters.medication_options");
    const names = (data: unknown, key: string, field: string) =>
      (
        z
          .object({ [key]: z.array(z.record(z.string(), z.unknown())) })
          .parse(data)[key] as Record<string, string>[]
      ).map((r) => r[field]);
    const res = apiSuccess({
      rows: mapMedications(list.data),
      options: {
        dosageForms: names(forms.data, "dosage_forms", "dosage_form"),
        dosages: names(dosages.data, "dosages", "dosage"),
        durations: names(durations.data, "durations", "id"),
      },
    });
    res.headers.set("Cache-Control", "no-store");
    return options.finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/** POST /api/masters/medications: add (no id) or edit (id + modified). Active false makes it inactive. */
export async function POST(request: Request) {
  const parsed = medicationInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.save_medication",
      toMedicationBody(parsed.data),
    );
    return finish(apiSuccess(mapOne({ medications: [data] })[0]));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failMasterSave(error, { medication: "name" });
  }
}
