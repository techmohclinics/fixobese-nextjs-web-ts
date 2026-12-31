import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { mapEndDate } from "@/lib/patient/package";
import { packageCall, validId } from "@/lib/patient/package-route";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const preview = z.object({
  packageId: z.string().min(1).max(140),
  startDate: day,
});
const change = z.object({
  endDate: day,
  expectedModified: z.string().min(1).max(64),
});

/**
 * GET /api/patients/<id>/package/end-date?packageId&startDate
 * (`portal.patient_packages.package_end_date`, `package.assign`): the Assign form's read-only
 * end date. The client never works it out (month ends are the ERP's rule).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validId(id)) return apiFailure("not_found", 404);
  const parsed = preview.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  return packageCall(
    "portal.patient_packages.package_end_date",
    "GET",
    {
      patient: id,
      package: parsed.data.packageId,
      start_date: parsed.data.startDate,
    },
    (data) => ({ endDate: mapEndDate(data) }),
  );
}

/**
 * POST /api/patients/<id>/package/end-date (`portal.patient_packages.change_package_end_date`,
 * `package.change_end_date`): `expectedModified` is the card's `modified`; a card changed
 * meanwhile is 409 `conflict` and the dialog reloads it.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validId(id)) return apiFailure("not_found", 404);
  const parsed = change.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return packageCall(
    "portal.patient_packages.change_package_end_date",
    "POST",
    {
      patient: id,
      end_date: parsed.data.endDate,
      expected_modified: parsed.data.expectedModified,
    },
  );
}
