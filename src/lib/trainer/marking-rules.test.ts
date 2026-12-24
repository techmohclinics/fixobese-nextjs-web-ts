import { describe, expect, it } from "vitest";
import {
  addDays,
  checkSet,
  dayProgress,
  durationValid,
  exerciseStatus,
  hasTick,
  isWithinBackdateWindow,
  repsValid,
  ringColour,
  roundHalfUp,
  weightValid,
  type SetRow,
} from "@/lib/trainer/marking-rules";

const ex = (done: boolean, scheduled = true) => ({ done, scheduled });
const row = (o: Partial<SetRow> = {}): SetRow => ({
  reps: "10",
  weight: "5",
  hours: "",
  minutes: "",
  done: true,
  extra: false,
  ...o,
});

describe("TRN-027 marking rules", () => {
  it("TC-TRN-027-01 day progress rounds half up and counts only scheduled trainer exercises; none gives null", () => {
    const of = (d: number, n: number) =>
      dayProgress(Array.from({ length: n }, (_, i) => ex(i < d))).percent;
    expect([
      of(0, 4),
      of(1, 3),
      of(2, 3),
      of(1, 8),
      of(3, 8),
      of(4, 4),
    ]).toEqual([0, 33, 67, 13, 38, 100]);
    expect(dayProgress([])).toEqual({ done: 0, total: 0, percent: null });
    expect(dayProgress([ex(true), ex(true, false)])).toEqual({
      done: 1,
      total: 1,
      percent: 100,
    });
    expect(roundHalfUp(12.5)).toBe(13);
  });

  it("TC-TRN-027-02 the ring is grey at 0 (or nothing), yellow from 1 to 99, blue at 100", () => {
    expect([
      ringColour(null),
      ringColour(0),
      ringColour(1),
      ringColour(99),
      ringColour(100),
    ]).toEqual(["grey", "grey", "yellow", "yellow", "blue"]);
  });

  it("TC-TRN-027-04 unmarked is Pending today and Not done on a past day; marked is Done on any day", () => {
    expect(exerciseStatus("2026-12-24", "2026-12-24", false)).toBe("PENDING");
    expect(exerciseStatus("2026-12-23", "2026-12-24", false)).toBe("NOT_DONE");
    expect(exerciseStatus("2026-12-23", "2026-12-24", true)).toBe("DONE");
  });

  it("TC-TRN-026-01 the back-dated window: today and the N days before are markable, older and future days are not; N = 0 is today only", () => {
    const w = (d: string, n: number) =>
      isWithinBackdateWindow(d, "2026-12-08", n);
    expect([
      w("2026-12-08", 2),
      w("2026-12-07", 2),
      w("2026-12-06", 2),
      w("2026-12-05", 2),
      w("2026-12-09", 2),
    ]).toEqual([true, true, true, false, false]);
    expect([w("2026-12-08", 0), w("2026-12-07", 0)]).toEqual([true, false]);
    expect(w("2026-12-01", 7)).toBe(true);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(isWithinBackdateWindow("2026-03-01", "2026-03-02", 1)).toBe(true);
  });

  it("TC-TRN-023-20 reps are whole numbers 0 to 200; weight 0 to 300 with at most one decimal; blank, negative and over-range are refused", () => {
    expect(["0", "12", "200"].every(repsValid)).toBe(true);
    expect(["201", "-1", "", "1.5", "abc"].some(repsValid)).toBe(false);
    expect(["0", "12.5", "300", "300.0"].every(weightValid)).toBe(true);
    expect(["300.1", "12.25", "-1", "", "abc"].some(weightValid)).toBe(false);
  });

  it("TC-TRN-023-21 duration is hours and minutes (minutes 0 to 59, at most 5 hours in all), and only the values the tracking uses are checked", () => {
    expect(durationValid("", "30")).toBe(true);
    expect(durationValid("1", "5")).toBe(true);
    expect(durationValid("5", "0")).toBe(true);
    expect([
      durationValid("", ""),
      durationValid("0", "60"),
      durationValid("5", "1"),
    ]).toEqual([false, false, false]);
    expect(checkSet(row({ reps: "201" }), "SETS_REPS_WEIGHT")).toEqual({
      reps: "REPS",
    });
    expect(checkSet(row({ weight: "12.25" }), "SETS_REPS_WEIGHT")).toEqual({
      weight: "WEIGHT",
    });
    expect(checkSet(row({ weight: "" }), "SETS_REPS_WEIGHT")).toEqual({});
    expect(checkSet(row({ weight: "999" }), "SETS_REPS")).toEqual({});
    expect(checkSet(row({ reps: "", minutes: "" }), "DURATION")).toEqual({
      duration: "DURATION",
    });
    expect(hasTick([row({ done: false })])).toBe(false);
    expect(hasTick([row({ done: false }), row()])).toBe(true);
  });
});
