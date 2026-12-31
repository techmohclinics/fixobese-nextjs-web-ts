import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapMedicineSlots } from "@/lib/masters/medicine-slots";

/**
 * GET /api/masters/medicine-slots (`portal.medicine_slots.slots`, `medicine_slots.view`): the
 * slots that group the patient's Medicines screen. Read only: they are edited in the ERP.
 */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.medicine_slots.slots",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess({ rows: mapMedicineSlots(data) });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
