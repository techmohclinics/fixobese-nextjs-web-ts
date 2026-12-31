import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";

const body = z.object({ link: z.string().trim().min(1).max(500).nullable() });
const answer = z.object({
  provider: z.string().nullable(),
  changed: z.boolean(),
});

/**
 * POST /api/appointments/<id>/meeting-link (`portal.scheduling.set_meeting_link`,
 * `appointment.book`): `link` is the pasted Google Meet or Zoom link, or null to remove it.
 * The answer never has the link. A rejected link is 422 `validation_error` (the ERP's
 * sentences are not passed on); a repeat with the same link is `changed: false`.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const key = request.headers.get("Idempotency-Key") ?? undefined;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.set_meeting_link",
      { appointment: id, link: parsed.data.link },
      { idempotencyKey: key },
    );
    const r = answer.parse(data);
    return finish(apiSuccess({ provider: r.provider, changed: r.changed }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
