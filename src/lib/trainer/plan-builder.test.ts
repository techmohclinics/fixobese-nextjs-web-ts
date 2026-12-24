import { describe, expect, it } from "vitest";
import {
  blankDay,
  checkRow,
  dateOfDay,
  daysBody,
  mapBuilderPlan,
  normaliseNumber,
  planEndDate,
  planProblems,
  rowFrom,
  stateFromPlan,
  weekCaption,
  type PlanState,
  type RowState,
} from "@/lib/trainer/plan-builder";

const row = (o: Partial<RowState> = {}): RowState => ({
  key: "k",
  row: null,
  exercise: "Squat",
  name: "Squat",
  bodyPart: "Legs",
  tracking: "SETS_REPS_WEIGHT",
  sets: "3",
  reps: "12",
  weight: "10",
  hours: "",
  minutes: "",
  note: "",
  ...o,
});

describe("TRN-014/015/017 plan builder rules", () => {
  it("TC-TRN-014-05 the end date is start + weeks × 7 − 1 (6 Oct, 4 weeks → 2 Nov) and each day's date counts from the start", () => {
    expect(planEndDate("2026-10-06", 4)).toBe("2026-11-02");
    expect(planEndDate("2026-12-28", 1)).toBe("2027-01-03");
    expect(dateOfDay("2026-10-06", 2, 3)).toBe("2026-10-15");
    expect(weekCaption("2026-10-06", 1)).toBe("6 – 12 Oct");
    expect(weekCaption("2026-09-29", 1)).toBe("29 Sep – 5 Oct");
  });

  it("TC-TRN-017-02 sets 1 to 10, reps 1 to 200, weight 0 to 300 with one decimal (comma accepted), duration 1 minute to 5 hours", () => {
    const bad = (o: Partial<RowState>, k: string) =>
      expect(Object.keys(checkRow(row(o), true)), JSON.stringify(o)).toContain(
        k,
      );
    const good = (o: Partial<RowState>) =>
      expect(checkRow(row(o), true), JSON.stringify(o)).toEqual({});
    bad({ sets: "0" }, "sets");
    bad({ sets: "11" }, "sets");
    bad({ reps: "0" }, "reps");
    bad({ reps: "201" }, "reps");
    bad({ weight: "300.1" }, "weight");
    bad({ weight: "-0.5" }, "weight");
    bad({ weight: "12.25" }, "weight");
    good({ weight: "0" });
    good({ weight: "300" });
    good({ weight: "12,5" });
    good({ weight: "" });
    expect(normaliseNumber("12,5")).toBe("12.5");
    const dur = (hours: string, minutes: string) =>
      checkRow(row({ tracking: "DURATION", hours, minutes }), true);
    expect(dur("0", "0")).toEqual({ duration: true });
    expect(dur("5", "0")).toEqual({});
    expect(dur("5", "1")).toEqual({ duration: true });
    expect(dur("", "60")).toEqual({ duration: true });
    expect(dur("", "30")).toEqual({});
    expect(checkRow(row({ note: "x".repeat(301) }), true)).toEqual({
      note: true,
    });
  });

  it("TC-TRN-017-01 only the targets the tracking uses are checked and sent; a draft may leave them empty, publish may not", () => {
    expect(
      checkRow(row({ tracking: "REPS_ONLY", sets: "", weight: "999" }), true),
    ).toEqual({});
    expect(
      checkRow(row({ tracking: "SETS_REPS", weight: "999" }), true),
    ).toEqual({});
    expect(checkRow(row({ reps: "" }), false)).toEqual({});
    expect(checkRow(row({ reps: "" }), true)).toEqual({ reps: true });
    const state: PlanState = {
      planName: "P",
      startDate: "2027-01-11",
      weeks: 1,
      days: {
        "1-1": {
          rest: false,
          focus: "Legs",
          rows: [
            row({
              tracking: "SETS_REPS",
              weight: "99",
              row: "abc",
              weight2: undefined,
            } as never),
          ],
        },
      },
    };
    const day1 = daysBody(state)[0];
    expect(day1.exercises?.[0]).toEqual({
      row: "abc",
      exercise: "Squat",
      sets: 3,
      reps: 12,
      note: null,
    });
  });

  it("TC-TRN-019-03 publish needs a focus and an exercise on every workout day and complete targets; rest days need nothing; problems come in plan order", () => {
    const state: PlanState = {
      planName: "P",
      startDate: "2027-01-11",
      weeks: 2,
      days: {
        "1-1": { rest: false, focus: "Legs", rows: [row()] },
        "1-2": { rest: true, focus: "", rows: [] },
        "1-3": { rest: false, focus: "", rows: [row({ reps: "" })] },
        "1-4": { rest: false, focus: "Arms", rows: [] },
      },
    };
    const list = planProblems(state);
    expect(list.slice(0, 3)).toEqual([
      { week: 1, day: 3, row: null, code: "FOCUS" },
      { week: 1, day: 3, row: 0, code: "ROW" },
      { week: 1, day: 4, row: null, code: "NO_EXERCISES" },
    ]);
    // days 5 to 7 of week 1 and all of week 2 were never filled in: focus and exercises missing.
    expect(list.filter((p) => p.week === 2 && p.code === "FOCUS")).toHaveLength(
      7,
    );
    expect(blankDay()).toEqual({ rest: false, focus: "", rows: [] });
  });

  it("TC-TRN-014-30 the ERP's plan keeps its row names, tracking and edit flags through the mapper and into the editor state", () => {
    const erp = {
      id: "WP-1",
      patient: "FXO-1",
      plan_name: "Starter",
      status: "Published",
      start_date: "2026-12-14",
      end_date: "2026-12-20",
      weeks: 1,
      modified: "2026-12-12T11:45:20.412377",
      edited_by: "Meera Shah",
      edited_by_admin: true,
      can_edit_from: "2026-12-16",
      can_end: true,
      can_extend: true,
      plan_weeks: [
        {
          week: 1,
          start: "2026-12-14",
          end: "2026-12-20",
          days: [
            {
              day: 1,
              date: "2026-12-14",
              weekday: "Monday",
              focus: "Legs",
              rest: false,
              summary: "x",
              exercises: [
                {
                  row: "r1",
                  exercise: "Squat",
                  exercise_name: "Squat",
                  body_part: "Legs",
                  tracking: "Sets × reps + weight",
                  sets: 3,
                  reps: 12,
                  weight: 10,
                  duration: null,
                  note: "Back straight",
                },
                {
                  row: "r2",
                  exercise: "Plank",
                  exercise_name: "Plank",
                  body_part: "Core",
                  tracking: "Duration",
                  sets: null,
                  reps: null,
                  weight: null,
                  duration: 90,
                  note: null,
                },
              ],
            },
            {
              day: 2,
              date: "2026-12-15",
              weekday: "Tuesday",
              focus: null,
              rest: true,
              exercises: [],
            },
          ],
        },
      ],
    };
    const plan = mapBuilderPlan(erp);
    expect(plan).toMatchObject({
      id: "WP-1",
      status: "Published",
      canEditFrom: "2026-12-16",
      editedByAdmin: true,
      canEnd: true,
    });
    const state = stateFromPlan(plan);
    expect(state.days["1-1"].rows[0]).toMatchObject({
      row: "r1",
      tracking: "SETS_REPS_WEIGHT",
      sets: "3",
      weight: "10",
      note: "Back straight",
    });
    expect(state.days["1-1"].rows[1]).toMatchObject({
      row: "r2",
      tracking: "DURATION",
      hours: "1",
      minutes: "30",
    });
    expect(state.days["1-2"]).toMatchObject({ rest: true, focus: "" });
    // From the first editable date only (edit sends today and later).
    expect(
      daysBody(state, { fromDate: "2026-12-16" }).map((d) => d.day),
    ).toEqual([3, 4, 5, 6, 7]);
    expect(
      rowFrom({
        row: null,
        exercise: "X",
        name: "X",
        bodyPart: null,
        tracking: "REPS_ONLY",
        sets: null,
        reps: 10,
        weight: null,
        duration: null,
        note: null,
      }).reps,
    ).toBe("10");
  });
});
