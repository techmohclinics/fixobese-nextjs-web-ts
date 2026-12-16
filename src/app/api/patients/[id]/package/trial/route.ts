import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { packageCall, validId } from "@/lib/patient/package-route";

const body = z.object({ selected: z.boolean() });

/**
 * POST /api/patients/<id>/package/trial (`portal.patient_packages.set_nutritionist_trial`,
 * `package.nutritionist_trial`): select or take back the dietitian trial. The request carries
 * the wanted state, so a repeat is harmless.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validId(id)) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return packageCall("portal.patient_packages.set_nutritionist_trial", "POST", {
    patient: id,
    selected: parsed.data.selected,
  });
}
