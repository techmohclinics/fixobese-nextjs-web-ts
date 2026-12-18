// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/**
 * ADM-099: settings, exercise master, trainer assignment, the Activity tab's figures, ending a
 * plan and the session-request queue, walked through the real portal routes against a small
 * stateful stand-in for the ERP (writes never reach the real ERP). Skipped, with the reason:
 *   - "Admin edits the plan on the trainer's behalf" (AC-5): ADM-085 waits for the Personal
 *     Trainer portal's plan builder;
 *   - "the trainer sees the patient in My patients" (AC-3 second half): Trainer portal, not built;
 *   - the audit entry per write (AC-7): written by the ERP; checked in the ERP's own tests (UAT).
 */
const BASE = "https://erp.fixobese.test";
const M = `${BASE}/api/method/fixobese.api.v1.portal.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));
const server = setupServer();

const ok = (data: unknown) => HttpResponse.json({ data });
const bad = (code: string, status: number, fields?: object) =>
  HttpResponse.json(
    { error: { code, message: "ERP raw text", ...(fields ? { fields } : {}) } },
    { status },
  );
const q = (r: Request) => new URL(r.url).searchParams;

let settings: Record<string, unknown>;
let exercises: Record<string, unknown>[];
let trainer: { current: unknown; upcoming: unknown };
let plan: {
  status: string;
  ended_on: string | null;
  end_reason: string | null;
};
let requests: Record<string, unknown>[];
const BODY_PARTS = { Legs: true, Neck: false }; // Neck is inactive
const MARKED = { done: 3, total: 4 };
const percent = () => Math.round((MARKED.done / MARKED.total) * 100);

const fakeErp = () =>
  server.use(
    http.get(`${M}activity_masters.activity_settings`, () => ok(settings)),
    http.post(
      `${M}activity_masters.save_activity_settings`,
      async ({ request }) => {
        const b = (await request.json()) as Record<string, unknown>;
        settings = { ...settings, ...b, modified: "m2" };
        delete settings.modified_by;
        return ok(settings);
      },
    ),
    http.get(`${M}activity_masters.exercises`, () => ok({ exercises })),
    http.get(`${M}activity_masters.exercise_options`, () =>
      ok({
        body_parts: Object.keys(BODY_PARTS).filter(
          (k) => BODY_PARTS[k as keyof typeof BODY_PARTS],
        ),
      }),
    ),
    http.post(`${M}activity_masters.save_exercise`, async ({ request }) => {
      const b = (await request.json()) as {
        exercise: string;
        body_part: string;
      };
      if (!BODY_PARTS[b.body_part as keyof typeof BODY_PARTS])
        return bad("VALIDATION_ERROR", 422, {
          body_part: "Choose an active body part.",
        });
      const e = {
        id: b.exercise,
        modified: "m1",
        updated: "u",
        exercise: b.exercise,
        body_part: b.body_part,
        type: "Strength",
        tracking: "Duration",
        default_sets: null,
        default_reps: null,
        default_weight: null,
        default_duration: 2,
        equipment: null,
        description: null,
        video_url: null,
        shown_to_patients: true,
        active: true,
        added_by: "Front Desk",
      };
      exercises.push(e);
      return ok(e);
    }),
    http.get(`${M}activity.trainer`, () => ok(trainer)),
    http.post(`${M}activity.assign_trainer`, async ({ request }) => {
      const b = (await request.json()) as {
        trainer: string;
        effective_from: string;
      };
      trainer = {
        current: {
          trainer: b.trainer,
          name: "Meena Joshi",
          clinic: "Fixobese Surat",
          effective_from: b.effective_from,
          ended_on: null,
        },
        upcoming: null,
      };
      return ok(trainer);
    }),
    http.get(`${M}activity.patient_summary`, () =>
      ok({
        today: "2026-12-18",
        status: plan.status,
        days_left: plan.status === "Finished" ? null : 12,
        last_7_days: {
          done: MARKED.done,
          planned: MARKED.total,
          percent: percent(),
          days: 7,
        },
        last_activity: "2026-12-17",
        plan: {
          plan: "P1",
          plan_name: "Starter",
          start_date: "2026-12-01",
          end_date: "2026-12-30",
          week: 3,
          weeks: 4,
          completion: { percent: percent() },
        },
      }),
    ),
    http.get(`${M}activity.activity_day`, () =>
      ok({
        date: "2026-12-17",
        summary: { done: MARKED.done, total: MARKED.total, percent: percent() },
        day: {
          plan_name: "Starter",
          rest_day: false,
          focus: "Legs",
          trainer_exercises: [],
          personal_exercises: [],
        },
      }),
    ),
    http.get(`${M}workout_plans.workout_plans`, () =>
      ok({
        plans: [
          {
            id: "P1",
            plan_name: "Starter",
            status: "Published",
            start_date: "2026-12-01",
            end_date: "2026-12-30",
            weeks: 4,
            trainer_name: "Meena Joshi",
            published_on: "2026-11-30T06:00:00.000Z",
            ended_on: plan.ended_on,
            end_reason: plan.end_reason,
          },
        ],
      }),
    ),
    http.post(`${M}workout_plans.end_workout_plan`, async ({ request }) => {
      const b = (await request.json()) as { reason: string };
      plan = {
        status: "Finished",
        ended_on: "2026-12-18",
        end_reason: b.reason,
      };
      requests = requests.map((r) => ({ ...r, plan_status: "Finished" }));
      return ok({ id: "P1" });
    }),
    http.get(`${M}session_requests.session_requests`, () =>
      ok({
        requests,
        count: requests.length,
        new: requests.filter((r) => r.status === "New").length,
      }),
    ),
    http.post(
      `${M}session_requests.mark_session_request_contacted`,
      async ({ request }) => {
        const b = (await request.json()) as { request_id: string };
        const r = requests.find((x) => x.id === b.request_id)!;
        r.status = "Contacted";
        return ok(r);
      },
    ),
    http.post(
      `${M}session_requests.close_session_request`,
      async ({ request }) => {
        const b = (await request.json()) as {
          request_id: string;
          note: string;
        };
        const r = requests.find((x) => x.id === b.request_id)!;
        r.status = "Closed";
        r.close_note = b.note;
        return ok(r);
      },
    ),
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
const id = (v: string) => ({ params: Promise.resolve({ id: v, plan: v }) });
const data = async <T>(res: Response) => (await res.json()).data as T;

describe("ADM-099 trainer assignment, plan follow-up and activity masters", () => {
  it("TC-ADM-099-01 saved Activity settings are sent as entered and read back", async () => {
    settings = {
      default_plan_weeks: 4,
      ending_soon_days: 3,
      backdated_days: 2,
      personal_plan: true,
      inactivity_days: 5,
      undo_window: "5 minutes",
      modified: "m1",
    };
    exercises = [];
    trainer = { current: null, upcoming: null };
    plan = { status: "Active", ended_on: null, end_reason: null };
    requests = [
      {
        id: "SR-1",
        patient: "FXO-1",
        patient_name: "Asha Patel",
        clinic: "T1",
        clinic_name: "Fixobese Surat",
        trainer: "Meena Joshi",
        plan_status: "Active",
        status: "New",
        requested_at: "2026-12-18T05:00:00.000Z",
        close_note: null,
      },
    ];
    const route = await import("@/app/api/activity-settings/route");
    const saved = await route.POST(
      json({
        planWeeks: 4,
        endingSoonDays: 7,
        backdatedDays: 3,
        personalPlan: true,
        inactivityDays: 5,
        modified: "m1",
      }),
    );
    expect(saved.status).toBe(200);
    const read = await data<{ endingSoonDays: number; backdatedDays: number }>(
      await route.GET(),
    );
    expect(read).toMatchObject({ endingSoonDays: 7, backdatedDays: 3 });
  });

  it("TC-ADM-099-02 an exercise with an inactive body part is refused on the body part field; with an active one it is saved and listed", async () => {
    const route = await import("@/app/api/masters/exercises/route");
    const input = {
      name: "Wall Sit",
      bodyPart: "Neck",
      type: "Strength",
      tracking: "Duration",
      sets: null,
      reps: null,
      weight: null,
      duration: 2,
      equipment: "",
      description: null,
      video: null,
      shown: true,
      active: true,
    };
    const refused = await route.POST(json(input));
    expect(refused.status).toBe(422);
    const body = await refused.json();
    expect(body.error.fieldErrors).toEqual({
      bodyPart: ["Choose an active body part."],
    });
    expect(JSON.stringify(body)).not.toContain("ERP raw text");
    expect(
      (await route.POST(json({ ...input, bodyPart: "Legs" }))).status,
    ).toBe(200);
    const list = await data<{ rows: { name: string; bodyPart: string }[] }>(
      await route.GET(),
    );
    expect(list.rows).toEqual([
      expect.objectContaining({ name: "Wall Sit", bodyPart: "Legs" }),
    ]);
  });

  it("TC-ADM-099-03 assigning a trainer from today shows them as the current trainer", async () => {
    const assign = await import("@/app/api/patients/[id]/trainer/assign/route");
    const done = await data<{
      current: { name: string; effectiveFrom: string };
    }>(
      await assign.POST(
        json({ trainer: "S2", effectiveFrom: "2026-12-18" }),
        id("FXO-1"),
      ),
    );
    expect(done.current).toMatchObject({
      name: "Meena Joshi",
      effectiveFrom: "2026-12-18",
    });
    const read = await import("@/app/api/patients/[id]/trainer/route");
    const now = await data<{ current: { name: string } }>(
      await read.GET(get(), id("FXO-1")),
    );
    expect(now.current.name).toBe("Meena Joshi");
  });

  it("TC-ADM-099-04 the summary, the day view and the plan show the same percentage for the same markings", async () => {
    const summary =
      await import("@/app/api/patients/[id]/activity-summary/route");
    const day = await import("@/app/api/patients/[id]/activity-day/route");
    const s = await data<{ last7: { percent: number }; status: string }>(
      await summary.GET(get(), id("FXO-1")),
    );
    const d = await data<{
      summary: { percent: number; done: number; total: number };
    }>(await day.GET(get("?date=2026-12-17"), id("FXO-1")));
    expect(s.last7.percent).toBe(75);
    expect(d.summary).toEqual({ done: 3, total: 4, percent: 75 });
    expect(s.last7.percent).toBe(d.summary.percent);
    expect(s.status).toBe("Active");
  });

  it("TC-ADM-099-05 ending the plan with a reason makes it Finished everywhere the portal shows it", async () => {
    const end = await import("@/app/api/workout-plans/[plan]/end/route");
    const res = await end.POST(
      json({ modified: "m", reason: "Medical advice" }),
      id("P1"),
    );
    expect(res.status).toBe(200);
    const plans = await import("@/app/api/patients/[id]/workout-plans/route");
    const list = await data<{
      plans: { endedOn: string | null }[];
    }>(await plans.GET(get(), id("FXO-1")));
    expect(list.plans[0]).toMatchObject({ endedOn: "2026-12-18" });
    const summary =
      await import("@/app/api/patients/[id]/activity-summary/route");
    expect(
      (await data<{ status: string }>(await summary.GET(get(), id("FXO-1"))))
        .status,
    ).toBe("Finished");
  });

  it("TC-ADM-099-06 the patient's session request goes New, Contacted, Closed with a note, and shows the plan as Finished", async () => {
    const list = await import("@/app/api/session-requests/route");
    const first = await data<{
      newCount: number;
      rows: { status: string; planStatus: string }[];
    }>(await list.GET(get()));
    expect(first.newCount).toBe(1);
    expect(first.rows[0]).toMatchObject({
      status: "New",
      planStatus: "Finished",
    });
    const contacted =
      await import("@/app/api/session-requests/[id]/contacted/route");
    expect((await contacted.POST(json({}), id("SR-1"))).status).toBe(200);
    const close = await import("@/app/api/session-requests/[id]/close/route");
    const closed = await close.POST(
      json({ note: "Plan ended; patient will rebook." }),
      id("SR-1"),
    );
    expect(closed.status).toBe(200);
    const after = await data<{
      newCount: number;
      rows: { status: string; closeNote: string }[];
    }>(await list.GET(get()));
    expect(after.newCount).toBe(0);
    expect(after.rows[0]).toMatchObject({
      status: "Closed",
      closeNote: "Plan ended; patient will rebook.",
    });
  });
});
