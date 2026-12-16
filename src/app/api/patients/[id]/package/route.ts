import { apiFailure } from "@/lib/api/response";
import { packageCall, validId } from "@/lib/patient/package-route";

/**
 * GET /api/patients/<id>/package (`portal.patient_packages.patient_package`, `patient.view`):
 * the package card, the history, what may be assigned and what the caller may do (`actions`).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validId(id)) return apiFailure("not_found", 404);
  return packageCall("portal.patient_packages.patient_package", "GET", {
    patient: id,
  });
}
