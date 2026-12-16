import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { CANCEL_REASONS } from "@/lib/appointments";
import { failScheduling } from "@/lib/scheduling-errors";

const body = z.object({ reason: z.enum(CANCEL_REASONS).nullish() });

/**
 * POST /api/appointments/<id>/cancel (`portal.scheduling.cancel`, `appointment.book`). The
 * reason is optional. Cancelling the doctor's visit also cancels a paired dietitian visit;
 * a repeat cancel is VISIT_NOT_OPEN.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("invalid_request", 400);
  const key = request.headers.get("Idempotency-Key") ?? undefined;
  try {
    const { finish } = await staffCall<unknown>(
      "portal.scheduling.cancel",
      {
        appointment: id,
        ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
      },
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ status: "Cancelled" }));
  } catch (error) {
    if (error instanceof Response) return error;
    return failScheduling(error);
  }
}
