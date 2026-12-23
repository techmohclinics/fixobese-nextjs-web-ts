// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/**
 * ADM-097: one table for every scheduling and activity route (ADM-050 to ADM-096).
 * Capability and clinic scope are decided by the ERP on every call; the portal's job, proved
 * here, is to pass a refusal on faithfully and never leak the ERP's own text or ids:
 *   FORBIDDEN       -> 403
 *   OUT_OF_SCOPE    -> 404, the same body as an unknown id
 *   no session      -> 401
 *   ERP error / lost connection -> never a 2xx.
 */
const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));
const server = setupServer();
beforeEach(() => {
  server.listen();
  vi.resetModules();
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  jar.set("fixobese_access", "fxa_1");
  jar.set("fixobese_refresh", "fxr_1");
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

// The matrix loads every route once; under a full parallel run that can pass the 5 s default.
vi.setConfig({ testTimeout: 30_000 });

const routes = import.meta.glob("/src/app/api/**/route.ts");
const refuse = (code: string, status: number) =>
  HttpResponse.json(
    { error: { code, message: "ERP raw text for FXO-999" } },
    { status },
  );
const json = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json", "Idempotency-Key": "k-1" },
    body: JSON.stringify(body),
  });
const get = (q = "") => new Request(`https://p.test/x${q}`);

type Row = {
  /** Route folder under src/app/api, as the folder is written. */
  route: string;
  method: "GET" | "POST";
  /** The ERP endpoint the route calls first. */
  erp: string;
  /** False for global masters and settings, which have no clinic or patient to be outside of. */
  scoped: boolean;
  req: () => Request;
};
const DAY = "?date=2026-12-17";
const ROWS: Row[] = [
  {
    route: "appointments",
    method: "GET",
    erp: "portal.scheduling.appointments",
    scoped: true,
    req: () => get(),
  },
  {
    route: "appointments/day-view",
    method: "GET",
    erp: "portal.scheduling.day_view",
    scoped: true,
    req: () => get("?clinic=T1"),
  },
  {
    route: "appointments/online-links",
    method: "GET",
    erp: "portal.scheduling.links_needed",
    scoped: true,
    req: () => get(),
  },
  {
    route: "appointments/package-tiles",
    method: "GET",
    erp: "portal.scheduling.package_tiles",
    scoped: true,
    req: () => get("?patient=FXO-1"),
  },
  {
    route: "appointments/[id]",
    method: "GET",
    erp: "portal.scheduling.appointment",
    scoped: true,
    req: () => get(),
  },
  {
    route: "appointments/[id]/cancel",
    method: "POST",
    erp: "portal.scheduling.cancel",
    scoped: true,
    req: () => json({ reason: null }),
  },
  {
    route: "appointments/[id]/meeting-link",
    method: "POST",
    erp: "portal.scheduling.set_meeting_link",
    scoped: true,
    req: () => json({ link: "https://meet.google.com/abc-defg-hij" }),
  },
  {
    route: "appointments/[id]/move",
    method: "POST",
    erp: "portal.scheduling.move",
    scoped: true,
    req: () => json({ startsAt: "2026-12-21T04:30:00.000Z" }),
  },
  {
    route: "appointments/[id]/outcome",
    method: "POST",
    erp: "portal.scheduling.record_outcome",
    scoped: true,
    req: () => json({ outcome: "Completed" }),
  },
  {
    route: "callbacks",
    method: "GET",
    erp: "portal.scheduling.callbacks_list",
    scoped: true,
    req: () => get(),
  },
  {
    route: "callbacks",
    method: "POST",
    erp: "portal.scheduling.add_callback",
    scoped: true,
    req: () =>
      json({
        clinic: "T1",
        name: "Asha",
        mobile: "9876543210",
        source: "Phone call",
      }),
  },
  {
    route: "callbacks/[id]",
    method: "GET",
    erp: "portal.scheduling.callback_details",
    scoped: true,
    req: () => get(),
  },
  {
    route: "callbacks/[id]/log-call",
    method: "POST",
    erp: "portal.scheduling.log_call",
    scoped: true,
    req: () => json({ outcome: "No answer — try again" }),
  },
  {
    route: "callbacks/after-counselling",
    method: "GET",
    erp: "portal.scheduling.after_counselling",
    scoped: true,
    req: () => get(),
  },
  {
    route: "scheduling/book",
    method: "POST",
    erp: "portal.scheduling.book",
    scoped: true,
    req: () =>
      json({
        patient: "FXO-1",
        clinic: "T1",
        practitioner: "DR-1",
        appointmentType: "FIRST",
        mode: "in_person",
        startsAt: "2026-12-21T04:30:00.000Z",
      }),
  },
  {
    route: "scheduling/free-days",
    method: "GET",
    erp: "portal.scheduling.free_days",
    scoped: true,
    req: () => get("?clinic=T1&practitioner=DR-1&type=FIRST&mode=in_person"),
  },
  {
    route: "scheduling/free-slots",
    method: "GET",
    erp: "portal.scheduling.free_slots",
    scoped: true,
    req: () =>
      get(
        "?clinic=T1&practitioner=DR-1&type=FIRST&mode=in_person&day=2026-12-21",
      ),
  },
  {
    route: "scheduling/nutritionist-after",
    method: "GET",
    erp: "portal.scheduling.nutritionist_after",
    scoped: true,
    req: () =>
      get(
        "?clinic=T1&practitioner=DR-1&type=FIRST&nutritionistType=DIET&mode=online&startsAt=2026-12-21T04:30:00.000Z",
      ),
  },
  {
    route: "scheduling/appointment-types",
    method: "GET",
    erp: "portal.scheduling.appointment_types",
    scoped: false,
    req: () => get("?service=nutritionist"),
  },
  {
    route: "scheduling/practitioners",
    method: "GET",
    erp: "portal.scheduling.practitioners",
    scoped: true,
    req: () => get("?clinic=T1&service=endocrinologist"),
  },
  {
    route: "session-requests",
    method: "GET",
    erp: "portal.session_requests.session_requests",
    scoped: true,
    req: () => get(),
  },
  {
    route: "session-requests/[id]/booked",
    method: "POST",
    erp: "portal.session_requests.mark_session_request_booked",
    scoped: true,
    req: () => json({}),
  },
  {
    route: "session-requests/[id]/close",
    method: "POST",
    erp: "portal.session_requests.close_session_request",
    scoped: true,
    req: () => json({ note: "done" }),
  },
  {
    route: "session-requests/[id]/contacted",
    method: "POST",
    erp: "portal.session_requests.mark_session_request_contacted",
    scoped: true,
    req: () => json({}),
  },
  {
    route: "patients/[id]/trainer",
    method: "GET",
    erp: "portal.activity.trainer",
    scoped: true,
    req: () => get(),
  },
  {
    route: "patients/[id]/trainer/assign",
    method: "POST",
    erp: "portal.activity.assign_trainer",
    scoped: true,
    req: () => json({ trainer: "TR-1", effectiveFrom: "2026-12-18" }),
  },
  {
    route: "patients/[id]/trainer/options",
    method: "GET",
    erp: "portal.activity.trainer_options",
    scoped: true,
    req: () => get(),
  },
  {
    route: "patients/[id]/workout-plans",
    method: "GET",
    erp: "portal.workout_plans.workout_plans",
    scoped: true,
    req: () => get(),
  },
  {
    route: "patients/[id]/past-plans",
    method: "GET",
    erp: "portal.activity.past_plans",
    scoped: true,
    req: () => get(),
  },
  {
    route: "patients/[id]/activity-summary",
    method: "GET",
    erp: "portal.activity.patient_summary",
    scoped: true,
    req: () => get(),
  },
  {
    route: "patients/[id]/activity-day",
    method: "GET",
    erp: "portal.activity.activity_day",
    scoped: true,
    req: () => get(DAY),
  },
  {
    route: "patients/[id]/week-grid",
    method: "GET",
    erp: "portal.activity.week_grid",
    scoped: true,
    req: () => get(DAY),
  },
  {
    route: "exercise-logs/[log]",
    method: "GET",
    erp: "portal.exercise_logs.exercise_log",
    scoped: true,
    req: () => get(),
  },
  {
    route: "workout-plans/[plan]",
    method: "GET",
    erp: "portal.workout_plans.workout_plan",
    scoped: true,
    req: () => get(),
  },
  {
    route: "workout-plans/[plan]/end",
    method: "POST",
    erp: "portal.workout_plans.end_workout_plan",
    scoped: true,
    req: () => json({ modified: "m", reason: "Medical advice" }),
  },
  {
    route: "workout-plans/[plan]/extend",
    method: "POST",
    erp: "portal.workout_plans.extend_workout_plan",
    scoped: true,
    req: () => json({ modified: "m", weeks: 2 }),
  },
  {
    route: "activity-settings",
    method: "GET",
    erp: "portal.activity_masters.activity_settings",
    scoped: false,
    req: () => get(),
  },
  {
    route: "activity-settings",
    method: "POST",
    erp: "portal.activity_masters.save_activity_settings",
    scoped: false,
    req: () =>
      json({
        planWeeks: 4,
        endingSoonDays: 3,
        backdatedDays: 2,
        personalPlan: true,
        inactivityDays: 5,
        modified: "m",
      }),
  },
  {
    route: "masters/exercises",
    method: "GET",
    erp: "portal.activity_masters.exercises",
    scoped: false,
    req: () => get(),
  },
  {
    route: "masters/exercises",
    method: "POST",
    erp: "portal.activity_masters.save_exercise",
    scoped: false,
    req: () =>
      json({
        name: "Wall Sit",
        bodyPart: "Legs",
        type: "Strength",
        tracking: "Duration",
        sets: null,
        reps: null,
        weight: null,
        duration: 2,
        equipment: "",
        description: null,
        video: null,
        shown: null,
        active: true,
      }),
  },
  {
    route: "masters/workout-focuses",
    method: "GET",
    erp: "portal.activity_masters.workout_focuses",
    scoped: false,
    req: () => get(),
  },
  {
    route: "masters/workout-focuses",
    method: "POST",
    erp: "portal.activity_masters.save_workout_focus",
    scoped: false,
    req: () => json({ name: "Legs", order: 1, active: true }),
  },
];

const label = (r: Row) => `${r.method} /api/${r.route}`;
const run = async (r: Row, id: string) => {
  const mod = (await routes[`/src/app/api/${r.route}/route.ts`]()) as Record<
    string,
    (req: Request, ctx: object) => Promise<Response>
  >;
  return mod[r.method](r.req(), {
    params: Promise.resolve({ id, plan: id, log: id }),
  });
};
const erpAnswers = (r: Row, answer: () => Response) =>
  server.use(http.all(`${V1}${r.erp}`, answer));

describe("ADM-097 scheduling and activity authorization matrix", () => {
  it("TC-ADM-097-01 every route of the scheduling and activity areas has a row in the matrix", () => {
    const root = join(process.cwd(), "src/app/api");
    const areas = [
      "appointments",
      "callbacks",
      "scheduling",
      "session-requests",
      "workout-plans",
      "exercise-logs",
      "activity-settings",
      "masters/exercises",
      "masters/workout-focuses",
      "patients/[id]/trainer",
      "patients/[id]/workout-plans",
      "patients/[id]/past-plans",
      "patients/[id]/activity-summary",
      "patients/[id]/activity-day",
      "patients/[id]/week-grid",
    ];
    const found: string[] = [];
    const walk = (dir: string, rel: string) => {
      for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
        if (e.isDirectory()) walk(`${dir}/${e.name}`, `${rel}/${e.name}`);
        else if (e.name === "route.ts") {
          const src = readFileSync(join(root, dir, e.name), "utf8");
          for (const m of src.matchAll(
            /export async function (GET|POST|PUT|PATCH|DELETE)\b/g,
          ))
            found.push(`${m[1]} /api/${dir}`);
        }
      }
    };
    for (const a of areas) walk(a, a);
    const covered = new Set(ROWS.map(label));
    expect(found.filter((f) => !covered.has(f))).toEqual([]);
    expect(new Set(found).size).toBe(found.length);
  });

  it("TC-ADM-097-03 a role without the capability gets 403 on every route, with none of the ERP's text or ids", async () => {
    for (const r of ROWS) {
      erpAnswers(r, () => refuse("FORBIDDEN", 403));
      const res = await run(r, "FXO-1");
      const text = await res.text();
      expect(res.status, label(r)).toBe(403);
      expect(text, label(r)).not.toContain("ERP raw text");
      expect(text, label(r)).not.toContain("FXO-999");
      server.resetHandlers();
    }
  });

  it("TC-ADM-097-02 a record outside the user's clinics gets the same 404 as an unknown id on every scoped route", async () => {
    const wrong: string[] = [];
    for (const r of ROWS.filter((x) => x.scoped)) {
      erpAnswers(r, () => refuse("OUT_OF_SCOPE", 403));
      const foreign = await run(r, "CLINIC-B-1");
      const unknown = await run(r, "NO-SUCH-1");
      const a = await foreign.text();
      const b = await unknown.text();
      const same =
        a.replace(/[A-Z]+-[\w-]+/g, "") === b.replace(/[A-Z]+-[\w-]+/g, "");
      if (
        foreign.status !== 404 ||
        unknown.status !== 404 ||
        !same ||
        a.includes("ERP raw text")
      )
        wrong.push(`${label(r)} -> ${foreign.status}/${unknown.status}`);
      server.resetHandlers();
    }
    expect(wrong).toEqual([]);
  });

  it("TC-ADM-097-04 an out-of-scope answer carries no data, only the not-found code", async () => {
    const wrong: string[] = [];
    for (const r of ROWS.filter((x) => x.scoped)) {
      erpAnswers(r, () => refuse("OUT_OF_SCOPE", 403));
      const body = await (await run(r, "CLINIC-B-1")).json();
      if (body.data !== undefined || body.error?.code !== "not_found")
        wrong.push(`${label(r)} -> ${body.error?.code}`);
      server.resetHandlers();
    }
    expect(wrong).toEqual([]);
  });

  it("TC-ADM-097-05 every route needs a session: with no sign-in the ERP is never asked", async () => {
    jar.clear();
    let asked = 0;
    server.use(
      http.all(`${BASE}/*`, () => {
        asked += 1;
        return HttpResponse.json({ data: {} });
      }),
    );
    for (const r of ROWS) {
      const res = await run(r, "FXO-1");
      expect(res.status, label(r)).toBe(401);
    }
    expect(asked).toBe(0);
  });

  it("TC-ADM-097-06 an ERP error or a lost connection is never answered with a success", async () => {
    for (const r of ROWS) {
      erpAnswers(r, () => refuse("INTERNAL_ERROR", 500));
      const failed = await run(r, "FXO-1");
      expect(failed.status, `${label(r)} 500`).toBeGreaterThanOrEqual(400);
      expect(await failed.text(), label(r)).not.toContain("ERP raw text");
      server.resetHandlers();
      erpAnswers(r, () => HttpResponse.error());
      const lost = await run(r, "FXO-1");
      expect(lost.status, `${label(r)} offline`).toBeGreaterThanOrEqual(400);
      server.resetHandlers();
    }
  });
});
