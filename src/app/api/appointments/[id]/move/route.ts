import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";

const body = z.object({
  /** The new time exactly as `free_slots` gave it (UTC, `Z`). */
  startsAt: z.string().datetime(),
});
const half = z.object({ status: z.string().optional() }).nullish();
const answer = z.object({
  starts_at: z.string(),
  paired: half,
  rebooked: z.unknown().nullish(),
});

/**
 * POST /api/appointments/<id>/move (`portal.scheduling.move`, `appointment.book`). Always
 * sends the browser's Idempotency-Key: without one a retry gets 422 "same time". The
 * answer says what happened to a paired dietitian visit.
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
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.move",
      { appointment: id, starts_at: parsed.data.startsAt },
      { idempotencyKey: key },
    );
    const r = answer.parse(data);
    return finish(
      apiSuccess({
        startsAt: r.starts_at,
        pairedCancelled: r.paired?.status === "Cancelled",
        rebooked: Boolean(r.rebooked),
      }),
    );
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
