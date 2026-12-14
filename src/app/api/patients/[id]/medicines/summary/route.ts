import { patientRead } from "@/lib/auth/patient-read";
import { mapMedicineSummary } from "@/lib/patient/erp-medicines";

/** GET /api/patients/<id>/medicines/summary (portal.medicines.summary). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return patientRead(
    "portal.medicines.summary",
    { patient: id },
    mapMedicineSummary,
  );
}
