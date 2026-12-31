// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/**
 * ADM-134: who may read the Food log, the scope rule, and that the portal never writes it.
 * Capability and clinic scope are the ERP's call on every request (`food_log.view`: Business
 * Admin, Clinic Admin, Endocrinologist, Dietitian; not Personal trainer or Counsellor), so the
 * role columns are proved here by what the portal does with each answer.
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

const vals = { calories: 1240, protein: 60, carbs: 150, fat: 40, fibre: 18 };
const refuse = (code: string, status: number) =>
  HttpResponse.json(
    { error: { code, message: "ERP raw text for FXO-999" } },
    { status },
  );
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const get = (q = "") => new Request(`https://p.test/x${q}`);

const DAY = {
  date: "2026-12-16",
  totals: vals,
  targets: null,
  kcal_left: null,
  percent: null,
  chips: null,
  meals: [
    {
      key: "lunch",
      meal_name: "Lunch",
      eaten: 400,
      target: null,
      items: [
        {
          id: "I1",
          food_name: "Dal",
          quantity: 1,
          measure: "bowl",
          calories: 400,
          logged_via: "photo",
          // What a photo scan carries: none of it may reach the browser (AC-4).
          photo: "SCAN-77",
          photo_url: "https://files.erp.test/meal.jpg?sig=secret",
          url: "https://files.erp.test/meal.jpg?sig=secret",
        },
      ],
    },
  ],
};
const answers: Record<string, unknown> = {
  "portal.food_log.day": DAY,
  "portal.food_log.logged_days": { days: ["2026-12-14"] },
  "portal.food_log.week": {
    days: [],
    days_logged: 5,
    averages: vals,
    average_targets: null,
    meals_over_target: 3,
    logged_from_plan: "18 of 28 planned meals",
  },
  "portal.foods.custom_foods": { custom_foods: [] },
  "portal.diet_plans.plan": {
    had_consult: false,
    draft: null,
    targets: null,
    published: null,
    versions: [],
  },
};
const READS = [
  {
    name: "day",
    route: "patients/[id]/food-log",
    erp: "portal.food_log.day",
    q: "?date=2026-12-16",
  },
  {
    name: "week",
    route: "patients/[id]/food-log/week",
    erp: "portal.food_log.week",
    q: "?date=2026-12-14",
  },
  {
    name: "custom foods",
    route: "patients/[id]/custom-foods",
    erp: "portal.foods.custom_foods",
    q: "",
  },
  {
    name: "diet plan",
    route: "patients/[id]/diet-plan",
    erp: "portal.diet_plans.plan",
    q: "",
  },
];
const routes = import.meta.glob("/src/app/api/**/route.ts");
const call = async (r: (typeof READS)[number], id: string) => {
  const mod = (await routes[`/src/app/api/${r.route}/route.ts`]()) as {
    GET: (req: Request, c: object) => Promise<Response>;
  };
  return mod.GET(get(r.q), ctx(id));
};
const serveOk = () =>
  server.use(
    ...Object.entries(answers).map(([erp, data]) =>
      http.get(`${V1}${erp}`, () => HttpResponse.json({ data })),
    ),
  );

describe("ADM-134 food log authorization", () => {
  it("TC-ADM-134-01 a holder of food_log.view gets the data on every read; a role without it gets 403 with no ERP text", async () => {
    serveOk();
    for (const r of READS)
      expect((await call(r, "FXO-1")).status, r.name).toBe(200);
    for (const r of READS) {
      server.use(http.get(`${V1}${r.erp}`, () => refuse("FORBIDDEN", 403)));
      const res = await call(r, "FXO-1");
      expect(res.status, r.name).toBe(403);
      expect(await res.text(), r.name).not.toContain("ERP raw text");
    }
  });

  it("TC-ADM-134-02 a foreign patient and an unknown one get the identical 404 on every read, with no data and no ERP text", async () => {
    for (const r of READS) {
      server.use(http.get(`${V1}${r.erp}`, () => refuse("OUT_OF_SCOPE", 403)));
      const foreign = await call(r, "FXO-FOREIGN");
      const unknown = await call(r, "FXO-UNKNOWN");
      const a = await foreign.text();
      const b = await unknown.text();
      expect(foreign.status, r.name).toBe(404);
      expect(unknown.status, r.name).toBe(404);
      expect(a.replace(/FXO-\w+/g, ""), r.name).toBe(b.replace(/FXO-\w+/g, ""));
      expect(a, r.name).not.toContain("ERP raw text");
      expect(JSON.parse(a).data, r.name).toBeUndefined();
    }
  });

  it("TC-ADM-134-03 the portal has no write for the food log, targets or plan: the routes answer GET only and call only read endpoints", () => {
    const root = join(process.cwd(), "src/app/api/patients/[id]");
    const dirs = ["food-log", "custom-foods", "diet-plan"];
    const exports: string[] = [];
    const erp = new Set<string>();
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(dir, e.name));
        else if (e.name === "route.ts") {
          const src = readFileSync(join(dir, e.name), "utf8");
          for (const m of src.matchAll(/export async function (\w+)/g))
            exports.push(m[1]);
          for (const m of src.matchAll(/"(portal\.[a-z_]+\.[a-z_]+)"/g))
            erp.add(m[1]);
        }
      }
    };
    for (const d of dirs) walk(join(root, d));
    expect(exports.length).toBeGreaterThan(0);
    expect(exports.every((m) => m === "GET")).toBe(true);
    expect([...erp].sort()).toEqual(
      [
        "portal.diet_plans.plan",
        "portal.food_log.day",
        "portal.food_log.logged_days",
        "portal.food_log.week",
        "portal.foods.custom_foods",
      ].sort(),
    );
  });

  it("TC-ADM-134-04 no meal photo reaches the browser: the day answer carries no photo id or link, and the photo endpoint is never called", async () => {
    serveOk();
    const text = await (await call(READS[0], "FXO-1")).text();
    expect(text).toContain("Dal");
    expect(text).not.toMatch(/SCAN-77|"photo\w*":|https?:\/\/|sig=secret/i);
    const used = readdirSync(join(process.cwd(), "src/app/api"), {
      recursive: true,
    })
      .map(String)
      .filter((f) => f.endsWith("route.ts"))
      .map((f) => readFileSync(join(process.cwd(), "src/app/api", f), "utf8"));
    expect(used.some((s) => s.includes("food_log.photo"))).toBe(false);
  });

  it("TC-ADM-134-05 scope is asked of the ERP on every call: a clinic link removed mid-session refuses the next read", async () => {
    let linked = true;
    server.use(
      ...Object.entries(answers).map(([erp, data]) =>
        http.get(`${V1}${erp}`, () =>
          linked ? HttpResponse.json({ data }) : refuse("OUT_OF_SCOPE", 403),
        ),
      ),
    );
    for (const r of READS)
      expect((await call(r, "FXO-1")).status, r.name).toBe(200);
    linked = false;
    for (const r of READS)
      expect((await call(r, "FXO-1")).status, r.name).toBe(404);
  });
});
