import { z } from "zod";
import env from "@/env";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { DEFAULT_MEETING_HOSTS, validateMeetingLink } from "@/lib/meeting-link";

const linkSchema = z.object({ url: z.string(), provider: z.string() });

/**
 * POST /api/consultations/<id>/join (portal.scheduling.join): the ERP records
 * "Joined the online consult" and gives the link. The link is only returned when
 * it passes the host allow-list; otherwise the row is treated as "Link pending".
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.join",
      { appointment: id },
    );
    const link = linkSchema.parse(data);
    const hosts = env.TRUSTED_MEETING_HOSTS.length
      ? env.TRUSTED_MEETING_HOSTS
      : DEFAULT_MEETING_HOSTS;
    const checked = validateMeetingLink(link.url, hosts);
    if (!checked.ok) return finish(apiFailure("link_rejected", 409) as never);
    return finish(apiSuccess({ url: checked.url, provider: link.provider }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (error.code === "NO_MEETING_LINK")
        return apiFailure("no_meeting_link", 409);
    }
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
