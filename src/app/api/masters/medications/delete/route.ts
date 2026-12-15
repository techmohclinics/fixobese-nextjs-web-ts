import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { deleteInputSchema } from "@/lib/masters/erp-masters";
import { failMasterDelete } from "@/lib/masters/route-helpers";

/** POST /api/masters/medications/delete. In use: 409 `master_in_use` (make it inactive instead). */
export async function POST(request: Request) {
  const parsed = deleteInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { finish } = await staffCall<unknown>(
      "portal.masters.delete_medication",
      {
        id: parsed.data.id,
        modified: parsed.data.modified ?? null,
      },
    );
    return finish(apiSuccess({ id: parsed.data.id }));
  } catch (error) {
    if (error instanceof Response) return error;
    return failMasterDelete(error);
  }
}
