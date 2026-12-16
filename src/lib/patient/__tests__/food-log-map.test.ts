import { describe, expect, it } from "vitest";
import { mapFoodDay } from "@/lib/patient/food-log";

const base = {
  date: "2099-12-15",
  totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 },
  targets: null,
  kcal_left: null,
  percent: null,
  chips: null,
  meals: [],
};

describe("food log day (StaffDay, C22)", () => {
  it("TC-ADM-129-20 the plan version in force is mapped, and a day with no plan gives null", () => {
    const plan = {
      id: "FXDP-1",
      version: 3,
      published_at: "2099-12-01T05:30:00.000Z",
      published_by_name: "Meera Shah",
    };
    expect(mapFoodDay({ ...base, diet_plan: plan }).dietPlan).toEqual({
      id: "FXDP-1",
      version: 3,
      publishedAt: "2099-12-01T05:30:00.000Z",
      publishedBy: "Meera Shah",
    });
    expect(mapFoodDay({ ...base, diet_plan: null }).dietPlan).toBeNull();
    expect(mapFoodDay(base).dietPlan).toBeNull();
  });
});
