import { apiFailure } from "@/lib/api/response";
import { changeRequest, validRequestId } from "@/lib/session-request-route";

/** POST /api/session-requests/<id>/contacted (`portal.session_requests.mark_session_request_contacted`, `session_request.work`). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validRequestId(id)) return apiFailure("not_found", 404);
  return changeRequest(
    request,
    "portal.session_requests.mark_session_request_contacted",
    {
      request_id: id,
    },
  );
}
