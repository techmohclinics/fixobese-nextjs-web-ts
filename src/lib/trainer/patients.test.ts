import { describe, expect, it } from "vitest";
import {
  barState,
  formatSiteTime,
  mapTrainerPatients,
  shortDate,
  weekdayOf,
} from "@/lib/trainer/patients";

describe("TRN-006 trainer patient formatting", () => {
  it("TC-TRN-006-30 dates read '6 Oct', weekdays come from the calendar date, and the ERP's clinic time is read as written, with no zone change", () => {
    expect(shortDate("2026-10-06")).toBe("6 Oct");
    expect(shortDate("2026-11-02")).toBe("2 Nov");
    expect(weekdayOf("2026-10-06")).toBe("Tue");
    expect(formatSiteTime("2026-10-29T11:20:10.511204")).toEqual({
      date: "29 Oct",
      time: "11:20 AM",
    });
    expect(formatSiteTime("2026-12-16T19:42:10.511204")).toEqual({
      date: "16 Dec",
      time: "7:42 PM",
    });
    expect(formatSiteTime("2026-12-16T00:05:00")).toEqual({
      date: "16 Dec",
      time: "12:05 AM",
    });
    expect(formatSiteTime("2026-12-16T12:00:00")).toEqual({
      date: "16 Dec",
      time: "12:00 PM",
    });
    expect(formatSiteTime("not a time")).toBeNull();
  });

  it("TC-TRN-006-31 a day bar is done at 100, partly in between, not done at 0, and a rest day (or a day with nothing planned) is a rest day", () => {
    expect(barState({ date: "2026-10-06", percent: 100, rest: false })).toBe(
      "DONE",
    );
    expect(barState({ date: "2026-10-06", percent: 33, rest: false })).toBe(
      "PARTLY",
    );
    expect(barState({ date: "2026-10-06", percent: 0, rest: false })).toBe(
      "NOT_DONE",
    );
    expect(barState({ date: "2026-10-06", percent: null, rest: true })).toBe(
      "REST",
    );
    expect(barState({ date: "2026-10-06", percent: null, rest: false })).toBe(
      "REST",
    );
  });

  it("TC-TRN-006-32 the mapper keeps the ERP's plan, week, status and percentages, and an unknown status counts as No plan", () => {
    const row = {
      patient: "FXO-1",
      patient_name: "Asha Patel",
      age: 41,
      sex: "Female",
      clinic: "SRT",
      plan: {
        plan: "P1",
        plan_name: "Starter plan",
        start_date: "2026-12-14",
        end_date: "2027-01-10",
        week: 1,
        weeks: 4,
      },
      status: "Ending soon",
      days_left: 3,
      last_7_days: {
        percent: 67,
        days: [{ date: "2026-12-10", percent: null, rest: false }],
      },
      last_activity: "2026-12-16T19:42:10.511204",
      has_draft: true,
      can_create_plan: false,
    };
    const out = mapTrainerPatients({
      page: 1,
      page_size: 20,
      total: 2,
      rows: [row, { ...row, patient: "FXO-2", plan: null, status: "Weird" }],
    });
    expect(out.total).toBe(2);
    expect(out.rows[0]).toMatchObject({
      patientId: "FXO-1",
      status: "ENDING_SOON",
      hasDraft: true,
      plan: { name: "Starter plan", week: 1, weeks: 4 },
      last7: { percent: 67 },
    });
    expect(out.rows[1]).toMatchObject({ status: "NONE", plan: null });
  });
});
