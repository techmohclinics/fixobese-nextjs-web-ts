import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";

const body = z.object({
  outcome: z.enum(["Completed", "Didn't Attend"]),
  /** The outcome the screen shows now, when correcting one. */
  replaces: z.enum(["Completed", "Didn't Attend"]).nullish(),
});

/**
 * POST /api/appointments/<id>/outcome (`portal.scheduling.record_outcome`,
 * `appointment.book`). The browser's Idempotency-Key makes a double click one request.
 * Nothing is reported as saved until the ERP has confirmed it.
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
      "portal.scheduling.record_outcome",
      {
        appointment: id,
        outcome: parsed.data.outcome,
        ...(parsed.data.replaces ? { replaces: parsed.data.replaces } : {}),
      },
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ outcome: parsed.data.outcome }));
  } catch (error) {
    if (error instanceof Response) return error;
    return failScheduling(error);
  }
}
