import { describe, expect, it } from "vitest";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import type { LabelTranslator, UiLabels } from "@/types";
import labelsJson from "../../../../public/ui-labels-en.json";
import { UI_LABEL } from "@/constants/uiLabels";
import {
  MedicineRuleError,
  addDays,
  buildScheduleForDate,
  changeLabelKey,
  computeStepEnd,
  deriveMedicineStatus,
  filterByStatus,
  formatStepRange,
  groupHeading,
  isEndingSoon,
  nextDose,
  slotForTime,
  stepLength,
  stepRangeText,
  stepStartsText,
  stepState,
  weeklyDayText,
  type DurationPeriod,
  type Medicine,
  type MedicineStep,
  type Slot,
  type WhenToTake,
} from "@/lib/medicine";

const labels = labelsJson as unknown as UiLabels;
const t = ((key: never, values?: never) =>
  getUiLabelValue(labels, key, values as never)) as unknown as LabelTranslator;

const step = (
  start: string,
  n: number,
  period: DurationPeriod,
  extra: Partial<MedicineStep> = {},
): MedicineStep => ({
  start,
  durationNumber: n,
  durationPeriod: period,
  change: "Start",
  dosage: { times: ["09:00"], when: "After food" },
  ...extra,
});
const medicine = (
  id: string,
  steps: MedicineStep[],
  extra: Partial<Medicine> = {},
): Medicine => ({ id, name: id, steps, order: 1, ...extra });

const SLOTS: Slot[] = [
  { id: "m", name: "Morning", from: "05:00", to: "11:59", meal: "breakfast" },
  { id: "a", name: "Afternoon", from: "12:00", to: "16:59", meal: "lunch" },
  { id: "e", name: "Evening", from: "17:00", to: "19:59" },
  { id: "n", name: "Night", from: "20:00", to: "04:59", meal: "dinner" },
];
const TODAY = "2026-12-08";

describe("TC-SHR-009c-01 step end and length", () => {
  it("TC-SHR-009c-01 four weeks from 1 Jul and from 26 Aug", () => {
    const a = step("2026-07-01", 4, "Week");
    expect(computeStepEnd(a)).toBe("2026-07-28");
    expect(stepLength(a, t)).toBe("4 weeks");
    expect(computeStepEnd(step("2026-08-26", 4, "Week"))).toBe("2026-09-22");
    expect(stepRangeText(a, t)).toBe("01 – 28 Jul 2026 · 4 weeks");
  });
});

describe("TC-SHR-009c-02 day and hour durations", () => {
  it("TC-SHR-009c-02 days, weeks and hours", () => {
    const len = (n: number, p: DurationPeriod) =>
      stepLength(step("2026-11-12", n, p), t);
    expect(computeStepEnd(step("2026-11-12", 3, "Day"))).toBe("2026-11-14");
    expect(len(3, "Day")).toBe("3 days");
    expect(len(14, "Day")).toBe("2 weeks");
    expect(len(10, "Day")).toBe("10 days");
    expect(len(7, "Day")).toBe("1 week");
    for (const n of [1, 24]) {
      expect(computeStepEnd(step("2026-11-12", n, "Hour"))).toBe("2026-11-12");
      expect(len(n, "Hour")).toBe("1 day");
    }
  });
});

describe("TC-SHR-009c-03 calendar months", () => {
  it("TC-SHR-009c-03 clamps at month end and handles leap years", () => {
    const end = (start: string, n: number) =>
      computeStepEnd(step(start, n, "Month"));
    expect(end("2026-12-15", 3)).toBe("2027-03-14");
    expect(stepLength(step("2026-12-15", 3, "Month"), t)).toBe("3 months");
    expect(end("2026-01-31", 1)).toBe("2026-02-27");
    expect(end("2028-01-31", 1)).toBe("2028-02-28");
    expect(end("2026-03-01", 12)).toBe("2027-02-28");
    expect(end("2026-12-31", 2)).toBe("2027-02-27");
    expect(stepLength(step("2026-12-15", 1, "Month"), t)).toBe("1 month");
  });
});

describe("TC-SHR-009c-04 status", () => {
  it("TC-SHR-009c-04 ongoing, finished and stopped", () => {
    const one = (start: string, extra: Partial<Medicine> = {}) =>
      deriveMedicineStatus(
        medicine("x", [step(start, 1, "Day")], extra),
        TODAY,
      );
    expect(one("2026-12-08")).toBe("ONGOING");
    expect(one("2026-12-07")).toBe("FINISHED");
    expect(one("2026-12-08", { stopDate: "2026-12-01" })).toBe("STOPPED");
    expect(one("2026-12-08", { stopDate: "2026-12-20" })).toBe("ONGOING");
    expect(one("2026-12-20")).toBe("ONGOING");
  });
});

describe("TC-SHR-009c-05 step state", () => {
  const steps = [
    step("2026-10-01", 4, "Week"),
    step("2026-10-29", 4, "Week"),
    step("2026-11-26", 4, "Week"),
  ];
  const med = medicine("x", steps);
  it("TC-SHR-009c-05 highlights only the current step", () => {
    const states = (today: string) =>
      steps.map((s) => stepState(med, s, today));
    expect(states("2026-12-08").map((s) => s.state)).toEqual([
      "past",
      "past",
      "current",
    ]);
    expect(states("2026-12-08").map((s) => s.highlighted)).toEqual([
      false,
      false,
      true,
    ]);
    expect(states("2026-11-10").map((s) => s.state)).toEqual([
      "past",
      "current",
      "future",
    ]);
    expect(stepStartsText(steps[2], t)).toBe("Starts 26 Nov");
  });
  it("TC-SHR-009c-05 a finished or stopped medicine highlights nothing", () => {
    expect(stepState(med, steps[2], "2027-02-01").highlighted).toBe(false);
    const stopped = medicine("x", steps, { stopDate: "2026-12-01" });
    expect(stepState(stopped, steps[2], "2026-12-08").highlighted).toBe(false);
  });
});

describe("TC-SHR-009c-06 ending soon", () => {
  it("TC-SHR-009c-06 within N days inclusive, never when finished or stopped", () => {
    const ending = (end: string, extra: Partial<Medicine> = {}) =>
      isEndingSoon(medicine("x", [step(end, 1, "Day")], extra), TODAY, 7);
    expect(ending("2026-12-15")).toBe(true);
    expect(ending("2026-12-16")).toBe(false);
    expect(ending("2026-12-07")).toBe(false);
    expect(ending("2026-12-15", { stopDate: "2026-12-01" })).toBe(false);
    expect(() =>
      isEndingSoon(medicine("x", [step(TODAY, 1, "Day")]), TODAY, -1),
    ).toThrow(MedicineRuleError);
  });
});

describe("TC-SHR-009c-07 slots", () => {
  it("TC-SHR-009c-07 finds the slot, wraps midnight and reports a gap", () => {
    const name = (time: string, slots = SLOTS) =>
      slotForTime(time, slots)?.name ?? "Other";
    expect(name("05:00")).toBe("Morning");
    expect(name("11:59")).toBe("Morning");
    expect(name("12:00")).toBe("Afternoon");
    expect(name("20:00")).toBe("Night");
    expect(name("02:00")).toBe("Night");
    expect(name("04:59")).toBe("Night");
    const gap = SLOTS.filter((s) => s.id !== "e");
    expect(name("18:00", gap)).toBe("Other");
  });
});

const metformin = medicine(
  "Metformin",
  [
    step("2026-12-01", 8, "Week", {
      dosage: { times: ["09:00", "21:00"], when: "After food" },
    }),
  ],
  { order: 1 },
);
const semaglutide = medicine(
  "Semaglutide",
  [
    step("2026-12-02", 4, "Week", {
      dosage: { times: ["09:00"], when: "Empty stomach", weeklyDay: 3 },
    }),
  ],
  { order: 2 },
);

describe("TC-SHR-009c-08 schedule for a date", () => {
  const names = (date: string, meds = [metformin, semaglutide]) =>
    buildScheduleForDate(meds, SLOTS, date).flatMap((g) =>
      g.entries.map((e) => `${g.slot?.name}:${e.medicine.name}`),
    );
  it("TC-SHR-009c-08 metformin twice daily and semaglutide only on Wednesdays in range", () => {
    expect(names("2026-12-09")).toEqual([
      "Morning:Semaglutide",
      "Morning:Metformin",
      "Night:Metformin",
    ]);
    expect(names("2026-12-10")).toEqual([
      "Morning:Metformin",
      "Night:Metformin",
    ]);
    expect(names("2026-12-30")).toEqual([
      "Morning:Metformin",
      "Night:Metformin",
    ]);
    const groups = buildScheduleForDate([metformin], SLOTS, "2026-12-09");
    expect(groups.map((g) => groupHeading(g, t))).toEqual([
      "Morning · After breakfast",
      "Night · After dinner",
    ]);
    expect(groupHeading(groups[1], t, true)).toBe(
      "Night · After dinner (20:00 – 04:59)",
    );
    expect(weeklyDayText(3, t)).toBe("every Wednesday");
  });
});

describe("TC-SHR-009c-09 stop and range edges", () => {
  it("TC-SHR-009c-09 no dose from the stop date or before the first step", () => {
    const stopped = { ...metformin, stopDate: "2026-12-10" };
    const has = (date: string) =>
      buildScheduleForDate([stopped], SLOTS, date).length > 0;
    expect(has("2026-12-09")).toBe(true);
    expect(has("2026-12-10")).toBe(false);
    expect(has("2026-12-11")).toBe(false);
    expect(has("2026-11-30")).toBe(false);
  });
  it("TC-SHR-009c-09 reports a dose outside every slot as Other times", () => {
    const gap = SLOTS.filter((s) => s.id !== "e");
    const evening = medicine("E", [
      step("2026-12-01", 2, "Week", {
        dosage: { times: ["18:00"], when: "Any time" },
      }),
    ]);
    const seen: string[] = [];
    const groups = buildScheduleForDate([evening], gap, "2026-12-02", (e) =>
      seen.push(e.time),
    );
    expect(seen).toEqual(["18:00"]);
    expect(groupHeading(groups[0], t)).toBe("Other times · Any time");
  });
});

describe("TC-SHR-009c-10 next dose", () => {
  // 2026-12-08 in IST: 14:30 = 09:00Z, 22:00 = 16:30Z, 03:00 = 2026-12-07T21:30Z
  const at = (utc: string) => new Date(utc);
  it("TC-SHR-009c-10 names the next slot, then tomorrow, then nothing", () => {
    expect(nextDose([metformin], SLOTS, at("2026-12-08T09:00:00Z"), t)).toBe(
      "After dinner · Metformin",
    );
    expect(nextDose([metformin], SLOTS, at("2026-12-08T16:30:00Z"), t)).toBe(
      "Tomorrow · After breakfast · Metformin",
    );
    expect(nextDose([metformin], SLOTS, at("2026-12-07T21:30:00Z"), t)).toBe(
      "After breakfast · Metformin",
    );
    expect(nextDose([], SLOTS, at("2026-12-08T09:00:00Z"), t)).toBeNull();
  });
  it("TC-SHR-009c-10 adds +N more for the other medicines in the same slot", () => {
    const night = (id: string, order: number) =>
      medicine(
        id,
        [
          step("2026-12-01", 8, "Week", {
            dosage: { times: ["21:00"], when: "After food" },
          }),
        ],
        { order },
      );
    expect(
      nextDose(
        [night("Metformin", 1), night("Glipizide", 2), night("Aspirin", 3)],
        SLOTS,
        at("2026-12-08T09:00:00Z"),
        t,
      ),
    ).toBe("After dinner · Metformin +2 more");
  });
});

describe("TC-SHR-009c-11 change labels", () => {
  it("TC-SHR-009c-11 maps the four change types", () => {
    expect(
      (["Start", "Step-up", "Step-down", "Maintain"] as const).map((c) =>
        t(changeLabelKey(c)),
      ),
    ).toEqual([
      "Starting dose",
      "Dose increased",
      "Dose decreased",
      "Same dose",
    ]);
  });
});

describe("TC-SHR-009c-12 clinic timezone", () => {
  it("TC-SHR-009c-12 today is the clinic date whatever the runner zone is", () => {
    // 19:00Z on 7 Dec is 00:30 IST on 8 Dec: a dose at 09:00 on 8 Dec is next.
    const result = nextDose(
      [metformin],
      SLOTS,
      new Date("2026-12-07T19:00:00Z"),
      t,
    );
    expect(result).toBe("After breakfast · Metformin");
  });
});

describe("TC-SHR-009c-13 invalid input", () => {
  it("TC-SHR-009c-13 throws a typed error and never defaults", () => {
    const bad = (s: MedicineStep) => () => computeStepEnd(s);
    expect(bad(step("2026-12-08", 0, "Day"))).toThrow(MedicineRuleError);
    expect(bad(step("2026-12-08", -1, "Day"))).toThrow(MedicineRuleError);
    expect(bad(step("2026-12-08", 1, "Year" as DurationPeriod))).toThrow(
      MedicineRuleError,
    );
    expect(bad(step("2026-02-30", 1, "Day"))).toThrow(MedicineRuleError);
    expect(() =>
      deriveMedicineStatus(
        medicine("x", [
          step("2026-12-01", 1, "Day"),
          step("2026-12-01", 2, "Day"),
        ]),
        TODAY,
      ),
    ).toThrow(MedicineRuleError);
    expect(() => slotForTime("25:00", SLOTS)).toThrow(MedicineRuleError);
  });
});

describe("TC-SHR-009c-14 status filter", () => {
  it("TC-SHR-009c-14 All, Ongoing, Finished (not Stopped) and Stopped", () => {
    const meds = [
      medicine("on1", [step("2026-12-08", 1, "Week")]),
      medicine("fin", [step("2026-11-01", 1, "Week")]),
      medicine("stop", [step("2026-12-01", 4, "Week")], {
        stopDate: "2026-12-05",
      }),
      medicine("on2", [step("2026-12-20", 1, "Week")]),
    ];
    const ids = (f: "ALL" | "ONGOING" | "FINISHED" | "STOPPED") =>
      filterByStatus(meds, f, TODAY).map((m) => m.id);
    expect(ids("ALL")).toHaveLength(4);
    expect(ids("ONGOING")).toEqual(["on1", "on2"]);
    expect(ids("FINISHED")).toEqual(["fin"]);
    expect(ids("STOPPED")).toEqual(["stop"]);
  });
});

describe("TC-SHR-009c-15 properties", () => {
  it("TC-SHR-009c-15 end >= start, weekly doses on the weekly day, doses inside the range", () => {
    // Small seeded generator so a failure is reproducible.
    let seed = 20261208;
    const rand = (max: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return Math.floor((seed / 4294967296) * max);
    };
    const periods: DurationPeriod[] = ["Hour", "Day", "Week", "Month"];
    const whens: WhenToTake[] = ["After food", "Any time", "Empty stomach"];
    for (let i = 0; i < 1000; i++) {
      const start = addDays("2026-01-01", rand(500));
      const weekly = rand(2) === 0 ? rand(7) : null;
      const s = step(start, 1 + rand(30), periods[rand(4)], {
        dosage: {
          times: [`${String(rand(24)).padStart(2, "0")}:00`],
          when: whens[rand(3)],
          weeklyDay: weekly,
        },
      });
      const end = computeStepEnd(s);
      expect(end >= start).toBe(true);
      const date = addDays(start, rand(70) - 5);
      const groups = buildScheduleForDate([medicine("x", [s])], SLOTS, date);
      if (groups.length) {
        expect(date >= start && date <= end).toBe(true);
        if (weekly !== null)
          expect(new Date(`${date}T00:00:00Z`).getUTCDay()).toBe(weekly);
      }
    }
  });
});

describe("TC-SHR-009c-16 step range text", () => {
  it("TC-SHR-009c-16 formats same month, other months, other years and one day", () => {
    expect(formatStepRange("2026-07-01", "2026-07-28")).toBe(
      "01 – 28 Jul 2026",
    );
    expect(formatStepRange("2026-08-26", "2026-09-22")).toBe(
      "26 Aug – 22 Sep 2026",
    );
    expect(formatStepRange("2026-12-28", "2027-01-24")).toBe(
      "28 Dec 2026 – 24 Jan 2027",
    );
    expect(formatStepRange("2026-11-14", "2026-11-14")).toBe("14 Nov 2026");
  });
});

describe("TC-SHR-009c-LBL labels", () => {
  it("TC-SHR-009c-LBL every MEDICINE_ key exists in both catalogues", () => {
    const keys = Object.keys(UI_LABEL).filter((k) => k.startsWith("MEDICINE_"));
    expect(keys.length).toBeGreaterThanOrEqual(35);
    for (const key of keys)
      expect(
        (labelsJson as Record<string, { value: string }>)[key]?.value,
      ).toBe(UI_LABEL[key as keyof typeof UI_LABEL]);
  });
});
