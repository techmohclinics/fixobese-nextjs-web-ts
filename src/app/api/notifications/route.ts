import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { targetFromErpLink } from "@/lib/notifications";

const querySchema = z.object({
  limit: z.coerce.number().int().min(2).max(100).default(50),
  before: z.string().min(1).max(40).optional(),
});

const pageSchema = z.object({
  has_more: z.boolean(),
  unread_count: z.number().int().nonnegative(),
  notifications: z.array(
    z.object({
      id: z.string(),
      title: z.string().nullable(),
      description: z.string().nullable(),
      link: z.string().nullable(),
      read: z.boolean(),
      created: z.string(),
    }),
  ),
});

/**
 * GET /api/notifications?limit&before  (portal.notifications.list).
 * `limit` is at least 2: the ERP returns the `before` row again, so a page of one
 * could never advance. Polling this does not keep a session alive (FND-011).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.notifications.list",
      undefined,
      {
        http: "GET",
        query: { limit: parsed.data.limit, before: parsed.data.before },
      },
    );
    const page = pageSchema.parse(data);
    return finish(
      apiSuccess({
        hasMore: page.has_more,
        unreadCount: page.unread_count,
        items: page.notifications.map((n) => ({
          id: n.id,
          title: n.title ?? "",
          description: n.description ?? "",
          createdAt: n.created,
          read: n.read,
          ...targetFromErpLink(n.link),
        })),
      }),
    );
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
