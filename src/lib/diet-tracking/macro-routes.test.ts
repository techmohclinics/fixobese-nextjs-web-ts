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

const erpTarget = {
  calories: 1600,
  protein: 90,
  carbohydrate: 180,
  fat: 50,
  fibre: 25,
  effective_from: "2026-12-08",
  set_by_name: "Raj Chauhan",
  template: null,
};
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const body = {
  calories: 1600,
  protein: 90,
  carbohydrate: 180,
  fat: 50,
  fibre: 25,
  template: "1,600 kcal balanced",
};

describe("DIE-016 / DIE-017 macro routes", () => {
  it("TC-DIE-016-10 GET sends the patient, maps today's targets, the history and the consult flag, and is uncached", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.nutrition.macro_targets`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            current: erpTarget,
            history: [erpTarget],
            had_consult: true,
            warning: null,
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/patients/[id]/macro-targets/route");
    const res = (await GET(
      new Request("https://p.test/x"),
      ctx("FXO-1"),
    )) as Response;
    expect(seen).toContain("patient=FXO-1");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).data).toMatchObject({
      hadConsult: true,
      current: {
        calories: 1600,
        carbohydrate: 180,
        setByName: "Raj Chauhan",
        effectiveFrom: "2026-12-08",
      },
    });
  });

  it("TC-DIE-016-11 POST sends the five numbers and the template name, returns the saved target and the ERP warning", async () => {
    let sent: unknown = null;
    server.use(
      http.post(
        `${V1}portal.nutrition.save_macro_targets`,
        async ({ request }) => {
          sent = await request.json();
          return HttpResponse.json({
            data: {
              target: { ...erpTarget, template: "1,600 kcal balanced" },
              warning: {
                calories: 1600,
                energy: 900,
                percent: 44,
                message: "x",
              },
            },
          });
        },
      ),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/macro-targets/route");
    const res = (await POST(post(body), ctx("FXO-1"))) as Response;
    expect(sent).toEqual({ patient: "FXO-1", ...body });
    expect((await res.json()).data).toMatchObject({
      target: { template: "1,600 kcal balanced" },
      warning: { percent: 44 },
    });
  });

  it("TC-DIE-016-12 POST refuses fractions and missing numbers before calling the ERP", async () => {
    const { POST } =
      await import("@/app/api/patients/[id]/macro-targets/route");
    expect(
      ((await POST(post({ ...body, fat: 50.5 }), ctx("FXO-1"))) as Response)
        .status,
    ).toBe(422);
    expect(
      ((await POST(post({ calories: 1600 }), ctx("FXO-1"))) as Response).status,
    ).toBe(422);
  });

  it("TC-DIE-016-13 an out-of-scope patient is 404, the same as an unknown one; the ERP's field error reaches the browser as a code", async () => {
    server.use(
      http.get(`${V1}portal.nutrition.macro_targets`, () =>
        HttpResponse.json(
          {
            error: {
              code: "OUT_OF_SCOPE",
              message: "This patient isn't in your care.",
            },
          },
          { status: 403 },
        ),
      ),
      http.post(`${V1}portal.nutrition.save_macro_targets`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message:
                "Book a dietitian consult first — this patient uses the general RDA guide.",
              details: { fields: { patient: "x" } },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const route = await import("@/app/api/patients/[id]/macro-targets/route");
    const missing = (await route.GET(
      new Request("https://p.test/x"),
      ctx("FXO-9"),
    )) as Response;
    expect(missing.status).toBe(404);
    expect(JSON.stringify(await missing.json())).not.toContain(
      "isn't in your care",
    );
    const refused = (await route.POST(post(body), ctx("FXO-1"))) as Response;
    expect(refused.status).toBe(422);
  });

  it("TC-DIE-017-10 last seven days and recent log are mapped, uncached, and 404 when out of scope", async () => {
    server.use(
      http.get(`${V1}portal.nutrition.last_seven_days`, () =>
        HttpResponse.json({
          data: {
            target: 1500,
            message: null,
            days: [
              {
                date: "2026-12-10",
                calories: 1420,
                target: 1600,
                over: false,
                logged: true,
              },
            ],
          },
        }),
      ),
      http.get(`${V1}portal.nutrition.recent_log`, ({ request }) => {
        if (new URL(request.url).searchParams.get("patient") === "FXO-9")
          return HttpResponse.json(
            { error: { code: "OUT_OF_SCOPE", message: "no" } },
            { status: 403 },
          );
        return HttpResponse.json({
          data: {
            message: null,
            entries: [
              {
                id: "a91c3e77d2",
                date: "2026-12-16",
                meal_name: "Breakfast",
                food_name: "Poha",
                quantity: 1,
                measure: "plate",
                grams: 180,
                calories: 270,
                protein: 6,
                logged_at: "2026-12-16T03:12:45.120Z",
              },
            ],
          },
        });
      }),
    );
    const seven =
      await import("@/app/api/patients/[id]/nutrition/last-seven-days/route");
    const res = (await seven.GET(
      new Request("https://p.test/x"),
      ctx("FXO-1"),
    )) as Response;
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).data).toMatchObject({
      target: 1500,
      days: [{ over: false, logged: true }],
    });
    const recent =
      await import("@/app/api/patients/[id]/nutrition/recent-log/route");
    const ok = (await recent.GET(
      new Request("https://p.test/x"),
      ctx("FXO-1"),
    )) as Response;
    expect((await ok.json()).data).toMatchObject({
      empty: false,
      entries: [
        {
          foodName: "Poha",
          mealName: "Breakfast",
          measure: "plate",
          calories: 270,
        },
      ],
    });
    expect(
      (
        (await recent.GET(
          new Request("https://p.test/x"),
          ctx("FXO-9"),
        )) as Response
      ).status,
    ).toBe(404);
  });
});
