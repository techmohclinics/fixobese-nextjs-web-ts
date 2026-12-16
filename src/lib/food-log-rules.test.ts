import { describe, expect, it } from "vitest";
import {
  kcalLeft,
  mealTarget,
  percent,
  statusChip,
  sumItems,
  weekSummary,
  type WeekDay,
} from "@/lib/food-log-rules";

const day = (
  calories: number,
  entries: number,
  extra: Partial<WeekDay> = {},
): WeekDay => ({
  entries,
  totals: { calories, protein: calories / 10, carbs: 0, fat: 0, fibre: 0 },
  meals: [],
  ...extra,
});

describe("ADM-133 food log rules", () => {
  it("TC-ADM-133-01 calories left and percent, and no target gives null and NO_TARGET", () => {
    expect([kcalLeft(1800, 1240), percent(1240, 1800)]).toEqual([560, 69]);
    expect([kcalLeft(1800, 2016), percent(2016, 1800)]).toEqual([0, 112]);
    for (const target of [0, null, undefined]) {
      expect(percent(500, target)).toBeNull();
      expect(statusChip(percent(500, target), false)).toBe("NO_TARGET");
    }
  });

  it("TC-ADM-133-02 the bands are Under below 90, Met 90 to 110 inclusive, Over above 110, and today is in progress", () => {
    expect(
      [89.9, 90, 100, 110, 110.1].map((p) => statusChip(p, false)),
    ).toEqual(["UNDER", "MET", "MET", "MET", "OVER"]);
    expect([0, 100, 150].map((p) => statusChip(p, true))).toEqual([
      "IN_PROGRESS",
      "IN_PROGRESS",
      "IN_PROGRESS",
    ]);
  });

  it("TC-ADM-133-03 a meal target is the rounded share of the day, and an override wins", () => {
    expect(mealTarget(1800, 18)).toBe(324);
    expect(mealTarget(1799, 18)).toBe(324);
    expect(mealTarget(1800, 18, 300)).toBe(300);
    expect(mealTarget(1800, 18, null)).toBe(324);
  });

  it("TC-ADM-133-04 each item's calories are rounded then summed; grams to one decimal", () => {
    const sum = sumItems([
      { calories: 280.4, grams: 150.25 },
      { calories: 100.5, grams: 10 },
    ]);
    expect(sum.calories).toBe(280 + 101);
    expect(sum.grams).toBe(160.3);
  });

  it("TC-ADM-133-05 averages are over logged days only; no logged day gives null; meals count only when strictly over", () => {
    const week = weekSummary([
      day(1000, 2, {
        hasPlan: true,
        meals: [
          { eaten: 400, target: 400 },
          { eaten: 401, target: 400 },
        ],
      }),
      day(2000, 3, { hasPlan: true }),
      day(0, 0),
      day(0, 0),
    ]);
    expect(week.daysLogged).toBe(2);
    expect(week.average.calories).toBe(1500);
    expect(week.mealsOverTarget).toBe(1);
    expect(week.planCoverage).toBe(0.5);
    const empty = weekSummary([day(0, 0)]);
    expect(empty.average.calories).toBeNull();
    expect(empty.daysLogged).toBe(0);
    expect(weekSummary([]).planCoverage).toBeNull();
  });

  it("TC-ADM-133-06 the same input gives the same result in UTC and Asia/Kolkata", () => {
    const run = () => [
      percent(1240, 1800),
      statusChip(110.1, false),
      mealTarget(1799, 18),
      sumItems([{ calories: 280.4 }]).calories,
      weekSummary([day(1000, 1), day(2000, 1)]).average.calories,
    ];
    const before = process.env.TZ;
    process.env.TZ = "UTC";
    const utc = run();
    process.env.TZ = "Asia/Kolkata";
    const ist = run();
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
    expect(ist).toEqual(utc);
  });
});
