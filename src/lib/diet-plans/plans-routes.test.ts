// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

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

const ctx = <T extends object>(p: T) => ({ params: Promise.resolve(p) });
const values = { calories: 1500, protein: 80, carbs: 200, fat: 50, fibre: 22 };
const erpPlan = (over: object = {}) => ({
  id: "P-2",
  version: 2,
  status: "Published",
  plan_name: "Veg plan",
  start_date: "2026-12-14",
  same_every_day: true,
  published_at: "2026-12-10T09:30:00.000Z",
  published_by_name: "Pooja Trivedi",
  saved_at: "2026-12-10T09:30:00.000Z",
  saved_by_name: "Pooja Trivedi",
  days: [
    {
      day: "all",
      totals: values,
      warning: null,
      meals: [
        {
          key: "breakfast",
          meal_name: "Breakfast",
          time: "08:00",
          target: 450,
          planned: 270,
          items: [
            {
              row: "r1",
              food_id: "F1",
              food_name: "Poha",
              quantity: 1,
              measure: "plate",
              grams: 180,
              calories: 270,
              protein: 6,
              carbs: 40,
              fat: 4,
              fibre: 3,
              note: null,
            },
          ],
        },
      ],
    },
  ],
  ...over,
});

describe("DIE-025 diet plan routes", () => {
  it("TC-DIE-025-10 the list forwards status, search and paging, maps the statuses and is uncached", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.diet_plans.plans`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            page: 1,
            page_size: 20,
            total: 2,
            patients: [
              {
                patient: "FXO-1",
                patient_name: "Asha Patel",
                status: "Published",
                has_draft: true,
                last_published: "2026-12-10T09:30:00.000Z",
                planned_calories: 1760,
                target_calories: 1800,
              },
              {
                patient: "FXO-2",
                patient_name: null,
                status: "Not set",
                has_draft: false,
                last_published: null,
                planned_calories: null,
                target_calories: null,
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/diet-plans/route");
    const res = (await GET(
      new Request(
        "https://p.test/x?status=draft&search=%20asha%20&page=2&pageSize=20",
      ),
    )) as Response;
    expect(seen).toContain("status=draft");
    expect(seen).toContain("search=asha");
    expect(seen).toContain("page=2");
    expect(seen).toContain("page_size=20");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const rows = (await res.json()).data.rows;
    expect(rows[0]).toMatchObject({
      patientId: "FXO-1",
      status: "PUBLISHED",
      hasDraft: true,
      plannedCalories: 1760,
    });
    // A missing name falls back to the ID; an unknown ERP status counts as Not set.
    expect(rows[1]).toMatchObject({
      patientName: "FXO-2",
      status: "NOT_SET",
      lastPublished: null,
    });
  });

  it("TC-DIE-025-11 the list refuses an unknown status or page size before calling the ERP, and sends no blank search", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.diet_plans.plans`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: { page: 1, page_size: 20, total: 0, patients: [] },
        });
      }),
    );
    const { GET } = await import("@/app/api/diet-plans/route");
    expect(
      ((await GET(new Request("https://p.test/x?status=bad"))) as Response)
        .status,
    ).toBe(422);
    expect(
      ((await GET(new Request("https://p.test/x?pageSize=99"))) as Response)
        .status,
    ).toBe(422);
    await GET(new Request("https://p.test/x?search=%20%20"));
    expect(seen).not.toContain("search");
  });

  it("TC-DIE-025-12 the builder call maps the draft, the published plan, targets, versions and the consult flag", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.diet_plans.plan`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            had_consult: true,
            targets: values,
            draft: erpPlan({
              id: "D-1",
              version: null,
              status: "Draft",
              published_at: null,
              published_by_name: null,
            }),
            published: erpPlan(),
            versions: [
              {
                id: "P-2",
                version: 2,
                live: true,
                plan_name: null,
                published_at: "2026-12-10T09:30:00.000Z",
                published_by_name: "Pooja Trivedi",
                start_date: "2026-12-14",
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/diet-plans/[patient]/route");
    const res = (await GET(
      new Request("https://p.test/x"),
      ctx({ patient: "FXO-1" }),
    )) as Response;
    expect(seen).toContain("patient=FXO-1");
    const data = (await res.json()).data;
    expect(data).toMatchObject({
      hadConsult: true,
      targets: { calories: 1500 },
      versions: [{ id: "P-2", live: true }],
    });
    expect(data.draft).toMatchObject({
      id: "D-1",
      status: "Draft",
      version: null,
    });
    expect(data.published.days[0].meals[0]).toMatchObject({
      name: "Breakfast",
      target: 450,
      planned: 270,
    });
    expect(data.published.days[0].meals[0].items[0]).toMatchObject({
      foodId: "F1",
      name: "Poha",
      calories: 270,
      protein: 6,
    });
  });

  it("TC-DIE-025-13 a version call sends the patient and the version id, and out-of-scope or unknown is 404", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.diet_plans.version`, ({ request }) => {
        seen = new URL(request.url).search;
        const u = new URL(request.url).searchParams;
        if (u.get("patient") === "FXO-9")
          return HttpResponse.json(
            { error: { code: "OUT_OF_SCOPE", message: "no" } },
            { status: 403 },
          );
        return HttpResponse.json({
          data: erpPlan({ id: "P-1", version: 1, status: "Replaced" }),
        });
      }),
    );
    const { GET } =
      await import("@/app/api/diet-plans/[patient]/versions/[id]/route");
    const ok = (await GET(
      new Request("https://p.test/x"),
      ctx({ patient: "FXO-1", id: "P-1" }),
    )) as Response;
    expect(seen).toContain("patient=FXO-1");
    expect(seen).toContain("id=P-1");
    expect((await ok.json()).data).toMatchObject({
      id: "P-1",
      status: "Replaced",
      version: 1,
    });
    const missing = (await GET(
      new Request("https://p.test/x"),
      ctx({ patient: "FXO-9", id: "P-1" }),
    )) as Response;
    expect(missing.status).toBe(404);
    expect(JSON.stringify(await missing.json())).not.toContain('"no"');
  });
});
