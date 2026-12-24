import { describe, expect, it } from "vitest";
import { checkPeriods, mapWeek } from "@/lib/trainer/availability";

describe("TRN-028 availability rules", () => {
  it("TC-TRN-028-01 a period needs a clinic and both times, the end after the start; touching periods are fine, overlapping ones are not", () => {
    const p = (clinic: string, from: string, to: string) => ({
      clinic,
      from,
      to,
    });
    expect(
      checkPeriods([p("SRT", "10:00", "12:00"), p("AMD", "12:00", "14:00")]),
    ).toEqual({});
    expect(
      checkPeriods([p("SRT", "10:00", "12:00"), p("AMD", "11:00", "13:00")]),
    ).toEqual({ 0: "overlap", 1: "overlap" });
    expect(checkPeriods([p("", "10:00", "12:00")])).toEqual({ 0: "clinic" });
    expect(checkPeriods([p("SRT", "", "12:00")])).toEqual({ 0: "time" });
    expect(checkPeriods([p("SRT", "12:00", "12:00")])).toEqual({ 0: "end" });
    expect(
      checkPeriods([p("SRT", "13:00", "12:00"), p("SRT", "09:00", "10:00")]),
    ).toEqual({ 0: "end" });
  });

  it("TC-TRN-028-02 the ERP's week is mapped with HH:MM times and a clinic on every period", () => {
    const w = mapWeek({
      staff: "S-1",
      staff_name: "Vikram",
      week_start: "2026-12-14",
      week_end: "2026-12-20",
      today: "2026-12-17",
      version: "v1",
      clinics: ["AMD"],
      days: [
        {
          date: "2026-12-17",
          editable: true,
          periods: [
            {
              clinic: "AMD",
              from_time: "07:00:00",
              to_time: "10:00:00",
              busy: false,
            },
          ],
        },
      ],
    });
    expect(w).toMatchObject({
      staffName: "Vikram",
      version: "v1",
      clinics: ["AMD"],
      days: [
        {
          date: "2026-12-17",
          editable: true,
          periods: [{ clinic: "AMD", from: "07:00", to: "10:00" }],
        },
      ],
    });
  });
});
