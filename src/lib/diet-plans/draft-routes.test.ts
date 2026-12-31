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
const body = {
  plan_name: "Veg",
  start_date: "2026-12-30",
  same_every_day: true,
  meal_times: { breakfast: "08:30" },
  days: [
    {
      day: "all",
      meals: [
        {
          meal: "breakfast",
          items: [
            { row: "r1", note: "no oil" },
            { food_id: "F9", measure: "cup", quantity: 2.5, note: null },
          ],
        },
      ],
    },
  ],
};
const post = (b: unknown, key: string | null = "k-1") =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(b),
  });
const builderAnswer = {
  had_consult: true,
  targets: null,
  draft: null,
  published: null,
  versions: [],
};

describe("DIE-024 / DIE-021 draft and food routes", () => {
  it("TC-DIE-024-20 save draft forwards the plan and the patient with the Idempotency-Key, and answers with the whole builder", async () => {
    let sent: unknown = null;
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.diet_plans.save_draft`, async ({ request }) => {
        sent = await request.json();
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: builderAnswer });
      }),
    );
    const { POST } = await import("@/app/api/diet-plans/[patient]/draft/route");
    const res = (await POST(post(body), ctx({ patient: "FXO-1" }))) as Response;
    expect(sent).toEqual({ patient: "FXO-1", ...body });
    expect(key).toBe("k-1");
    expect((await res.json()).data).toMatchObject({
      hadConsult: true,
      draft: null,
    });
  });

  it("TC-DIE-024-21 save draft needs the key and a valid plan: no key 400; a bad date, a day, a 16th item, a 61-character name or a zero quantity 422; nothing reaches the ERP", async () => {
    let called = 0;
    server.use(
      http.post(`${V1}portal.diet_plans.save_draft`, () => {
        called += 1;
        return HttpResponse.json({ data: builderAnswer });
      }),
    );
    const { POST } = await import("@/app/api/diet-plans/[patient]/draft/route");
    expect(
      ((await POST(post(body, null), ctx({ patient: "FXO-1" }))) as Response)
        .status,
    ).toBe(400);
    const meals = (items: object[]) => [
      { day: "all", meals: [{ meal: "breakfast", items }] },
    ];
    const bad = [
      { ...body, start_date: "30-12-2026" },
      { ...body, days: [{ day: "someday", meals: [] }] },
      {
        ...body,
        days: meals(
          Array.from({ length: 16 }, () => ({ row: "r", note: null })),
        ),
      },
      { ...body, plan_name: "x".repeat(61) },
      {
        ...body,
        days: meals([
          { food_id: "F", measure: "cup", quantity: 0, note: null },
        ]),
      },
      {
        ...body,
        days: meals([
          { food_id: "F", measure: "cup", quantity: 1001, note: null },
        ]),
      },
      { ...body, days: meals([{ row: "r", note: "n".repeat(101) }]) },
    ];
    for (const b of bad)
      expect(
        ((await POST(post(b), ctx({ patient: "FXO-1" }))) as Response).status,
      ).toBe(422);
    expect(called).toBe(0);
  });

  it("TC-DIE-024-22 an out-of-scope patient is 404; the ERP's refusal comes back as a failure, not a success", async () => {
    server.use(
      http.post(`${V1}portal.diet_plans.save_draft`, async ({ request }) => {
        const b = (await request.json()) as { patient: string };
        if (b.patient === "FXO-9")
          return HttpResponse.json(
            { error: { code: "OUT_OF_SCOPE", message: "no" } },
            { status: 403 },
          );
        return HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "The start date can't be in the past.",
              details: { fields: { start_date: "x" } },
            },
          },
          { status: 422 },
        );
      }),
    );
    const { POST } = await import("@/app/api/diet-plans/[patient]/draft/route");
    expect(
      ((await POST(post(body), ctx({ patient: "FXO-9" }))) as Response).status,
    ).toBe(404);
    expect(
      ((await POST(post(body), ctx({ patient: "FXO-1" }))) as Response).status,
    ).toBe(422);
  });

  it("TC-DIE-021-20 food search sends the text and page, maps the default portion, and refuses a text over 100 characters", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.foods.search`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            results: [
              {
                id: "F1",
                name: "Poha",
                measure: "plate",
                grams: 180,
                calories: 270,
                food_type: "veg",
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/foods/search/route");
    const res = (await GET(
      new Request("https://p.test/x?q=poha&page=2"),
    )) as Response;
    expect(seen).toContain("q=poha");
    expect(seen).toContain("page=2");
    expect((await res.json()).data[0]).toMatchObject({
      id: "F1",
      name: "Poha",
      measure: "plate",
      calories: 270,
      foodType: "veg",
    });
    expect(
      (
        (await GET(
          new Request(`https://p.test/x?q=${"a".repeat(101)}`),
        )) as Response
      ).status,
    ).toBe(422);
  });

  it("TC-DIE-021-21 a food's measures come back; the portion preview sends id, measure and quantity and maps the macros", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.foods.food`, () =>
        HttpResponse.json({
          data: {
            id: "F1",
            name: "Poha",
            default_measure: "plate",
            food_type: "veg",
            image: null,
            aliases: [],
            per_100g: {
              calories: 150,
              protein: 3,
              carbs: 30,
              fat: 2,
              fibre: 1,
            },
            portions: [
              { measure: "plate", grams: 180 },
              { measure: "grams", grams: 1 },
            ],
          },
        }),
      ),
      http.get(`${V1}portal.diet_plans.portion`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            food_id: "F1",
            food_name: "Poha",
            quantity: 2,
            measure: "plate",
            grams: 360,
            calories: 540,
            protein: 12,
            carbs: 80,
            fat: 8,
            fibre: 6,
          },
        });
      }),
    );
    const food = await import("@/app/api/foods/[id]/route");
    const f = (await food.GET(
      new Request("https://p.test/x"),
      ctx({ id: "F1" }),
    )) as Response;
    expect((await f.json()).data).toMatchObject({
      defaultMeasure: "plate",
      portions: [{ measure: "plate" }, { measure: "grams" }],
    });
    const portion = await import("@/app/api/foods/portion/route");
    const p = (await portion.GET(
      new Request("https://p.test/x?id=F1&measure=plate&quantity=2"),
    )) as Response;
    expect(seen).toContain("id=F1");
    expect(seen).toContain("measure=plate");
    expect(seen).toContain("quantity=2");
    expect((await p.json()).data).toMatchObject({
      calories: 540,
      protein: 12,
      quantity: 2,
    });
    expect(
      (
        (await portion.GET(
          new Request("https://p.test/x?id=F1&measure=plate&quantity=0"),
        )) as Response
      ).status,
    ).toBe(422);
  });

  it("TC-DIE-021-22 when the food service is down the ERP's code reaches the browser as a failure", async () => {
    server.use(
      http.get(`${V1}portal.foods.search`, () =>
        HttpResponse.json(
          { error: { code: "NUTRITION_UNAVAILABLE", message: "down" } },
          { status: 503 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/foods/search/route");
    const res = (await GET(new Request("https://p.test/x?q=poha"))) as Response;
    expect(res.status).toBe(503);
  });
  it("TC-DIE-025-20 publish forwards the patient with the key, needs the key, and an out-of-scope patient is 404", async () => {
    let sent: unknown = null;
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.diet_plans.publish`, async ({ request }) => {
        const b = (await request.json()) as { patient: string };
        if (b.patient === "FXO-9")
          return HttpResponse.json(
            { error: { code: "OUT_OF_SCOPE", message: "no" } },
            { status: 403 },
          );
        sent = b;
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: builderAnswer });
      }),
    );
    const { POST } =
      await import("@/app/api/diet-plans/[patient]/publish/route");
    expect(
      ((await POST(post({}, null), ctx({ patient: "FXO-1" }))) as Response)
        .status,
    ).toBe(400);
    const ok = (await POST(post({}), ctx({ patient: "FXO-1" }))) as Response;
    expect(sent).toEqual({ patient: "FXO-1" });
    expect(key).toBe("k-1");
    expect((await ok.json()).data).toMatchObject({ hadConsult: true });
    expect(
      ((await POST(post({}), ctx({ patient: "FXO-9" }))) as Response).status,
    ).toBe(404);
  });

  it("TC-DIE-025-21 a publish the ERP refuses (no targets, past start date, empty day) comes back as 422, not a success", async () => {
    server.use(
      http.post(`${V1}portal.diet_plans.publish`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Save macro targets first.",
              details: { fields: { patient: "x" } },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { POST } =
      await import("@/app/api/diet-plans/[patient]/publish/route");
    expect(
      ((await POST(post({}), ctx({ patient: "FXO-1" }))) as Response).status,
    ).toBe(422);
  });

  it("TC-DIE-023-20 copy day sends from_day and to_days; a day twice over the limit, an unknown weekday, or no target is refused before the ERP", async () => {
    let sent: unknown = null;
    let called = 0;
    server.use(
      http.post(`${V1}portal.diet_plans.copy_day`, async ({ request }) => {
        called += 1;
        sent = await request.json();
        return HttpResponse.json({ data: builderAnswer });
      }),
    );
    const { POST } =
      await import("@/app/api/diet-plans/[patient]/copy-day/route");
    const ok = (await POST(
      post({ from_day: "mon", to_days: ["tue", "wed"] }),
      ctx({ patient: "FXO-1" }),
    )) as Response;
    expect(ok.status).toBe(200);
    expect(sent).toEqual({
      patient: "FXO-1",
      from_day: "mon",
      to_days: ["tue", "wed"],
    });
    for (const bad of [
      { from_day: "all", to_days: ["tue"] },
      { from_day: "mon", to_days: [] },
      {
        from_day: "mon",
        to_days: ["tue", "wed", "thu", "fri", "sat", "sun", "mon"],
      },
    ])
      expect(
        ((await POST(post(bad), ctx({ patient: "FXO-1" }))) as Response).status,
      ).toBe(422);
    expect(
      (
        (await POST(
          post({ from_day: "mon", to_days: ["tue"] }, null),
          ctx({ patient: "FXO-1" }),
        )) as Response
      ).status,
    ).toBe(400);
    expect(called).toBe(1);
  });

  it("TC-DIE-023-21 copy meal sends the source and its places, and refuses an empty list or an unknown day", async () => {
    let sent: unknown = null;
    server.use(
      http.post(`${V1}portal.diet_plans.copy_meal`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ data: builderAnswer });
      }),
    );
    const { POST } =
      await import("@/app/api/diet-plans/[patient]/copy-meal/route");
    const b = {
      day: "all",
      meal: "breakfast",
      to: [{ day: "all", meal: "lunch" }],
    };
    expect(
      ((await POST(post(b), ctx({ patient: "FXO-1" }))) as Response).status,
    ).toBe(200);
    expect(sent).toEqual({ patient: "FXO-1", ...b });
    expect(
      (
        (await POST(
          post({ ...b, to: [] }),
          ctx({ patient: "FXO-1" }),
        )) as Response
      ).status,
    ).toBe(422);
    expect(
      (
        (await POST(
          post({ ...b, day: "someday" }),
          ctx({ patient: "FXO-1" }),
        )) as Response
      ).status,
    ).toBe(422);
  });
});
