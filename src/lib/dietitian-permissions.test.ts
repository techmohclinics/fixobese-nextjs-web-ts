// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { getNavigation, routeAccessFor } from "@/nav";

/**
 * DIE-029: the Dietitian permission matrix as tests. The capabilities are the ones the ERP
 * guide's appendix gives the role by default. The ERP decides what a capability allows and
 * which patients it reaches; this suite proves what the portal adds: other roles' screens and
 * menu items do not exist for this role, the ERP's refusals reach the browser as a generic 403
 * or 404 (never a success, never the ERP's wording), "not yours" looks like "does not exist",
 * and nothing offers an undo of an attended visit. The matrix itself is in
 * `docs/tasks/04-dietitian/d6-masters-and-notifications/dietitian_permission_matrix.md`.
 */
const DIET = [
  "prescription.view",
  "lab_value.view",
  "care_team.view",
  "food_log.view",
  "macro_target.edit",
  "diet_plan.edit",
  "diet_plan.publish",
  "masters.diet_templates",
  "patient.view",
  "wellbeing.view",
  "document.view",
  "assessment.view",
  "assessment.view_result",
  "comment.view",
  "comment.add",
  "consultation.mark_attended",
  "appointment.view",
];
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
const erp = (method: string, code: string, status: number, message = "x") =>
  server.use(
    http.all(`${V1}${method}`, () =>
      HttpResponse.json({ error: { code, message } }, { status }),
    ),
  );
const json = (body: unknown, key = "k-1") =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(body),
  });
const ctx = {
  params: Promise.resolve({
    id: "FXO-1",
    patient: "FXO-1",
    plan: "WP-1",
    master: "dosage-forms",
  }),
};
const modules = import.meta.glob("/src/app/api/**/route.ts");
type Handler = (r: Request, c: typeof ctx) => Promise<Response>;
const load = async (path: string) =>
  (await modules[path]()) as Record<string, Handler>;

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
const SLOT = "2099-01-05T05:30:00.000Z";

describe("DIE-029 Dietitian permission matrix", () => {
  it("TC-DIE-029-04 the Dietitian's own screens open", () => {
    for (const path of [
      "/home",
      "/patients",
      "/patients/FXO-1",
      "/consultations",
      "/macro-targets",
      "/diet-plans",
      "/diet-plans/FXO-1",
      "/diet-templates",
    ])
      expect(routeAccessFor(path, ["dietitian"], DIET).allowed, path).toBe(
        true,
      );
  });

  it("TC-DIE-029-04 the screens of other roles do not open and the menu does not list them", () => {
    for (const path of [
      "/referrals",
      "/prescribe",
      "/wellbeing-flags",
      "/medications",
      "/lab-tests",
      "/appointments",
      "/online-visit-links",
      "/counselling-sessions",
      "/packages",
      "/staff-clinics",
      "/exercise-masters",
      "/gym-trainer-requests",
    ])
      expect(routeAccessFor(path, ["dietitian"], DIET).allowed, path).toBe(
        false,
      );
    const ids = getNavigation(["dietitian"], DIET).map((i) => i.id);
    for (const hidden of [
      "appointments",
      "packages",
      "prescribe",
      "referrals",
      "online-visit-links",
      "counselling-sessions",
    ])
      expect(ids, hidden).not.toContain(hidden);
  });

  it("TC-DIE-029-08 no finance, payment, billing or package screen exists in the Dietitian's menu", () => {
    const text = JSON.stringify(
      getNavigation(["dietitian"], DIET),
    ).toLowerCase();
    for (const word of ["payment", "billing", "invoice", "finance", "package"])
      expect(text, word).not.toContain(word);
  });

  it("TC-DIE-029-01 Add patient needs patient.create, which this role lacks", () => {
    expect(DIET).not.toContain("patient.create");
    const page = readFileSync(
      join(process.cwd(), "src/app/(portal)/(admin)/patients/new/page.tsx"),
      "utf8",
    );
    expect(page).toContain(
      'can(me, "patient.create") ? <NewPatientScreen /> : <RouteForbidden />',
    );
  });

  it("TC-DIE-029-01 every 'No' write is refused by the server as a generic 403, never as a success, and the ERP's wording does not reach the browser", async () => {
    const writes: [string, string, unknown][] = [
      ["/src/app/api/patients/route.ts", "portal.patient.create", NEW_PATIENT],
      [
        "/src/app/api/patients/[id]/active/route.ts",
        "portal.patient.set_active",
        { active: false },
      ],
      [
        "/src/app/api/patients/[id]/details/route.ts",
        "portal.patient.update_details",
        { firstName: "Asha", expectedModified: null },
      ],
      [
        "/src/app/api/patients/[id]/assessment/route.ts",
        "portal.assessment.save",
        { answers: {}, expectedModified: null },
      ],
      [
        "/src/app/api/patients/[id]/readings/route.ts",
        "portal.health.record_body_comp",
        { kind: "body_fat", value: 20 },
      ],
      [
        "/src/app/api/patients/[id]/prescriptions/issue/route.ts",
        "portal.prescriptions.issue",
        { rows: [] },
      ],
      [
        "/src/app/api/patients/[id]/trainer/assign/route.ts",
        "portal.activity.assign_trainer",
        { trainer: "TR-1", effectiveFrom: "2099-01-01" },
      ],
      [
        "/src/app/api/patients/[id]/package/assign/route.ts",
        "portal.patient_packages.assign_package",
        { packageId: "PKG-1", startDate: "2099-01-01" },
      ],
      [
        "/src/app/api/scheduling/book/route.ts",
        "portal.scheduling.book",
        {
          patient: "FXO-1",
          clinic: "T1",
          practitioner: "DR-1",
          appointmentType: "FIRST",
          mode: "in_person",
          startsAt: SLOT,
        },
      ],
      [
        "/src/app/api/appointments/[id]/meeting-link/route.ts",
        "portal.scheduling.set_meeting_link",
        { link: "https://meet.google.com/abc-defg-hij" },
      ],
      [
        "/src/app/api/callbacks/route.ts",
        "portal.scheduling.add_callback",
        {
          clinic: "T1",
          name: "Asha",
          mobile: "9876543210",
          source: "WhatsApp",
        },
      ],
      [
        "/src/app/api/masters/medications/route.ts",
        "portal.masters.save_medication",
        {
          name: "Metformin",
          dosageForm: "Tablet",
          strengths: "500 mg",
          whenToTake: "After food",
          active: true,
        },
      ],
      [
        "/src/app/api/referrals/route.ts",
        "portal.referrals.save",
        { patient: "FXO-1", referTo: ["dietitian"] },
      ],
      [
        "/src/app/api/wellbeing-flags/action/route.ts",
        "portal.wellbeing_flags.action",
        { flag: "WF-1" },
      ],
      [
        "/src/app/api/workout-plans/[plan]/end/route.ts",
        "portal.workout_plans.end_workout_plan",
        { modified: "m", reason: "Medical advice" },
      ],
    ];
    for (const [path, method, body] of writes) {
      erp(method, "FORBIDDEN", 403, "Needs capability some.secret.code");
      const mod = await load(path);
      const res = await mod.POST(json(body), ctx);
      expect(res.status, path).toBe(403);
      const text = await res.text();
      expect(text, path).not.toMatch(/secret\.code/);
      expect(text, path).toContain('"success":false');
    }
  });

  it("TC-DIE-029-07 a refused write is audited with the user, role, endpoint, record and a UTC time, and never the request's contents", async () => {
    const me = {
      user: {
        id: "raj@clinic.test",
        email: "raj@clinic.test",
        full_name: "Raj",
      },
      roles: [{ id: "FX Dietitian", label: "Dietitian" }],
      clinics: [],
      capabilities: DIET,
    };
    const cases: [string, string, Record<string, unknown>][] = [
      [
        "/src/app/api/patients/[id]/prescriptions/issue/route.ts",
        "portal.prescriptions.issue",
        { rows: [{ medication: "SECRET-DRUG" }] },
      ],
      ["/src/app/api/patients/route.ts", "portal.patient.create", NEW_PATIENT],
      [
        "/src/app/api/masters/medications/route.ts",
        "portal.masters.save_medication",
        {
          name: "SECRET-DRUG",
          dosageForm: "Tablet",
          strengths: "500 mg",
          whenToTake: "After food",
          active: true,
        },
      ],
      [
        "/src/app/api/referrals/route.ts",
        "portal.referrals.save",
        { patient: "FXO-1", referTo: ["dietitian"] },
      ],
    ];
    for (const [path, method, body] of cases) {
      written.length = 0;
      server.use(
        http.all(`${V1}portal.me.get`, () => HttpResponse.json({ data: me })),
        http.all(`${V1}${method}`, () =>
          HttpResponse.json(
            { error: { code: "FORBIDDEN", message: "ERP raw text" } },
            { status: 403 },
          ),
        ),
      );
      const res = await (await load(path)).POST(json(body), ctx);
      expect(res.status, path).toBe(403);
      const denied = written.filter((e) => e.outcome === "denied");
      expect(denied, path).toHaveLength(1);
      expect(denied[0], path).toMatchObject({
        actor: "raj@clinic.test",
        action: method,
        outcome: "denied",
      });
      expect(String(denied[0].role), path).toContain("FX Dietitian");
      expect(String(denied[0].timestamp), path).toMatch(
        /^\d{4}-\d\d-\d\dT[\d:.]+Z$/,
      );
      expect(JSON.stringify(denied), path).not.toMatch(
        /SECRET-DRUG|ERP raw text|Asha/,
      );
    }
  });

  it("TC-DIE-029-02 the 'Yes' writes reach the ERP and succeed for an in-scope patient: targets, plan draft, publish, copy, template, comment, mark attended", async () => {
    const hit: string[] = [];
    const ok = (method: string, data: unknown) =>
      server.use(
        http.all(`${V1}${method}`, () => {
          hit.push(method);
          return HttpResponse.json({ data });
        }),
      );
    const builder = {
      had_consult: true,
      targets: null,
      draft: null,
      published: null,
      versions: [],
    };
    ok("portal.nutrition.save_macro_targets", {
      target: {
        calories: 1600,
        protein: 90,
        carbohydrate: 180,
        fat: 50,
        fibre: 25,
        effective_from: "2026-12-24",
        set_by_name: "Raj",
        template: null,
      },
      warning: null,
    });
    ok("portal.diet_plans.save_draft", builder);
    ok("portal.diet_plans.publish", builder);
    ok("portal.diet_plans.copy_day", builder);
    ok("portal.diet_plans.copy_meal", builder);
    ok("portal.masters.save_diet_template", {
      id: "T1",
      template: "T",
      calories: 1600,
      protein: 90,
      carbohydrate: 180,
      fat: 50,
      fibre: 25,
      modified: "m",
      updated: "m",
    });
    ok("portal.masters.delete_diet_template", { id: "T1" });
    ok("portal.patient.add_comment", {
      comment: {
        id: "C1",
        author_name: "Raj Chauhan",
        text: "Reduce rice portion",
        created_at: "2026-12-24T05:00:00.000Z",
        can_delete: true,
        deletable_until: null,
      },
    });
    ok("portal.scheduling.mark_attended", { status: "Attended" });
    const calls: [string, unknown][] = [
      [
        "/src/app/api/patients/[id]/macro-targets/route.ts",
        { calories: 1600, protein: 90, carbohydrate: 180, fat: 50, fibre: 25 },
      ],
      [
        "/src/app/api/diet-plans/[patient]/draft/route.ts",
        {
          plan_name: null,
          start_date: "2099-01-01",
          same_every_day: true,
          meal_times: null,
          days: [{ day: "all", meals: [] }],
        },
      ],
      ["/src/app/api/diet-plans/[patient]/publish/route.ts", {}],
      [
        "/src/app/api/diet-plans/[patient]/copy-day/route.ts",
        { from_day: "mon", to_days: ["tue"] },
      ],
      [
        "/src/app/api/diet-plans/[patient]/copy-meal/route.ts",
        { day: "all", meal: "breakfast", to: [{ day: "all", meal: "lunch" }] },
      ],
      [
        "/src/app/api/masters/diet-templates/route.ts",
        {
          id: null,
          modified: null,
          name: "T",
          calories: 1600,
          protein: 90,
          carbohydrate: 180,
          fat: 50,
          fibre: 25,
        },
      ],
      [
        "/src/app/api/masters/diet-templates/delete/route.ts",
        { id: "T1", modified: "m" },
      ],
      [
        "/src/app/api/patients/[id]/comments/route.ts",
        { text: "Reduce rice portion" },
      ],
      ["/src/app/api/consultations/[id]/attended/route.ts", {}],
    ];
    for (const [path, body] of calls) {
      const mod = await load(path);
      const res = await mod.POST(json(body), ctx);
      expect(res.status, `${path} ${await res.clone().text()}`).toBe(200);
    }
    expect(hit).toHaveLength(9);
  });

  it("TC-DIE-029-05 an out-of-scope patient answers exactly like an unknown id, on reads and on the plan and target writes (no existence hint)", async () => {
    const reads: [string, string][] = [
      ["/src/app/api/patients/[id]/route.ts", "portal.patient.overview"],
      ["/src/app/api/diet-plans/[patient]/route.ts", "portal.diet_plans.plan"],
      [
        "/src/app/api/patients/[id]/macro-targets/route.ts",
        "portal.nutrition.macro_targets",
      ],
    ];
    for (const [path, method] of reads) {
      const { GET } = await load(path);
      erp(method, "OUT_OF_SCOPE", 403, "This patient isn't in your care.");
      const foreign = await GET(new Request("https://p.test/x"), ctx);
      erp(method, "NOT_FOUND", 404, "No such patient.");
      const unknown = await GET(new Request("https://p.test/x"), ctx);
      expect(foreign.status, path).toBe(404);
      expect(await foreign.text(), path).toBe(await unknown.text());
    }
    for (const [path, method, body] of [
      [
        "/src/app/api/diet-plans/[patient]/publish/route.ts",
        "portal.diet_plans.publish",
        {},
      ],
      [
        "/src/app/api/diet-plans/[patient]/draft/route.ts",
        "portal.diet_plans.save_draft",
        {
          plan_name: null,
          start_date: "2099-01-01",
          same_every_day: true,
          meal_times: null,
          days: [{ day: "all", meals: [] }],
        },
      ],
      [
        "/src/app/api/patients/[id]/macro-targets/route.ts",
        "portal.nutrition.save_macro_targets",
        { calories: 1600, protein: 90, carbohydrate: 180, fat: 50, fibre: 25 },
      ],
    ] as [string, string, unknown][]) {
      erp(method, "OUT_OF_SCOPE", 403, "This patient isn't in your care.");
      const res = await (await load(path)).POST(json(body), ctx);
      expect(res.status, path).toBe(404);
      expect(await res.text(), path).not.toMatch(/in your care/);
    }
  });

  it("TC-DIE-029-06 an attended visit has no undo: the consultation routes offer no way to change a status back", async () => {
    const paths = Object.keys(modules).filter((p) =>
      p.includes("/api/consultations/"),
    );
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      const mod = await load(path);
      for (const verb of ["PUT", "PATCH", "DELETE"])
        expect(mod[verb], `${path} ${verb}`).toBeUndefined();
    }
    erp(
      "portal.scheduling.mark_attended",
      "CONFLICT",
      409,
      "Already attended.",
    );
    const res = await (
      await load("/src/app/api/consultations/[id]/attended/route.ts")
    ).POST(json({}), ctx);
    expect(res.status).toBe(409);
  });

  it("TC-DIE-029-03 an expired or missing session fails every call with 401 and no ERP data, (a deactivated user has no session left to use)", async () => {
    jar.clear();
    for (const path of [
      "/src/app/api/patients/[id]/route.ts",
      "/src/app/api/diet-plans/[patient]/route.ts",
      "/src/app/api/diet-tracking/summary/route.ts",
    ]) {
      const res = await (
        await load(path)
      ).GET(new Request("https://p.test/x?days=15&page=1&pageSize=20"), ctx);
      expect(res.status, path).toBe(401);
    }
  });

  it("TC-DIE-029-09 a diet plan, a draft and a published version have no delete route", () => {
    for (const path of Object.keys(modules).filter((p) =>
      p.includes("/api/diet-plans/"),
    ))
      expect(path).not.toMatch(/delete|remove/);
  });
});
