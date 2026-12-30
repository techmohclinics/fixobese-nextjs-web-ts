import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { packageCall, validId } from "@/lib/patient/package-route";

const body = z.object({ expectedModified: z.string().min(1).max(64) });

/**
 * POST /api/patients/<id>/package/undo-completion (`portal.patient_packages.undo_package_completion`,
 * `package.complete`): reopen the latest package when it is completed and no newer one exists. `expectedModified` is the card's `modified`; a package changed
 * meanwhile is 409 `conflict`. Needs an Idempotency-Key (a new one for each tap: the two calls undo
 * each other). The answer is the refreshed card.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const { id } = await params;
  if (!validId(id)) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return packageCall(
    "portal.patient_packages.undo_package_completion",
    "POST",
    { patient: id, expected_modified: parsed.data.expectedModified },
    undefined,
    key,
  );
}
