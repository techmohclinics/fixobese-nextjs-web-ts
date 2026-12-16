import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { changeRequest, validRequestId } from "@/lib/session-request-route";

const body = z.object({ note: z.string().max(1000) });

/**
 * POST /api/session-requests/<id>/close {note} (`portal.session_requests.close_session_request`,
 * `session_request.work`): closes with a short note, required, up to 300 characters (the ERP
 * checks it and names `note` when refused).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validRequestId(id)) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return changeRequest(
    request,
    "portal.session_requests.close_session_request",
    {
      request_id: id,
      note: parsed.data.note,
    },
  );
}
