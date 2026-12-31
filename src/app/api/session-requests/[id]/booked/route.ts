import { apiFailure } from "@/lib/api/response";
import { changeRequest, validRequestId } from "@/lib/session-request-route";

/** POST /api/session-requests/<id>/booked (`portal.session_requests.mark_session_request_booked`, `session_request.work`). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validRequestId(id)) return apiFailure("not_found", 404);
  return changeRequest(
    request,
    "portal.session_requests.mark_session_request_booked",
    {
      request_id: id,
    },
  );
}
