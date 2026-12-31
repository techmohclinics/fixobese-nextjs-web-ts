import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

const input = z.object({ flag: z.string().min(1).max(140) });

/**
 * POST /api/wellbeing-flags/action: mark a flag actioned (`portal.wellbeing_flags.action`).
 * There is no idempotency key on the ERP side: a second call, from another person or a
 * retry, gets 409 `already_actioned` and the row is simply gone.
 */
export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { finish } = await staffCall<unknown>(
      "portal.wellbeing_flags.action",
      { flag: parsed.data.flag },
    );
    return finish(apiSuccess({ actioned: true }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "CONFLICT") return apiFailure("already_actioned", 409);
      if (error.code === "NOT_FOUND" || error.code === "OUT_OF_SCOPE")
        return apiFailure("not_found", 404);
    }
    return failFromError(error);
  }
}
