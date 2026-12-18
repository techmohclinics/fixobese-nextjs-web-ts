// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/**
 * ADM-098: the call-back to counselling to booking to outcome journey, walked through the real
 * portal routes against a small stateful stand-in for the ERP (writes never reach the real
 * ERP). The stand-in keeps call-backs and visits, so each step reads what the step before
 * wrote, as the screens do. Step "book the counselling session" (ADM-069) waits for the ERP's
 * counsellor list; the session is seeded as completed instead.
 */
const BASE = "https://erp.fixobese.test";
const S = `${BASE}/api/method/fixobese.api.v1.portal.scheduling.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));
const server = setupServer();

type Visit = {
  appointment: string;
  who: string;
  role: "Endocrinologist" | "Dietitian";
  starts_at: string;
  online: boolean;
  status: string;
  link: boolean;
  pair: string | null;
  history: {
    at: string;
    by: string;
    through: string;
    action: string;
    from_time: string | null;
    to_time: string | null;
  }[];
};
let callbacks: Record<string, unknown>[] = [];
let visits: Visit[] = [];
let sessionDone = false;
const NOW = "2026-12-18T05:00:00.000Z";
const T_DOC = "2026-12-21T04:30:00.000Z"; // 10:00 IST
const T_DIET = "2026-12-21T05:00:00.000Z";
const T_MOVED = "2026-12-22T04:30:00.000Z";
const T_PAST = "2026-12-16T04:30:00.000Z";

const ok = (data: unknown) => HttpResponse.json({ data });
const q = (r: Request) => new URL(r.url).searchParams;
const log = (v: Visit, action: string, from?: string, to?: string) =>
  v.history.push({
    at: NOW,
    by: "Front Desk",
    through: "portal",
    action,
    from_time: from ?? null,
    to_time: to ?? null,
  });
const row = (v: Visit) => ({
  appointment: v.appointment,
  patient: { id: "FXO-1", name: "Asha Patel" },
  practitioner: { id: v.who, name: v.who, service: v.role.toLowerCase() },
  starts_at: v.starts_at,
  minutes: 30,
  attend: {
    mode: v.online ? "online" : "in_person",
    clinic: { id: "T1", name: "Fixobese Surat" },
    link: v.online && v.link ? { provider: "google_meet" } : null,
  },
  booked_by: "Clinic",
  status: v.status,
  patient_can_change: null,
  same_visit: null,
  uses: null,
  trial: null,
});
const needing = () =>
  visits.filter(
    (v) =>
      ["Booked", "Moved", "Awaiting Outcome"].includes(v.status) &&
      v.starts_at < NOW,
  ).length;

const fakeErp = () =>
  server.use(
    http.post(`${S}add_callback`, async ({ request }) => {
      const b = (await request.json()) as Record<string, string>;
      const c = {
        id: `CB-${callbacks.length + 1}`,
        patient: null,
        name: b.person_name,
        mobile: b.mobile,
        clinic: "Fixobese Surat",
        help_with: b.help_with ?? null,
        best_time: null,
        note: null,
        source: b.source,
        status: "New",
        booked_visit: null,
        calls: 0,
        received_at: NOW,
        call_log: [] as unknown[],
      };
      callbacks.push(c);
      return ok(c);
    }),
    http.get(`${S}callbacks_list`, () =>
      ok({
        items: callbacks,
        new: callbacks.filter((c) => c.status === "New").length,
        page: 1,
        page_size: 25,
      }),
    ),
    http.post(`${S}log_call`, async ({ request }) => {
      const b = (await request.json()) as {
        callback_id: string;
        outcome: string;
      };
      const c = callbacks.find((x) => x.id === b.callback_id)!;
      (c.call_log as unknown[]).push({
        called_at: NOW,
        called_by: "front@desk",
        outcome: b.outcome,
        note: null,
      });
      c.calls = (c.calls as number) + 1;
      if (b.outcome === "Reached — booking the session") c.status = "Called";
      return ok(c);
    }),
    http.get(`${S}after_counselling`, () =>
      ok({
        items: sessionDone
          ? [
              {
                patient: "FXO-1",
                name: "Asha Patel",
                clinic: "Fixobese Surat",
                session_at: "2026-12-17T05:00:00.000Z",
                appointments_booked: visits.length > 0,
              },
            ]
          : [],
        total: sessionDone ? 1 : 0,
        page: 1,
      }),
    ),
    http.post(`${S}book`, async ({ request }) => {
      const b = (await request.json()) as {
        mode: string;
        starts_at: string;
        nutritionist_type?: string;
      };
      const online = b.mode === "online";
      const n = visits.length;
      const doc: Visit = {
        appointment: `APT-${n + 1}`,
        who: "Dr Meera Shah",
        role: "Endocrinologist",
        starts_at: b.starts_at,
        online,
        status: "Booked",
        link: false,
        pair: null,
        history: [],
      };
      log(doc, "Booked", null as never, b.starts_at);
      visits.push(doc);
      let paired: unknown = null;
      if (b.nutritionist_type) {
        const d: Visit = {
          ...doc,
          appointment: `APT-${n + 2}`,
          who: "Riya Dietitian",
          role: "Dietitian",
          starts_at: T_DIET,
          pair: doc.appointment,
          history: [],
        };
        log(d, "Booked", null as never, T_DIET);
        doc.pair = d.appointment;
        visits.push(d);
        paired = {
          appointment: d.appointment,
          practitioner: { id: d.who, name: d.who },
          starts_at: d.starts_at,
          mode: b.mode,
        };
      }
      return ok({
        appointment: doc.appointment,
        practitioner: { id: doc.who, name: doc.who },
        clinic: { id: "T1", name: "Fixobese Surat" },
        starts_at: doc.starts_at,
        mode: b.mode,
        paired,
      });
    }),
    http.get(`${S}appointments`, () =>
      ok({
        counts: {
          upcoming: visits.filter(
            (v) => v.starts_at >= NOW && v.status !== "Cancelled",
          ).length,
          today: 0,
          past: visits.filter((v) => v.starts_at < NOW).length,
          cancelled: visits.filter((v) => v.status === "Cancelled").length,
        },
        needing_outcome: needing(),
        page: 1,
        page_size: 25,
        total: visits.length,
        rows: visits.map(row),
      }),
    ),
    http.get(`${S}appointment`, ({ request }) => {
      const v = visits.find(
        (x) => x.appointment === q(request).get("appointment"),
      );
      if (!v)
        return HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "ERP raw text" } },
          { status: 403 },
        );
      const mate = visits.find(
        (x) => x.appointment === v.pair || x.pair === v.appointment,
      );
      return ok({
        ...row(v),
        service: "Initial consultation",
        patient: { id: "FXO-1", name: "Asha Patel", mobile: "+919876543210" },
        same_visit: mate
          ? {
              practitioner: {
                id: mate.who,
                name: mate.who,
                service: mate.role.toLowerCase(),
              },
              starts_at: mate.starts_at,
            }
          : null,
        cancelled:
          v.status === "Cancelled" ? { by: "Clinic", reason: null } : null,
        history: v.history,
      });
    }),
    http.post(`${S}set_meeting_link`, async ({ request }) => {
      const b = (await request.json()) as { appointment: string };
      visits.find((v) => v.appointment === b.appointment)!.link = true;
      return ok({ provider: "google_meet", changed: true });
    }),
    http.post(`${S}move`, async ({ request }) => {
      const b = (await request.json()) as {
        appointment: string;
        starts_at: string;
      };
      const v = visits.find((x) => x.appointment === b.appointment)!;
      const was = v.starts_at;
      v.starts_at = b.starts_at;
      v.status = "Moved";
      log(v, "Moved", was, b.starts_at);
      const mate = visits.find((x) => x.appointment === v.pair);
      if (mate) {
        mate.starts_at = "2026-12-22T05:00:00.000Z";
        mate.status = "Moved";
        log(mate, "Moved", T_DIET, mate.starts_at);
      }
      return ok({
        appointment: v.appointment,
        starts_at: v.starts_at,
        paired: mate ? { status: "Moved" } : null,
        rebooked: null,
      });
    }),
    http.post(`${S}cancel`, async ({ request }) => {
      const b = (await request.json()) as { appointment: string };
      const v = visits.find((x) => x.appointment === b.appointment)!;
      for (const x of [v, ...visits.filter((m) => m.appointment === v.pair)]) {
        x.status = "Cancelled";
        log(x, "Cancelled");
      }
      return ok({ status: "Cancelled" });
    }),
    http.post(`${S}record_outcome`, async ({ request }) => {
      const b = (await request.json()) as {
        appointment: string;
        outcome: string;
      };
      const v = visits.find((x) => x.appointment === b.appointment)!;
      v.status = b.outcome;
      log(v, b.outcome);
      return ok({ outcome: b.outcome });
    }),
  );

beforeEach(() => {
  server.listen({ onUnhandledRequest: "error" });
  vi.resetModules();
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  jar.set("fixobese_access", "fxa_1");
  jar.set("fixobese_refresh", "fxr_1");
  fakeErp();
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

const json = (body: unknown, key = crypto.randomUUID()) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(body),
  });
const get = (qs = "") => new Request(`https://p.test/x${qs}`);
const id = (v: string) => ({ params: Promise.resolve({ id: v }) });
const call = async <T>(res: Response) => (await res.json()).data as T;
const asText: string[] = [];
const seen = async (res: Response) => {
  const text = await res.clone().text();
  asText.push(text);
  return res;
};
type Row = { id: string; status: string; provider: string | null };

describe("ADM-098 call-back to counselling, booking, change and outcome", () => {
  it("TC-ADM-098-01 a new call-back appears as New and the New counter goes up", async () => {
    callbacks = [];
    visits = [];
    sessionDone = false;
    const cb = await import("@/app/api/callbacks/route");
    const added = await seen(
      await cb.POST(
        json({
          clinic: "T1",
          name: "Asha Patel",
          mobile: "9876543210",
          source: "Phone call",
        }),
      ),
    );
    expect(added.status).toBe(200);
    const list = await call<{ items: { status: string }[]; newCount: number }>(
      await seen(await cb.GET(get())),
    );
    expect(list.items.map((c) => c.status)).toEqual(["New"]);
    expect(list.newCount).toBe(1);
  });

  it("TC-ADM-098-02 logging 'Reached — booking the session' makes the status Called and the call is on the history", async () => {
    const { POST } = await import("@/app/api/callbacks/[id]/log-call/route");
    const detail = await call<{
      status: string;
      calls: number;
      callLog: { outcome: string }[];
    }>(
      await seen(
        await POST(
          json({ outcome: "Reached — booking the session" }),
          id("CB-1"),
        ),
      ),
    );
    expect(detail.status).toBe("Called");
    expect(detail.calls).toBe(1);
    expect(detail.callLog.map((l) => l.outcome)).toEqual([
      "Reached — booking the session",
    ]);
    const { GET } = await import("@/app/api/callbacks/route");
    expect((await call<{ newCount: number }>(await GET(get()))).newCount).toBe(
      0,
    );
  });

  it("TC-ADM-098-03 once the counselling session is completed, the patient shows in After the counselling session with nothing booked", async () => {
    sessionDone = true; // ADM-069 (booking the session) waits for the ERP's counsellor list
    const { GET } = await import("@/app/api/callbacks/after-counselling/route");
    const after = await call<{ rows: { patient: string; booked: boolean }[] }>(
      await seen(await GET(get())),
    );
    expect(after.rows).toEqual([
      expect.objectContaining({ patient: "FXO-1", booked: false }),
    ]);
  });

  it("TC-ADM-098-04 the online doctor-and-dietitian booking makes two linked visits; the link shows pending until one is saved", async () => {
    const book = await import("@/app/api/scheduling/book/route");
    const res = await seen(
      await book.POST(
        json({
          patient: "FXO-1",
          clinic: "T1",
          practitioner: "DR-1",
          appointmentType: "FIRST",
          mode: "online",
          startsAt: T_DOC,
          nutritionistType: "DIET",
        }),
      ),
    );
    const booked = await call<{
      id: string;
      paired: { id: string } | null;
      online: boolean;
    }>(res);
    expect(booked.online).toBe(true);
    expect(booked.paired?.id).toBe("APT-2");
    const list = await import("@/app/api/appointments/route");
    const before = await call<{ rows: Row[] }>(
      await seen(await list.GET(get())),
    );
    expect(before.rows.map((r) => r.provider)).toEqual([null, null]);
    const link = await import("@/app/api/appointments/[id]/meeting-link/route");
    const saved = await call<{ provider: string }>(
      await seen(
        await link.POST(
          json({ link: "https://meet.google.com/abc-defg-hij" }),
          id("APT-1"),
        ),
      ),
    );
    expect(saved.provider).toBe("google_meet");
    const after = await call<{ rows: Row[] }>(await list.GET(get()));
    expect(after.rows.find((r) => r.id === "APT-1")?.provider).toBe(
      "google_meet",
    );
    const { GET } = await import("@/app/api/callbacks/after-counselling/route");
    expect(
      (await call<{ rows: { booked: boolean }[] }>(await GET(get()))).rows[0]
        .booked,
    ).toBe(true);
  });

  it("TC-ADM-098-05 changing the time moves the dietitian too; cancelling one cancels both", async () => {
    const move = await import("@/app/api/appointments/[id]/move/route");
    const moved = await call<{ pairedCancelled: boolean }>(
      await seen(await move.POST(json({ startsAt: T_MOVED }), id("APT-1"))),
    );
    expect(moved.pairedCancelled).toBe(false);
    const detail = await import("@/app/api/appointments/[id]/route");
    const doc = await call<{ status: string; sameVisit: { startsAt: string } }>(
      await seen(await detail.GET(get(), id("APT-1"))),
    );
    expect(doc.status).toBe("Moved");
    expect(doc.sameVisit.startsAt).toBe("2026-12-22T05:00:00.000Z");
    const cancel = await import("@/app/api/appointments/[id]/cancel/route");
    await seen(await cancel.POST(json({ reason: null }), id("APT-1")));
    const list = await import("@/app/api/appointments/route");
    const rows = (await call<{ rows: Row[] }>(await list.GET(get()))).rows;
    expect(rows.map((r) => r.status)).toEqual(["Cancelled", "Cancelled"]);
  });

  it("TC-ADM-098-06 a past booked visit is counted in the banner, and recording an outcome takes it off", async () => {
    visits.push(
      ...["APT-9", "APT-10"].map((a, i) => ({
        appointment: a,
        who: "Dr Meera Shah",
        role: "Endocrinologist" as const,
        starts_at: i ? "2026-12-16T05:30:00.000Z" : T_PAST,
        online: false,
        status: "Booked",
        link: false,
        pair: null,
        history: [],
      })),
    );
    const list = await import("@/app/api/appointments/route");
    expect(
      (await call<{ needingOutcome: number }>(await list.GET(get())))
        .needingOutcome,
    ).toBe(2);
    const outcome = await import("@/app/api/appointments/[id]/outcome/route");
    await seen(await outcome.POST(json({ outcome: "Completed" }), id("APT-9")));
    expect(
      (await call<{ needingOutcome: number }>(await list.GET(get())))
        .needingOutcome,
    ).toBe(1);
    await seen(
      await outcome.POST(json({ outcome: "Didn't Attend" }), id("APT-10")),
    );
    expect(
      (await call<{ needingOutcome: number }>(await list.GET(get())))
        .needingOutcome,
    ).toBe(0);
  });

  it("TC-ADM-098-07 each visit's history lists its steps with who and when, and no message in the whole journey carries the ERP's own text", async () => {
    const detail = await import("@/app/api/appointments/[id]/route");
    const doc = await call<{ history: { action: string; by: string }[] }>(
      await detail.GET(get(), id("APT-1")),
    );
    expect(doc.history.map((h) => h.action)).toEqual([
      "Booked",
      "Moved",
      "Cancelled",
    ]);
    expect(doc.history.every((h) => h.by === "Front Desk")).toBe(true);
    const done = await call<{ history: { action: string }[] }>(
      await detail.GET(get(), id("APT-9")),
    );
    expect(done.history.map((h) => h.action)).toEqual(["Completed"]);
    // A visit outside the user's clinics: the ERP's refusal text never reaches the browser.
    const missing = await seen(await detail.GET(get(), id("APT-404")));
    expect(missing.status).toBe(404);
    expect(asText.join("\n")).not.toContain("ERP raw text");
  });
});
