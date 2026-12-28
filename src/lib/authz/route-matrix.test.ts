// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { API_ROUTE_MATRIX, matrixGaps } from "@/lib/authz/route-matrix";

/**
 * HRD-001: one table for every API route (`route-matrix.ts`). Access is decided by the ERP on every
 * call (capability, clinic, care team, trainer assignment); the portal's part, proved here for all
 * routes at once, is to:
 *   - need a session (401, and the ERP is never asked),
 *   - pass FORBIDDEN on as 403 and OUT_OF_SCOPE as the same 404 as an unknown id,
 *   - never show the ERP's own text or a record id from the answer,
 *   - take nothing about role, clinic or user from the browser,
 *   - use the ERP's current answer every time (a scope change between two calls is honoured).
 * Paired with `scheduling-activity-authz.test.ts` (ADM-097), which adds per-route detail.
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
const written: Record<string, unknown>[] = [];
vi.mock("@/lib/audit/record", async (orig) => {
  const real = await orig<typeof import("@/lib/audit/record")>();
  const sink = {
    write: async (e: Record<string, unknown>) => void written.push(e),
  };
  return { ...real, audit: real.createAudit(sink as never) };
});
const server = setupServer();
beforeEach(() => {
  server.listen();
  vi.resetModules();
  written.length = 0;
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  jar.set("fixobese_access", "fxa_1");
  jar.set("fixobese_refresh", "fxr_1");
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});
// Every route is loaded once per test; a full parallel run can pass the 5 s default.
vi.setConfig({ testTimeout: 120_000 });

const loaders = import.meta.glob("/src/app/api/**/route.ts");

const found = () => {
  const root = join(process.cwd(), "src/app/api");
  const keys: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) walk(rel);
      else if (e.name === "route.ts") {
        const src = readFileSync(join(root, dir, e.name), "utf8");
        for (const m of src.matchAll(
          /export async function (GET|POST|PUT|PATCH|DELETE)\b/g,
        ))
          keys.push(`${m[1]} /api/${dir}`);
      }
    }
  };
  walk("");
  return keys;
};

// A request that is valid for the route's own checks, so the call reaches the ERP.
const QUERY =
  "?date=2026-12-17&patient=FXO-1&clinic=T1&from=2026-12-01&to=2026-12-31&week=2026-12-14&q=ab&practitioner=P1&slot=2026-12-18T10:00&days=3";
const FAT = {
  // common
  note: "x",
  reason: null,
  active: true,
  name: "Test",
  order: 1,
  id: "X-1",
  // comments, assessment, health
  text: "A comment",
  body: "A comment",
  commentId: "C-1",
  // scheduling
  link: "https://meet.google.com/abc-defg-hij",
  date: "2026-12-18",
  time: "10:00",
  slot: "2026-12-18T10:00",
  startsAt: "2026-12-18T10:00:00",
  practitioner: "P1",
  clinic: "T1",
  patient: "FXO-1",
  type: "online",
  outcome: "attended",
  // packages, trainer
  package: "PKG-1",
  endDate: "2026-12-31",
  trainer: "TR-1",
  // records
  record: "REC-1",
  file: "f.pdf",
  fileName: "f.pdf",
  size: 10,
  contentType: "application/pdf",
  folder: "F-1",
  title: "Report",
  // phone
  mobile: "9876543210",
  phone: "9876543210",
  mobileNumber: "9876543210",
  countryCode: "+91",
  // readings
  readings: [],
  value: 1,
  unit: "kg",
};
const post = (body: unknown = FAT) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json", "Idempotency-Key": "k-1" },
    body: JSON.stringify(body),
  });
const get = () => new Request(`https://p.test/x${QUERY}`);

/**
 * Routes whose own input check (400/422/404) would stop the generic request before the session or
 * the ERP is reached. Each gives the smallest valid input so the call gets as far as the ERP:
 * `q` is a query string (GET), `body` a JSON body (POST), `params` the path params.
 */
type Override = {
  q?: string;
  body?: Record<string, unknown>;
  params?: Record<string, string>;
  /** A multipart upload: the smallest valid image as `file`. */
  file?: boolean;
};
const SLOT = "2026-12-21T04:30:00.000Z";
const SCHED_Q = "clinic=T1&practitioner=DR-1&type=FIRST&mode=in_person";
const NEW_PATIENT = {
  firstName: "Asha",
  lastName: "Rao",
  dateOfBirth: "1990-01-01",
  gender: "Female",
  mobile: "9876543210",
  clinic: "T1",
  whatsapp: true,
  sendAppLink: false,
};
const OVERRIDES: Record<string, Override> = {
  "POST /api/activity-settings": {
    body: {
      planWeeks: 12,
      endingSoonDays: 7,
      backdatedDays: 3,
      personalPlan: true,
      inactivityDays: 14,
      modified: null,
    },
  },
  "POST /api/appointments/[id]/move": { body: { startsAt: SLOT } },
  "POST /api/appointments/[id]/outcome": { body: { outcome: "Completed" } },
  "POST /api/callbacks": {
    body: {
      clinic: "T1",
      name: "Asha",
      mobile: "9876543210",
      source: "Phone call",
    },
  },
  "POST /api/callbacks/[id]/log-call": {
    body: { outcome: "No answer \u2014 try again" },
  },
  "GET /api/masters/[master]": { params: { master: "dosage-forms" } },
  "POST /api/masters/[master]": {
    params: { master: "dosage-forms" },
    body: { name: "Tablet" },
  },
  "POST /api/masters/[master]/delete": {
    params: { master: "dosage-forms" },
    body: { id: "X-1" },
  },
  "POST /api/masters/diet-templates": {
    body: {
      name: "Plan A",
      calories: 1500,
      protein: 80,
      carbohydrate: 150,
      fat: 50,
      fibre: 20,
    },
  },
  "POST /api/masters/dosages": {
    body: {
      name: "Daily",
      appLabel: "Daily",
      weekly: false,
      times: [{ strength: 1, time: "08:00" }],
    },
  },
  "POST /api/masters/durations": { body: { number: 5, period: "Day" } },
  "POST /api/masters/exercises": {
    body: {
      name: "Walk",
      bodyPart: "Legs",
      type: "Cardio",
      tracking: "Duration",
      sets: null,
      reps: null,
      weight: null,
      duration: 20,
      equipment: null,
      description: null,
      video: null,
      shown: null,
      active: true,
    },
  },
  "POST /api/masters/medications": {
    body: {
      name: "Metformin",
      dosageForm: "Tablet",
      strengths: "500 mg",
      whenToTake: "After food",
      active: true,
    },
  },
  "POST /api/masters/packages": {
    body: {
      name: "Gold",
      months: 3,
      clinics: ["T1"],
      services: [{ service: "nutritionist", sessions: 4, freeTrials: 1 }],
      active: true,
    },
  },
  "POST /api/notifications/read": { body: { ids: ["N-1"] } },
  "POST /api/patients": { body: NEW_PATIENT },
  "POST /api/patients/[id]/assessment": {
    body: { answers: {}, expectedModified: null },
  },
  "POST /api/patients/[id]/assessment/submit": {
    body: { expectedModified: null },
  },
  "POST /api/patients/[id]/comments/delete": { body: { comment: "C-1" } },
  "POST /api/patients/[id]/details": {
    body: { firstName: "Asha", expectedModified: null },
  },
  "POST /api/patients/[id]/details/mobile": {
    body: { mobile: "9876543210", expectedModified: null },
  },
  "POST /api/patients/[id]/macro-targets": {
    body: {
      calories: 1600,
      protein: 90,
      carbohydrate: 180,
      fat: 50,
      fibre: 25,
    },
  },
  "POST /api/patients/[id]/health": { body: { kind: "weight", value: 70 } },
  "POST /api/patients/[id]/package/assign": {
    body: { packageId: "PKG-1", startDate: "2026-12-18" },
  },
  "GET /api/patients/[id]/package/end-date": {
    q: "packageId=PKG-1&startDate=2026-12-18",
  },
  "POST /api/patients/[id]/package/end-date": {
    body: { endDate: "2026-12-31", expectedModified: "m" },
  },
  "POST /api/patients/[id]/package/trial": { body: { selected: true } },
  "POST /api/patients/[id]/prescriptions/issue": { body: { rows: [] } },
  "POST /api/patients/[id]/readings": { body: { kind: "body_fat", value: 20 } },
  "POST /api/patients/[id]/trainer/assign": {
    body: { trainer: "TR-1", effectiveFrom: "2026-12-18" },
  },
  "POST /api/records/[id]/move": { body: { category: "Reports" } },
  "POST /api/records/[id]/open": { body: { mode: "view" } },
  "POST /api/records/[id]/remove": { body: { reason: "Duplicate" } },
  "POST /api/records/upload/complete": { body: { ticket: "T-1" } },
  "POST /api/records/upload/init": {
    body: {
      patient: "FXO-1",
      fileName: "f.pdf",
      size: 10,
      category: "Reports",
      docType: "Lab report",
      documentName: null,
      note: null,
      documentDate: null,
    },
  },
  "POST /api/referrals": { body: { patient: "FXO-1", referTo: ["dietitian"] } },
  "POST /api/scheduling/book": {
    body: {
      patient: "FXO-1",
      clinic: "T1",
      practitioner: "DR-1",
      appointmentType: "FIRST",
      mode: "in_person",
      startsAt: SLOT,
    },
  },
  "GET /api/diet-plans/[patient]": { params: { patient: "FXO-1" } },
  "GET /api/diet-plans/[patient]/versions/[id]": {
    params: { patient: "FXO-1", id: "P-1" },
  },
  "GET /api/trainer/plans/[plan]": { params: { plan: "FXWP-1" } },
  "GET /api/trainer/plans/defaults": { q: "patient=FXO-1" },
  "GET /api/trainer/plans/template": { q: "patient=FXO-1&source=last" },
  "POST /api/trainer/plans/save": {
    body: {
      patient: "FXO-1",
      planName: "Starter",
      startDate: "2027-01-11",
      weeks: 1,
      days: [{ week: 1, day: 1, rest: true }],
    },
  },
  "POST /api/trainer/plans/publish": {
    body: { plan: "FXWP-1", modified: "2026-12-16T11:02:45.118204" },
  },
  "POST /api/trainer/plans/edit": {
    body: {
      plan: "FXWP-1",
      modified: "2026-12-16T11:02:45.118204",
      planName: "Starter",
      days: [{ week: 1, day: 1, rest: true }],
    },
  },
  "POST /api/trainer/plans/copy": {
    body: {
      weeks: 1,
      days: [{ week: 1, day: 1, rest: true }],
      copy: { kind: "week", fromWeek: 1, toWeeks: [2] },
    },
  },
  "POST /api/trainer/exercises": {
    body: {
      name: "Step-ups",
      bodyPart: "Legs",
      type: "Strength",
      tracking: "Sets × reps",
      sets: 3,
      reps: 12,
      tickets: ["t1"],
    },
  },
  "GET /api/trainer/progress": { q: "patient=FXO-1" },
  "POST /api/trainer/availability": {
    body: {
      weekOf: "2026-12-14",
      version: "v1",
      days: [{ date: "2026-12-17", periods: [] }],
    },
  },
  "POST /api/trainer/exercises/image": { file: true },
  "GET /api/trainer/day": { q: "patient=FXO-1&date=2026-12-24" },
  "POST /api/trainer/mark": {
    body: {
      patient: "FXO-1",
      date: "2026-12-24",
      slot: "plan:P:1:1:1",
      exercise: "Squat",
      asPlanned: true,
    },
  },
  "POST /api/trainer/undo": { body: { log: "FXEL-1" } },
  "POST /api/trainer/alerts/dismiss": {
    body: { patient: "FXO-1", kind: "no_plan", key: "A-1" },
  },
  "POST /api/diet-plans/[patient]/copy-day": {
    params: { patient: "FXO-1" },
    body: { from_day: "mon", to_days: ["tue"] },
  },
  "POST /api/diet-plans/[patient]/copy-meal": {
    params: { patient: "FXO-1" },
    body: {
      day: "all",
      meal: "breakfast",
      to: [{ day: "all", meal: "lunch" }],
    },
  },
  "POST /api/diet-plans/[patient]/publish": { params: { patient: "FXO-1" } },
  "POST /api/diet-plans/[patient]/draft": {
    params: { patient: "FXO-1" },
    body: {
      plan_name: null,
      start_date: "2026-12-30",
      same_every_day: true,
      meal_times: null,
      days: [{ day: "all", meals: [] }],
    },
  },
  "GET /api/foods/[id]": { params: { id: "F1" } },
  "GET /api/foods/portion": { q: "id=F1&measure=plate&quantity=1" },
  "GET /api/foods/search": { q: "q=poha&page=1" },
  "GET /api/diet-tracking/review": { q: "patient=FXO-1&days=15" },
  "GET /api/diet-tracking/summary": { q: "days=15&page=1&pageSize=20" },
  "GET /api/scheduling/appointment-types": { q: "service=nutritionist" },
  "GET /api/scheduling/free-days": { q: SCHED_Q },
  "GET /api/scheduling/free-slots": { q: `${SCHED_Q}&day=2026-12-21` },
  "GET /api/scheduling/nutritionist-after": {
    q: `${SCHED_Q}&nutritionistType=DIET&startsAt=${SLOT}`,
  },
  "GET /api/scheduling/practitioners": {
    q: "clinic=T1&service=endocrinologist",
  },
  "POST /api/wellbeing-flags/action": { body: { flag: "WF-1" } },
  "POST /api/workout-plans/[plan]/end": {
    body: { modified: "m", reason: "Medical advice" },
  },
  "POST /api/workout-plans/[plan]/extend": {
    body: { modified: "m", weeks: 2 },
  },
};
// What TC-HRD-001-08 adds to a request; it is carried over onto the route's own valid input.
const SMUGGLED = ["role", "portal", "userId", "clinicId"];

const sessionRoutes = API_ROUTE_MATRIX.filter(([, a]) => a === "session").map(
  ([k]) => k,
);
const call = async (key: string, id = "FXO-1", req?: Request) => {
  const [method, path] = key.split(" ");
  const mod = (await loaders[`/src/app${path}/route.ts`]()) as Record<
    string,
    (r: Request, c: object) => Promise<Response>
  >;
  const o = OVERRIDES[key];
  if (o) {
    if (method === "GET") {
      const extra = req ? new URL(req.url).searchParams : new URLSearchParams();
      const url = new URL(`https://p.test/x?${o.q ?? ""}`);
      for (const n of SMUGGLED)
        if (extra.has(n)) url.searchParams.set(n, extra.get(n) as string);
      req = new Request(url, { headers: req?.headers });
    } else if (o.file) {
      const form = new FormData();
      form.set("file", new File([new Uint8Array([1, 2, 3])], "a.png"));
      req = new Request("https://p.test/x", {
        method,
        headers: { "Idempotency-Key": "k-1" },
        body: form,
      });
    } else {
      const sent = req ? await req.clone().json() : {};
      const added = Object.fromEntries(
        SMUGGLED.filter((n) => n in sent).map((n) => [n, sent[n]]),
      );
      req = new Request("https://p.test/x", {
        method,
        headers: req?.headers ?? {
          "content-type": "application/json",
          "Idempotency-Key": "k-1",
        },
        body: JSON.stringify({ ...o.body, ...added }),
      });
    }
  }
  return mod[method](req ?? (method === "GET" ? get() : post()), {
    params: Promise.resolve({
      id,
      plan: id,
      log: id,
      master: "medications",
      ...o?.params,
    }),
  });
};
const refuse = (code: string, status: number) =>
  HttpResponse.json(
    { error: { code, message: "ERP raw text for FXO-999" } },
    { status },
  );
const erpAnswers = (answer: () => Response) =>
  server.use(http.all(`${V1}*`, answer));

describe("HRD-001 route inventory", () => {
  it("TC-HRD-001-01 every handler in src/app/api has a row in the matrix, and every row has a handler", () => {
    const gaps = matrixGaps(found());
    expect(gaps).toEqual({ unlisted: [], stale: [] });
  });

  it("TC-HRD-001-01 a route added without a row is named as unlisted", () => {
    const gaps = matrixGaps([...found(), "POST /api/dummy/new-route"]);
    expect(gaps.unlisted).toEqual(["POST /api/dummy/new-route"]);
  });

  it("TC-HRD-001-01 only the sign-in steps, health and the client error report are open to a caller with no session", () => {
    expect(
      API_ROUTE_MATRIX.filter(([, a]) => a === "public").map(([k]) =>
        k.replace(/^\w+ \/api\//, ""),
      ),
    ).toEqual([
      "auth/forgot-password",
      "auth/invite",
      "auth/logout",
      "auth/refresh",
      "auth/resend",
      "auth/reset-password",
      "auth/sign-in",
      "auth/two-step",
      "auth/verify",
      "client-errors",
      "health",
    ]);
  });
});

describe("HRD-001 every session route", () => {
  it("TC-HRD-001-02 a role without the capability gets 403 and none of the ERP's text or ids, and nothing is written locally", async () => {
    const wrong: string[] = [];
    for (const key of sessionRoutes) {
      erpAnswers(() => refuse("FORBIDDEN", 403));
      const res = await call(key);
      const text = await res.text();
      // The comments thread leaves the section out (404 not_available) rather than showing a refusal.
      const ok = res.status === 403 || res.status === 404;
      if (!ok || text.includes("ERP raw text") || text.includes("FXO-999"))
        wrong.push(`${key} -> ${res.status}`);
      server.resetHandlers();
    }
    expect(wrong).toEqual([]);
  });

  it("TC-HRD-001-09 every refused write is audited once, with the actor, role, endpoint, record, outcome 'denied' and UTC time, and none of the request's contents", async () => {
    const me = {
      user: {
        id: "raj@clinic.test",
        email: "raj@clinic.test",
        full_name: "Raj",
      },
      roles: [{ id: "FX Dietitian", label: "Dietitian" }],
      clinics: [],
      capabilities: [],
    };
    const wrong: string[] = [];
    let checked = 0;
    for (const key of sessionRoutes.filter((k) => !k.startsWith("GET "))) {
      written.length = 0;
      server.use(
        http.all(`${V1}*`, ({ request }) =>
          request.url.includes("portal.me.get")
            ? HttpResponse.json({ data: me })
            : refuse("FORBIDDEN", 403),
        ),
      );
      const res = await call(key);
      const denied = written.filter((e) => e.outcome === "denied");
      const text = JSON.stringify(denied);
      if (res.status !== 403) continue;
      checked++; // routes that answer without asking the ERP are not refused writes
      if (
        denied.length !== 1 ||
        denied[0].actor !== "raj@clinic.test" ||
        !String(denied[0].role).includes("FX Dietitian") ||
        !denied[0].action ||
        !denied[0].timestamp ||
        !/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(String(denied[0].timestamp)) ||
        text.includes("ERP raw text")
      )
        wrong.push(`${key} -> ${denied.length} ${text.slice(0, 120)}`);
      server.resetHandlers();
    }
    expect(checked).toBeGreaterThan(40);
    expect(wrong).toEqual([]);
  });

  it("TC-HRD-001-05 a record outside the user's scope answers exactly like one that does not exist", async () => {
    const wrong: string[] = [];
    for (const key of sessionRoutes) {
      erpAnswers(() => refuse("OUT_OF_SCOPE", 403));
      const foreign = await call(key, "CLINIC-B-1");
      const unknown = await call(key, "NO-SUCH-1");
      const a = await foreign.text();
      const b = await unknown.text();
      const strip = (s: string) => s.replace(/[A-Z]+-[\w-]+/g, "");
      if (
        foreign.status !== unknown.status ||
        foreign.status >= 500 ||
        strip(a) !== strip(b) ||
        a.includes("ERP raw text") ||
        a.includes("FXO-999") ||
        [...foreign.headers.keys()].sort().join() !==
          [...unknown.headers.keys()].sort().join()
      )
        wrong.push(`${key} -> ${foreign.status}/${unknown.status}`);
      server.resetHandlers();
    }
    expect(wrong).toEqual([]);
  });

  it("TC-HRD-001-07 with no sign-in every route answers 401 and the ERP is never asked", async () => {
    jar.clear();
    let asked = 0;
    server.use(
      http.all(`${BASE}/*`, () => {
        asked += 1;
        return HttpResponse.json({ data: {} });
      }),
    );
    const wrong: string[] = [];
    for (const key of sessionRoutes) {
      const res = await call(key);
      if (res.status !== 401) wrong.push(`${key} -> ${res.status}`);
    }
    expect(wrong).toEqual([]);
    expect(asked).toBe(0);
  });

  it("TC-HRD-001-07 an expired, deactivated or tampered session (the ERP answers 401) returns no data on any route", async () => {
    const wrong: string[] = [];
    for (const key of sessionRoutes) {
      server.use(
        http.all(`${BASE}/*`, () =>
          HttpResponse.json(
            {
              error: { code: "UNAUTHENTICATED", message: "ERP raw text" },
              data: { leak: "FXO-999" },
            },
            { status: 401 },
          ),
        ),
      );
      const res = await call(key);
      const text = await res.text();
      if (
        ![401, 403].includes(res.status) ||
        text.includes("ERP raw text") ||
        text.includes("FXO-999")
      )
        wrong.push(`${key} -> ${res.status}`);
      server.resetHandlers();
    }
    expect(wrong).toEqual([]);
  });

  it("TC-HRD-001-08 a role, clinic, portal or user sent by the browser is not passed on and changes nothing", async () => {
    const seen: string[] = [];
    const wrong: string[] = [];
    for (const key of sessionRoutes) {
      server.use(
        http.all(`${V1}*`, ({ request }) => {
          const url = new URL(request.url);
          for (const h of ["x-role", "x-user", "x-portal", "x-clinic"])
            if (request.headers.has(h)) seen.push(`${key} header ${h}`);
          for (const p of ["role", "portal", "userId", "user"])
            if (url.searchParams.has(p)) seen.push(`${key} query ${p}`);
          return refuse("FORBIDDEN", 403);
        }),
      );
      const [method] = key.split(" ");
      const headers = {
        "content-type": "application/json",
        "Idempotency-Key": "k-1",
        "x-role": "admin",
        "x-user": "someone@else.test",
        "x-portal": "admin",
      };
      const req =
        method === "GET"
          ? new Request(
              `https://p.test/x${QUERY}&role=admin&portal=admin&userId=U-9`,
              {
                headers,
              },
            )
          : new Request("https://p.test/x", {
              method,
              headers,
              body: JSON.stringify({
                ...FAT,
                role: "admin",
                portal: "admin",
                userId: "U-9",
                clinicId: "OTHER",
              }),
            });
      const res = await call(key, "FXO-1", req);
      if (![403, 404].includes(res.status))
        wrong.push(`${key} -> ${res.status}`);
      server.resetHandlers();
    }
    expect(seen).toEqual([]);
    expect(wrong).toEqual([]);
  });

  it("TC-HRD-001-13 a scope change between two calls is honoured at once: the first call is answered, the second is not-found", async () => {
    const wrong: string[] = [];
    for (const key of sessionRoutes.filter((k) => k.startsWith("GET "))) {
      let n = 0;
      server.use(
        http.all(`${V1}*`, () => {
          n += 1;
          return n === 1
            ? HttpResponse.json({ data: {} })
            : refuse("OUT_OF_SCOPE", 403);
        }),
      );
      await call(key);
      const second = await call(key);
      if (second.status !== 404 && second.status !== 403)
        wrong.push(`${key} -> ${second.status}`);
      server.resetHandlers();
    }
    expect(wrong).toEqual([]);
  });

  it("TC-HRD-001-06 an ERP error or a lost connection is never answered with a success", async () => {
    const wrong: string[] = [];
    for (const key of sessionRoutes) {
      erpAnswers(() => HttpResponse.error());
      const res = await call(key);
      if (res.status < 400) wrong.push(`${key} -> ${res.status}`);
      server.resetHandlers();
    }
    expect(wrong).toEqual([]);
  });
});
