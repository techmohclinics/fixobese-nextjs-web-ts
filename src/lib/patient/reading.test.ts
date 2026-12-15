import { describe, expect, it } from "vitest";
import { checkReading } from "@/lib/patient/reading";

const key = (k: "body_fat" | "muscle_mass", v: string) => {
  const r = checkReading(k, v);
  return r.ok ? "ok" : r.key;
};

describe("END-010 reading validation", () => {
  it("TC-END-010-03 body fat: 2.9 and 70.1 rejected, 3.0 and 70.0 accepted", () => {
    expect(key("body_fat", "2.9")).toBe("ENDO_READING_BODY_FAT_RANGE_ERROR");
    expect(key("body_fat", "3.0")).toBe("ok");
    expect(key("body_fat", "70.0")).toBe("ok");
    expect(key("body_fat", "70.1")).toBe("ENDO_READING_BODY_FAT_RANGE_ERROR");
  });
  it("TC-END-010-04 muscle mass: 9.9 and 70.1 rejected, 10.0 and 70.0 accepted", () => {
    expect(key("muscle_mass", "9.9")).toBe("ENDO_READING_MUSCLE_RANGE_ERROR");
    expect(key("muscle_mass", "10.0")).toBe("ok");
    expect(key("muscle_mass", "70.0")).toBe("ok");
    expect(key("muscle_mass", "70.1")).toBe("ENDO_READING_MUSCLE_RANGE_ERROR");
  });
  it("TC-END-010-05 decimals, comma, text and empty", () => {
    expect(key("body_fat", "21")).toBe("ok");
    expect(key("body_fat", "21.5")).toBe("ok");
    expect(key("body_fat", "21.55")).toBe("ENDO_READING_DECIMAL_ERROR");
    expect(key("body_fat", "21,5")).toBe("ENDO_READING_VALUE_REQUIRED_ERROR");
    expect(key("body_fat", "abc")).toBe("ENDO_READING_VALUE_REQUIRED_ERROR");
    expect(key("body_fat", "")).toBe("ENDO_READING_VALUE_REQUIRED_ERROR");
  });
});
