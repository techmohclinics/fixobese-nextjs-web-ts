// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { getNavigation, routeAccessFor } from "@/nav";

/**
 * END-030: the Endocrinologist permission matrix as tests. The capabilities are the ones the
 * ERP guide's appendix gives the role by default. The ERP decides what a capability allows and
 * which patients it reaches; this suite proves what the portal adds: the screens and menu
 * items of other roles do not exist for this role, the ERP's refusals reach the browser as
 * generic 403/404 (never as a success), and "not yours" looks like "does not exist".
 */
const ENDO = [
  "workout_plan.view",
  "prescription.view",
  "prescription.issue",
  "masters.medications",
  "wellbeing_flag.action",
  "referral.create",
  "lab_value.view",
  "masters.lab_tests",
  "care_team.view",
  "food_log.view",
  "patient.view",
  "measurement.record_body_comp",
  "wellbeing.view",
  "document.view",
  "assessment.view",
  "assessment.view_result",
  "comment.view",
  "comment.add",
  "consultation.mark_attended",
  "package.assign",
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
const erp = (method: string, code: string, status: number, message = "x") =>
  server.use(
    http.all(`${V1}${method}`, () =>
      HttpResponse.json({ error: { code, message } }, { status }),
    ),
  );
const json = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const ctx = {
  params: Promise.resolve({ id: "FXO-1", master: "dosage-forms" }),
};
const modules = import.meta.glob("/src/app/api/**/route.ts");

describe("END-030 Endocrinologist permission matrix", () => {
  it("TC-END-030-01 the Endocrinologist's own screens open", () => {
    for (const path of [
      "/patients",
      "/patients/FXO-1",
      "/consultations",
      "/prescribe",
      "/wellbeing-flags",
      "/medications",
      "/dosage-forms",
      "/prescription-dosage",
      "/prescription-duration",
      "/lab-tests",
    ])
      expect(
        routeAccessFor(path, ["endocrinologist"], ENDO).allowed,
        path,
      ).toBe(true);
  });

  it("TC-END-030-02 the screens of other roles do not open and the menu does not list them", () => {
    for (const path of [
      "/appointments",
      "/online-visit-links",
      "/counselling-sessions",
      "/packages",
      "/diet-templates",
      "/macro-targets",
      "/diet-plans",
      "/staff-clinics",
      "/reminders-content",
    ])
      expect(
        routeAccessFor(path, ["endocrinologist"], ENDO).allowed,
        path,
      ).toBe(false);
    const ids = getNavigation(["endocrinologist"], ENDO).map((i) => i.id);
    for (const hidden of [
      "appointments",
      "packages",
      "diet-templates",
      "counselling-sessions",
      "online-visit-links",
      "macro-targets",
    ])
      expect(ids, hidden).not.toContain(hidden);
  });

  it("TC-END-030-07 Add patient is owned by the Patients menu but its page needs patient.create, which this role lacks", () => {
    expect(ENDO).not.toContain("patient.create");
    const page = readFileSync(
      join(process.cwd(), "src/app/(portal)/(admin)/patients/new/page.tsx"),
      "utf8",
    );
    expect(page).toContain(
      'can(me, "patient.create") ? <NewPatientScreen /> : <RouteForbidden />',
    );
  });

  it("TC-END-030-08 My Patients keeps the Activity plan column off the Endocrinologist's list", () => {
    const page = readFileSync(
      join(process.cwd(), "src/app/(portal)/(shared)/patients/page.tsx"),
      "utf8",
    );
    expect(page).toMatch(/portals\[0\] !== "endocrinologist"/);
  });

  it("TC-END-030-09 Patient details gives the Endocrinologist no Food log tab", () => {
    const page = readFileSync(
      join(process.cwd(), "src/app/(portal)/(shared)/patients/[id]/page.tsx"),
      "utf8",
    );
    expect(page).toMatch(/!portals\.includes\("endocrinologist"\)/);
  });

  it("TC-END-030-03 every 'No' write is refused by the server as a generic 403, never as a success", async () => {
    const writes: [string, string, unknown][] = [
      [
        "/src/app/api/patients/[id]/trainer/assign/route.ts",
        "portal.activity.assign_trainer",
        { trainer: "S1", effectiveFrom: "2099-01-01" },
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
        "/src/app/api/masters/diet-templates/route.ts",
        "portal.masters.save_diet_template",
        {
          name: "T",
          calories: 1600,
          protein: 90,
          carbohydrate: 180,
          fat: 50,
          fibre: 25,
        },
      ],
    ];
    for (const [path, method, body] of writes) {
      erp(method, "FORBIDDEN", 403, "Needs capability some.secret.code");
      const mod = (await modules[path]()) as {
        POST: (r: Request, c: typeof ctx) => Promise<Response>;
      };
      const res = await mod.POST(json(body), ctx);
      expect(res.status, path).toBe(403);
      const text = await res.text();
      expect(text, path).not.toMatch(/secret\.code/);
      expect(text, path).toContain('"success":false');
    }
  });

  it("TC-END-030-04 a 'Yes' read for a patient outside the clinics answers exactly like an unknown id", async () => {
    const reads: [string, string][] = [
      ["/src/app/api/patients/[id]/route.ts", "portal.patient.overview"],
      [
        "/src/app/api/patients/[id]/medicines/summary/route.ts",
        "portal.medicines.summary",
      ],
      [
        "/src/app/api/patients/[id]/records/route.ts",
        "portal.records.documents",
      ],
    ];
    for (const [path, method] of reads) {
      const { GET } = (await modules[path]()) as {
        GET: (r: Request, c: typeof ctx) => Promise<Response>;
      };
      erp(method, "OUT_OF_SCOPE", 403, "This patient isn't in your care.");
      const foreign = await GET(new Request("https://p.test/x"), ctx);
      erp(method, "NOT_FOUND", 404, "No such patient.");
      const unknown = await GET(new Request("https://p.test/x"), ctx);
      expect(foreign.status, path).toBe(404);
      expect(await foreign.text(), path).toBe(await unknown.text());
    }
  });

  it("TC-END-030-05 an in-use master cannot be deleted: 409, and an issued prescription has no edit or delete route", async () => {
    erp(
      "portal.masters.delete_dosage_form",
      "VALIDATION_ERROR",
      422,
      "In use.",
    );
    const del = (await modules[
      "/src/app/api/masters/[master]/delete/route.ts"
    ]()) as {
      POST: (r: Request, c: typeof ctx) => Promise<Response>;
    };
    expect(
      (await del.POST(json({ id: "DF1", modified: "m" }), ctx)).status,
    ).toBe(409);
    const rxRoutes = Object.keys(modules).filter((p) =>
      p.includes("/api/prescriptions/"),
    );
    for (const path of rxRoutes) {
      const mod = (await modules[path]()) as Record<string, unknown>;
      for (const verb of ["PUT", "PATCH", "DELETE"])
        expect(mod[verb], `${path} ${verb}`).toBeUndefined();
    }
  });

  it("TC-END-030-06 an expired or missing session fails every call with 401 and no ERP data", async () => {
    jar.clear();
    const { GET } = (await modules[
      "/src/app/api/patients/[id]/route.ts"
    ]()) as {
      GET: (r: Request, c: typeof ctx) => Promise<Response>;
    };
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(401);
  });
});
