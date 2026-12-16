import type { NextResponse } from "next/server";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapAppointments, type ApptRow } from "@/lib/appointments";

const PAGE = 100;
const MAX_PAGES = 5;
const query = z.object({ clinic: z.string().min(1).max(140).optional() });

/**
 * GET /api/appointments/online-links?clinic (ADM-072): the upcoming and today's online visits
 * that are still open, split into those without a link (Needed) and with one (Added). Built
 * from `portal.scheduling.appointments`, which has no online filter, so it reads up to
 * 5 × 100 visits per tab and says when there were more. The link itself is never sent.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const seen = new Map<string, ApptRow>();
    let truncated = false;
    let finishLast: ((res: NextResponse) => NextResponse) | null = null;
    for (const tab of ["today", "upcoming"] as const) {
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        const { data, finish } = await staffCall<unknown>(
          "portal.scheduling.appointments",
          undefined,
          {
            http: "GET",
            query: {
              tab,
              service: "all",
              clinic: parsed.data.clinic,
              page,
              page_size: PAGE,
            },
          },
        );
        finishLast = finish;
        const list = mapAppointments(data);
        for (const r of list.rows) {
          if (r.online && (r.status === "Booked" || r.status === "Moved"))
            seen.set(r.id, r);
        }
        if (page * PAGE >= list.total) break;
        if (page === MAX_PAGES) truncated = true;
      }
    }
    const rows = [...seen.values()].sort((a, b) =>
      a.startsAt.localeCompare(b.startsAt),
    );
    const res = apiSuccess({
      needed: rows.filter((r) => !r.provider),
      added: rows.filter((r) => r.provider),
      truncated,
    });
    res.headers.set("Cache-Control", "no-store");
    return finishLast ? finishLast(res) : res;
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
