import { describe, expect, it } from "vitest";
import {
  dayTotals,
  daysDiffer,
  fromPlan,
  joinDays,
  newId,
  problems,
  splitDays,
  toSaveBody,
  validQuantity,
  type EditItem,
  type Slot,
} from "./edit";
import type { Plan } from "./types";

const slots: Slot[] = [
  { key: "breakfast", name: "Breakfast", target: 450 },
  { key: "lunch", name: "Lunch", target: 600 },
];
const item = (over: Partial<EditItem> = {}): EditItem => ({
  id: newId(),
  row: null,
  foodId: "F1",
  name: "Poha",
  quantity: 1,
  measure: "plate",
  grams: 180,
  calories: 270,
  protein: 6,
  carbs: 40,
  fat: 4,
  fibre: 3,
  note: "",
  ...over,
});
const plan = (over: Partial<Plan> = {}): Plan => ({
  id: "P-1",
  version: 2,
  status: "Published",
  name: "Veg",
  startDate: "2026-12-01",
  sameEveryDay: true,
  publishedAt: null,
  publishedBy: null,
  savedAt: "x",
  savedBy: null,
  days: [
    {
      day: "all",
      totals: { calories: 270, protein: 6, carbs: 40, fat: 4, fibre: 3 },
      meals: [
        {
          key: "breakfast",
          name: "Breakfast",
          time: "08:30",
          target: 450,
          planned: 270,
          items: [
            {
              row: "r1",
              foodId: "F1",
              name: "Poha",
              quantity: 1,
              measure: "plate",
              grams: 180,
              calories: 270,
              protein: 6,
              carbs: 40,
              fat: 4,
              fibre: 3,
              note: "no oil",
            },
          ],
        },
        {
          key: "lunch",
          name: "Lunch",
          time: "13:00",
          target: 600,
          planned: 0,
          items: [],
        },
      ],
    },
  ],
  ...over,
});

describe("DIE-020 / DIE-024 plan editing rules", () => {
  it("TC-DIE-020-10 an empty patient starts with one every-day plan with an empty section per slot, starting today", () => {
    const { edit } = fromPlan(null, slots, "2026-12-24");
    expect(edit).toMatchObject({
      sameEveryDay: true,
      startDate: "2026-12-24",
      name: "",
    });
    expect(Object.keys(edit.days.all)).toEqual(["breakfast", "lunch"]);
  });

  it("TC-DIE-020-11 editing a plan keeps its rows, notes and slot times, and never starts in the past", () => {
    const { edit, slots: s } = fromPlan(plan(), [], "2026-12-24");
    expect(edit.startDate).toBe("2026-12-24");
    expect(edit.times).toEqual({ breakfast: "08:30", lunch: "13:00" });
    expect(edit.days.all.breakfast[0]).toMatchObject({
      row: "r1",
      note: "no oil",
    });
    expect(s.map((x) => x.key)).toEqual(["breakfast", "lunch"]);
    expect(
      fromPlan(plan({ startDate: "2027-01-05" }), [], "2026-12-24").edit
        .startDate,
    ).toBe("2027-01-05");
  });

  it("TC-DIE-024-10 the save body sends unchanged items by row with their note and changed items by food, measure and quantity", () => {
    const { edit, slots: s } = fromPlan(plan(), [], "2026-12-24");
    edit.days.all.breakfast.push(
      item({ foodId: "F9", measure: "cup", quantity: 2.5, note: " warm " }),
    );
    edit.name = "  ";
    const body = toSaveBody(edit, s);
    expect(body.plan_name).toBeNull();
    expect(body.same_every_day).toBe(true);
    expect(body.meal_times).toEqual({ breakfast: "08:30", lunch: "13:00" });
    expect(body.days).toHaveLength(1);
    expect(body.days[0].meals[0].items).toEqual([
      { row: "r1", note: "no oil" },
      { food_id: "F9", measure: "cup", quantity: 2.5, note: "warm" },
    ]);
    // Every current slot is sent, even an empty one.
    expect(body.days[0].meals[1]).toEqual({ meal: "lunch", items: [] });
  });

  it("TC-DIE-024-11 a changed quantity is a new item (no row), so the ERP works the values out again", () => {
    const { edit, slots: s } = fromPlan(plan(), [], "2026-12-24");
    edit.days.all.breakfast[0] = {
      ...edit.days.all.breakfast[0],
      row: null,
      quantity: 2,
    };
    expect(toSaveBody(edit, s).days[0].meals[0].items[0]).toEqual({
      food_id: "F1",
      measure: "plate",
      quantity: 2,
      note: "no oil",
    });
  });

  it("TC-DIE-020-12 turning Same every day off gives seven copies; turning it on again takes Monday, and the prompt is only for days that differ", () => {
    const { edit } = fromPlan(plan(), [], "2026-12-24");
    const days = splitDays(edit.days);
    expect(Object.keys(days)).toEqual([
      "mon",
      "tue",
      "wed",
      "thu",
      "fri",
      "sat",
      "sun",
    ]);
    expect(days.tue.breakfast[0].name).toBe("Poha");
    expect(days.tue.breakfast[0].id).not.toBe(days.mon.breakfast[0].id);
    expect(daysDiffer(days)).toBe(false);
    days.wed.lunch.push(item());
    expect(daysDiffer(days)).toBe(true);
    expect(Object.keys(joinDays(days))).toEqual(["all"]);
    expect(joinDays(days).all.lunch).toHaveLength(0);
  });

  it("TC-DIE-024-12 per-day mode sends all seven days, in order", () => {
    const { edit, slots: s } = fromPlan(plan(), [], "2026-12-24");
    edit.sameEveryDay = false;
    edit.days = splitDays(edit.days);
    const body = toSaveBody(edit, s);
    expect(body.same_every_day).toBe(false);
    expect(body.days.map((d) => d.day)).toEqual([
      "mon",
      "tue",
      "wed",
      "thu",
      "fri",
      "sat",
      "sun",
    ]);
  });

  it("TC-DIE-020-13 day totals add the items' calories and macros", () => {
    const totals = dayTotals({
      breakfast: [item(), item({ calories: 100, protein: 2.5, carbs: 10.2 })],
      lunch: [],
    });
    expect(totals).toEqual({
      calories: 370,
      protein: 8.5,
      carbs: 50.2,
      fat: 8,
      fibre: 6,
    });
  });

  it("TC-DIE-019-10 plan name over 60, a missing or past start date and a bad slot time are refused; today and 60 characters pass", () => {
    const { edit } = fromPlan(null, slots, "2026-12-24");
    expect(problems(edit, "2026-12-24")).toEqual({});
    edit.name = "x".repeat(60);
    expect(problems(edit, "2026-12-24")).toEqual({});
    edit.name = "x".repeat(61);
    edit.startDate = "2026-12-23";
    edit.times = { breakfast: "25:00", lunch: "7:5" };
    expect(problems(edit, "2026-12-24")).toEqual({
      name: "NAME_LONG",
      startDate: "START_PAST",
      "time:breakfast": "TIME_INVALID",
      "time:lunch": "TIME_INVALID",
    });
    edit.startDate = "";
    expect(problems(edit, "2026-12-24").startDate).toBe("START_REQUIRED");
  });

  it("TC-DIE-021-10 quantity: up to two decimals, more than 0, at most 1000", () => {
    expect(validQuantity("1")).toBe(1);
    expect(validQuantity(" 2.5 ")).toBe(2.5);
    expect(validQuantity("1000")).toBe(1000);
    for (const bad of ["0", "0.00", "1000.01", "1.005", "-1", "abc", "", "1e2"])
      expect(validQuantity(bad), bad).toBeNull();
  });
});
