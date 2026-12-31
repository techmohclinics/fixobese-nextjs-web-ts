import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";

const requestSchema = z.object({
  ids: z.array(z.string().min(1).max(140)).min(1).max(100),
});

/** POST /api/notifications/read { ids } (portal.notifications.mark_read). Unknown ids are ignored by the ERP. */
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<{ unread_count?: number }>(
      "portal.notifications.mark_read",
      { ids: parsed.data.ids },
    );
    return finish(apiSuccess({ unreadCount: data?.unread_count ?? null }));
  } catch (error) {
    if (error instanceof Response) return error;
    return failFromError(error);
  }
}
