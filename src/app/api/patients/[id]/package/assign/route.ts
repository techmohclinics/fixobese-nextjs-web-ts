import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { packageCall, validId } from "@/lib/patient/package-route";

const body = z.object({
  packageId: z.string().min(1).max(140),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/**
 * POST /api/patients/<id>/package/assign (`portal.patient_packages.assign_package`,
 * `package.assign`). The end date is the ERP's, never sent. The ERP has no idempotency key
 * here: a repeat is refused or replaces the first, so the dialog reloads before a retry.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validId(id)) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return packageCall("portal.patient_packages.assign_package", "POST", {
    patient: id,
    package: parsed.data.packageId,
    start_date: parsed.data.startDate,
  });
}
