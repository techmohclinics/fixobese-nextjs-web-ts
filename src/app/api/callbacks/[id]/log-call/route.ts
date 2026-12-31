import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { CALL_OUTCOMES, mapCallbackDetail } from "@/lib/callbacks";

const body = z.object({
  outcome: z.enum(CALL_OUTCOMES),
  note: z.string().trim().max(300).nullish(),
});

/**
 * POST /api/callbacks/<id>/log-call (`portal.scheduling.log_call`, `callback.work`). The
 * answer is the request with its new status and call log. A request that is Session booked
 * or Closed is 409 `callback_not_open` with the current status.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return apiFailure("validation_error", 422, {
      details: { fields: parsed.error.issues.map((i) => String(i.path[0])) },
    });
  const key = request.headers.get("Idempotency-Key") ?? undefined;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.log_call",
      {
        callback_id: id,
        outcome: parsed.data.outcome,
        note: parsed.data.note || null,
      },
      { idempotencyKey: key },
    );
    return finish(apiSuccess(mapCallbackDetail(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
