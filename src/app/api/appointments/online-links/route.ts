import type { NextResponse } from "next/server";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { mapAppointments, type ApptRow } from "@/lib/appointments";

const PAGE = 100;
const MAX_PAGES = 5;
const query = z.object({ clinic: z.string().min(1).max(140).optional() });

const needed = z.object({
  total: z.number(),
  rows: z.array(
    z.object({
      appointment: z.string(),
      patient: z.object({ id: z.string(), name: z.string().nullable() }),
      practitioner: z.object({ id: z.string(), name: z.string().nullable() }),
      clinic: z.object({ id: z.string(), name: z.string() }),
      starts_at: z.string(),
      minutes: z.number(),
    }),
  ),
});
/** The ERP's own list of online visits with no link, as the list's row shape. */
const toRow = (r: z.infer<typeof needed>["rows"][number]): ApptRow => ({
  id: r.appointment,
  patient: r.patient,
  service: null,
  practitionerName: r.practitioner.name ?? r.practitioner.id,
  startsAt: r.starts_at,
  minutes: r.minutes,
  online: true,
  clinic: r.clinic.name,
  provider: null,
  bookedBy: "Clinic",
  status: "Booked",
  canChange: null,
  sameVisit: null,
  uses: null,
  trial: null,
});

/**
 * GET /api/appointments/online-links?clinic (ADM-072): Needed is the ERP's own list
 * (`portal.scheduling.links_needed`: online, open, no link, today and the next 30 days,
 * soonest first). Added is `portal.scheduling.appointments` with `link=added` (guide v5, W3),
 * read up to 5 × 100 visits per tab. Either may be cut at that size, and the answer says so. The link itself is never sent.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    let truncated = false;
    let finishLast: ((res: NextResponse) => NextResponse) | null = null;
    const needList: ApptRow[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const { data, finish } = await staffCall<unknown>(
        "portal.scheduling.links_needed",
        undefined,
        {
          http: "GET",
          query: {
            clinic: parsed.data.clinic,
            days: 30,
            page,
            page_size: PAGE,
          },
        },
      );
      finishLast = finish;
      const list = needed.parse(data);
      needList.push(...list.rows.map(toRow));
      if (page * PAGE >= list.total) break;
      if (page === MAX_PAGES) truncated = true;
    }
    const seen = new Map<string, ApptRow>();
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
              // Guide v5 (W3): the ERP keeps online visits with a link; counts and paging follow it.
              link: "added",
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
    const added = [...seen.values()].sort((a, b) =>
      a.startsAt.localeCompare(b.startsAt),
    );
    const res = apiSuccess({ needed: needList, added, truncated });
    res.headers.set("Cache-Control", "no-store");
    return finishLast ? finishLast(res) : res;
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
