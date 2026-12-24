import { describe, expect, it } from "vitest";
import { checkMacro, macroWarning } from "./macro";

describe("DIE-014 target validation", () => {
  it("TC-DIE-014-01 range edges: 800 and 4000 pass, 799 and 4001 fail", () => {
    expect(checkMacro("calories", "800")).toEqual({ ok: true, value: 800 });
    expect(checkMacro("calories", "4000")).toEqual({ ok: true, value: 4000 });
    expect(checkMacro("calories", "799")).toEqual({
      ok: false,
      reason: "range",
    });
    expect(checkMacro("calories", "4001")).toEqual({
      ok: false,
      reason: "range",
    });
  });

  it("TC-DIE-014-02 the other four ranges (protein 20 to 300, carbs 20 to 500, fat 10 to 200, fibre 5 to 80)", () => {
    const cases: [Parameters<typeof checkMacro>[0], string, boolean][] = [
      ["protein", "19", false],
      ["protein", "20", true],
      ["protein", "300", true],
      ["protein", "301", false],
      ["carbohydrate", "19", false],
      ["carbohydrate", "20", true],
      ["carbohydrate", "500", true],
      ["carbohydrate", "501", false],
      ["fat", "9", false],
      ["fat", "10", true],
      ["fat", "200", true],
      ["fat", "201", false],
      ["fibre", "4", false],
      ["fibre", "5", true],
      ["fibre", "80", true],
      ["fibre", "81", false],
    ];
    for (const [macro, text, ok] of cases)
      expect(checkMacro(macro, text).ok, `${macro} ${text}`).toBe(ok);
  });

  it("TC-DIE-014-03 empty is required; decimals, signs, exponents, text and separators are not whole numbers; spaces are trimmed", () => {
    expect(checkMacro("fat", "   ")).toEqual({ ok: false, reason: "required" });
    for (const bad of ["1500.5", "-20", "1e3", "abc", "1,800", "+30"])
      expect(checkMacro("protein", bad)).toEqual({
        ok: false,
        reason: "whole",
      });
    expect(checkMacro("protein", "  90 ")).toEqual({ ok: true, value: 90 });
  });

  it("TC-DIE-014-04 the 4/4/9 warning appears only when the macros are more than 15% from the calories", () => {
    // 4*100 + 4*150 + 9*50 = 1450; 1450 vs 1500 is 3%, no warning.
    expect(
      macroWarning({
        calories: 1500,
        protein: 100,
        carbohydrate: 150,
        fat: 50,
        fibre: 25,
      }),
    ).toBeNull();
    // 4*50 + 4*100 + 9*30 = 870 vs 1500 is 42%.
    expect(
      macroWarning({
        calories: 1500,
        protein: 50,
        carbohydrate: 100,
        fat: 30,
        fibre: 25,
      }),
    ).toEqual({
      energy: 870,
      percent: 42,
    });
    // Exactly 15% away (1275 vs 1500 is 225) gives no warning.
    expect(
      macroWarning({
        calories: 1500,
        protein: 100,
        carbohydrate: 185,
        fat: 15,
        fibre: 25,
      }),
    ).toBeNull();
  });
});
