import { describe, expect, it } from "vitest";
import {
  addDays,
  compareStrength,
  lastDay,
  startBounds,
  suggestChange,
  weekdayOf,
} from "@/lib/prescribing/calc";

describe("END-015 strength comparison and change suggestion", () => {
  it("TC-END-015-01 compares numerically with unit conversion, not as text", () => {
    expect(compareStrength("0.25 mg", "0.5 mg")).toBe(-1);
    expect(compareStrength("10 mg", "9.5 mg")).toBe(1);
    expect(compareStrength("500 mcg", "1 mg")).toBe(-1);
    expect(compareStrength("1 g", "1000 mg")).toBe(0);
    expect(compareStrength("2 mg", "1.0 mg")).toBe(1);
  });

  it("TC-END-015-02 units that cannot be compared give no answer", () => {
    expect(compareStrength("5 mg", "5 ml")).toBeNull();
    expect(compareStrength("10 IU", "5 mg")).toBeNull();
    expect(compareStrength("a lot", "5 mg")).toBeNull();
    expect(compareStrength(null, "5 mg")).toBeNull();
  });

  it("TC-END-015-03 preselects Start, Step-up, Step-down, Maintain, or nothing", () => {
    expect(suggestChange(false, null, "0.25 mg")).toBe("Start");
    expect(suggestChange(true, "0.5 mg", "1.0 mg")).toBe("Step-up");
    expect(suggestChange(true, "0.5 mg", "0.25 mg")).toBe("Step-down");
    expect(suggestChange(true, "0.5 mg", "0.5 mg")).toBe("Maintain");
    expect(suggestChange(true, "0.5 mg", "5 ml")).toBeNull();
    expect(suggestChange(true, "0.5 mg", null)).toBeNull();
  });
});

describe("END-016 dates", () => {
  it("TC-END-016-01 bounds are 7 days back and 60 days ahead, inclusive", () => {
    expect(startBounds("2026-12-08")).toEqual({
      min: "2026-12-01",
      max: "2027-02-06",
    });
  });

  it("TC-END-016-02 end dates: days and weeks exact, hours one day, months calendar", () => {
    expect(lastDay("2026-12-08", "3 Day")).toBe("2026-12-10");
    expect(lastDay("2026-12-08", "4 Week")).toBe("2027-01-04");
    expect(lastDay("2026-12-08", "6 Hour")).toBe("2026-12-08");
    expect(lastDay("2026-01-31", "1 Month")).toBe("2026-02-27");
    expect(lastDay("2026-12-15", "1 Month")).toBe("2027-01-14");
    expect(lastDay("2026-12-31", "2 Month")).toBe("2027-02-27");
  });

  it("TC-END-016-03 an unknown duration or date gives no preview", () => {
    expect(lastDay("2026-12-08", "forever")).toBeNull();
    expect(lastDay("", "3 Day")).toBeNull();
  });

  it("TC-END-016-04 date arithmetic crosses month and year ends; weekday of a date", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekdayOf("2026-12-14")).toBe("Monday");
    expect(weekdayOf("2026-12-20")).toBe("Sunday");
  });
});
