import { describe, expect, it } from "vitest";
import { daysSince } from "@/lib/patient/datetime";

describe("daysSince", () => {
  it("TC-SHR-001-32 counts calendar days in the clinic timezone; a bad or future date gives null", () => {
    // 2026-12-16 22:00 UTC is already 17 Dec 03:30 in Asia/Kolkata.
    const now = new Date("2026-12-16T22:00:00Z");
    expect(daysSince("2026-12-13", now)).toBe(4);
    expect(daysSince("2026-12-17", now)).toBe(0);
    expect(daysSince("2026-12-18", now)).toBeNull();
    expect(daysSince("soon", now)).toBeNull();
    expect(daysSince("2026-12-13T08:00:00Z", now)).toBe(4);
  });
});
