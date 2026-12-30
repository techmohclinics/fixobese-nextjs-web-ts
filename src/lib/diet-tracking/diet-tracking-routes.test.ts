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

const row = {
  patient: "FXO-0012",
  patient_name: "Asha Patel",
  days_logged: 12,
  period_days: 15,
  avg_calories: 1521,
  target_calories: 1500,
  on_target: 9,
  over: 2,
  photo_logs: 3,
  from_plan: { logged: 18, planned: 28 },
  status: "Partly logging",
};
const targets = { calories: 1500, protein: 90, carbs: 170, fat: 50, fibre: 25 };
const point = (date: string, verdict: string, over_by: number | null) => ({
  date,
  entries: 5,
  photos: 0,
  calories: 1740,
  protein: 80.5,
  carbs: 210,
  fat: 55.2,
  fibre: 20.1,
  targets,
  verdict,
  over_by,
});
const erpReview = {
  patient: "FXO-0012",
  patient_name: "Asha Patel",
  start: "2026-12-09",
  end: "2026-12-15",
  days: 7,
  set_by_name: "Pooja Trivedi",
  days_logged: 6,
  photo_logs: 1,
  status: "Committed",
  tiles: {
    avg_calories: 1521,
    target_calories: 1500,
    on_target: 4,
    over: 1,
    avg_protein: 84,
    target_protein: 90,
  },
  averages: {
    calories: { average: 1521, target: 1500 },
    protein: { average: 84, target: 90 },
    carbs: { average: 180, target: 170 },
    fat: { average: 48, target: 50 },
    fibre: { average: 22, target: 25 },
  },
  series: [point("2026-12-09", "over", 240)],
  daily: [point("2026-12-09", "over", 240)],
};

describe("DIE-009 diet tracking routes", () => {
  it("TC-DIE-009-10 summary forwards days and paging, maps rows and statuses, and is uncached", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.diet_tracking.summary`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            start: "2026-12-01",
            end: "2026-12-15",
            days: 15,
            total: 1,
            page: 1,
            page_size: 20,
            patients: [
              row,
              {
                ...row,
                patient: "FXO-2",
                from_plan: null,
                status: "Something new",
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/diet-tracking/summary/route");
    const res = (await GET(
      new Request(
        "https://p.test/api/diet-tracking/summary?days=30&page=2&pageSize=20",
      ),
    )) as Response;
    expect(seen).toContain("days=30");
    expect(seen).toContain("page=2");
    expect(seen).toContain("page_size=20");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const rows = (await res.json()).data.rows;
    expect(rows[0]).toMatchObject({
      patientId: "FXO-0012",
      daysLogged: 12,
      onTarget: 9,
      fromPlan: { logged: 18, planned: 28 },
      status: "PARTLY",
    });
    // An unknown ERP status word is treated as Not logging; no plan stays null.
    expect(rows[1]).toMatchObject({ fromPlan: null, status: "NOT_LOGGING" });
  });

  it("TC-DIE-009-11 summary refuses a period other than 7, 15 or 30 before calling the ERP", async () => {
    const { GET } = await import("@/app/api/diet-tracking/summary/route");
    expect(
      ((await GET(new Request("https://p.test/x?days=10"))) as Response).status,
    ).toBe(422);
    expect(
      ((await GET(new Request("https://p.test/x?pageSize=99"))) as Response)
        .status,
    ).toBe(422);
  });

  it("TC-DIE-009-12 review sends the patient and days, maps the verdicts and keeps the chart and table order", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.diet_tracking.review`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({ data: erpReview });
      }),
    );
    const { GET } = await import("@/app/api/diet-tracking/review/route");
    const res = (await GET(
      new Request(
        "https://p.test/api/diet-tracking/review?patient=FXO-0012&days=7",
      ),
    )) as Response;
    expect(seen).toContain("patient=FXO-0012");
    expect(seen).toContain("days=7");
    const data = (await res.json()).data;
    expect(data).toMatchObject({
      patientName: "Asha Patel",
      setByName: "Pooja Trivedi",
      status: "COMMITTED",
      tiles: { avgCalories: 1521, targetProtein: 90, onTarget: 4, over: 1 },
    });
    expect(data.series[0]).toMatchObject({
      verdict: "OVER",
      overBy: 240,
      values: { calories: 1740, protein: 80.5 },
      targets: { calories: 1500 },
    });
  });

  it("TC-DIE-009-13 review needs a patient; a patient outside the care or without a consult comes back as the ERP says", async () => {
    server.use(
      http.get(`${V1}portal.diet_tracking.review`, () =>
        HttpResponse.json(
          {
            error: {
              code: "NOT_FOUND",
              message: "This patient hasn't had a dietitian consult.",
            },
          },
          { status: 404 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/diet-tracking/review/route");
    expect(
      ((await GET(new Request("https://p.test/x?days=7"))) as Response).status,
    ).toBe(422);
    const res = (await GET(
      new Request("https://p.test/x?patient=FXO-9"),
    )) as Response;
    expect(res.status).toBe(404);
  });

  it("TC-DIE-009-14 Diet gaps: the summary calls gaps with paging only, the review calls gaps_review with the patient only, both mapped like Diet tracking", async () => {
    let seenSummary = "";
    let seenReview = "";
    server.use(
      http.get(`${V1}portal.diet_tracking.gaps`, ({ request }) => {
        seenSummary = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            start: "2026-11-30",
            end: "2026-12-29",
            days: 30,
            total: 1,
            page: 1,
            page_size: 20,
            patients: [{ ...row, period_days: 30, target_calories: null }],
          },
        });
      }),
      http.get(`${V1}portal.diet_tracking.gaps_review`, ({ request }) => {
        seenReview = new URL(request.url).search;
        return HttpResponse.json({ data: { ...erpReview, days: 30 } });
      }),
    );
    const summary = await import("@/app/api/diet-gaps/summary/route");
    const review = await import("@/app/api/diet-gaps/review/route");
    const res = (await summary.GET(
      new Request("https://p.test/x?page=1&pageSize=20"),
    )) as Response;
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(seenSummary).toContain("page_size=20");
    expect(seenSummary).not.toContain("days=");
    const body = (await res.json()).data;
    expect(body.days).toBe(30);
    expect(body.rows[0]).toMatchObject({
      patientId: "FXO-0012",
      targetCalories: null,
    });
    expect(
      ((await review.GET(new Request("https://p.test/x"))) as Response).status,
    ).toBe(422);
    const r = (await review.GET(
      new Request("https://p.test/x?patient=FXO-0012&days=7"),
    )) as Response;
    expect(r.status).toBe(200);
    expect(seenReview).toBe("?patient=FXO-0012");
  });
});
