import { apiFailure } from "@/lib/api/response";
import { patientRead } from "@/lib/auth/patient-read";
import { HISTORY_STATUSES, mapDoseHistory } from "@/lib/patient/erp-medicines";

/** GET /api/patients/<id>/medicines/history?status=Ongoing|Finished|Stopped (portal.medicines.history). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const status = new URL(request.url).searchParams.get("status") ?? undefined;
  if (
    status !== undefined &&
    !(HISTORY_STATUSES as readonly string[]).includes(status)
  )
    return apiFailure("validation_error", 422);
  return patientRead(
    "portal.medicines.history",
    { patient: id, status },
    mapDoseHistory,
  );
}
