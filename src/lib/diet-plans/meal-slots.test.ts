// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { mapMealSlots, slotsForBuilder } from "@/lib/diet-plans/meal-slots";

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

const erp = {
  slots: [
    {
      key: "lunch",
      meal_name: "Lunch",
      default_time: "13:30",
      calorie_share: 40,
      shown_in_today: true,
      display_order: 2,
    },
    {
      key: "breakfast",
      meal_name: "Breakfast",
      default_time: "08:00",
      calorie_share: 60,
      shown_in_today: true,
      display_order: 1,
    },
  ],
};

describe("DIE-020 meal slots for a patient with no plan", () => {
  it("TC-DIE-020-25 the slots come in the ERP's display order; a meal target is its share of the day's calories, none without a daily target", () => {
    const slots = mapMealSlots(erp);
    expect(slots.map((s) => s.key)).toEqual(["breakfast", "lunch"]);
    expect(slotsForBuilder(slots, 1800)).toEqual([
      { key: "breakfast", name: "Breakfast", target: 1080, time: "08:00" },
      { key: "lunch", name: "Lunch", target: 720, time: "13:30" },
    ]);
    expect(slotsForBuilder(slots, null).map((s) => s.target)).toEqual([
      null,
      null,
    ]);
  });

  it("TC-DIE-020-26 the route reads portal.diet_plans.meal_slots with no input and returns the mapped slots; a refusal passes on as a code", async () => {
    let query = "unset";
    server.use(
      http.get(`${V1}portal.diet_plans.meal_slots`, ({ request }) => {
        query = new URL(request.url).search;
        return HttpResponse.json({ data: erp });
      }),
    );
    const { GET } = await import("@/app/api/diet-plan-slots/route");
    const res = (await GET()) as Response;
    const body = await res.json();
    expect(query).toBe("");
    expect(body.data[0]).toEqual({
      key: "breakfast",
      name: "Breakfast",
      defaultTime: "08:00",
      calorieShare: 60,
    });
    server.use(
      http.get(`${V1}portal.diet_plans.meal_slots`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "Raw ERP text" } },
          { status: 403 },
        ),
      ),
    );
    const refused = (await GET()) as Response;
    expect(refused.status).toBe(403);
    expect(await refused.text()).not.toContain("Raw ERP text");
  });
});
