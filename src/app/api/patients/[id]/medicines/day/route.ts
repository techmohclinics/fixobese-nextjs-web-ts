import { apiFailure } from "@/lib/api/response";
import { patientRead } from "@/lib/auth/patient-read";
import { DATE_PARAM, mapMedicineSchedule } from "@/lib/patient/erp-medicines";

/** GET /api/patients/<id>/medicines/day?date=YYYY-MM-DD (portal.medicines.day); any day, past or future. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const date = new URL(request.url).searchParams.get("date") ?? undefined;
  if (date !== undefined && !DATE_PARAM.test(date))
    return apiFailure("validation_error", 422);
  return patientRead(
    "portal.medicines.day",
    { patient: id, date },
    mapMedicineSchedule,
  );
}
