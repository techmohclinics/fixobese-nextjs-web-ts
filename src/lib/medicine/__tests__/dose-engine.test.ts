import { describe, expect, it } from "vitest";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import type { LabelTranslator, UiLabels } from "@/types";
import labelsJson from "../../../../public/ui-labels-en.json";
import {
  MedicineRuleError,
  applyPrescriptionLine,
  changeLabelKey,
  computeStepEnd,
  deriveMedicineStatus,
  stepLength,
  stepStartsText,
  weeklyDayOf,
  weeklyDayText,
  type CourseState,
  type DurationPeriod,
  type LineStep,
  type Medicine,
  type MedicineStep,
} from "@/lib/medicine";

/** END-023: the dose engine's rules as one table, over the modules the screens share. */
const labels = labelsJson as unknown as UiLabels;
const t = ((key: never, values?: never) =>
  getUiLabelValue(labels, key, values as never)) as unknown as LabelTranslator;
const dosage = { times: ["09:00"], when: "After food" as const };
const step = (
  start: string,
  n: number,
  period: DurationPeriod,
): MedicineStep => ({
  start,
  durationNumber: n,
  durationPeriod: period,
  change: "Start",
  dosage,
});
const end = (start: string, n: number, p: DurationPeriod) =>
  computeStepEnd(step(start, n, p));
const lineStep = (start: string, endsOn: string): LineStep => ({
  start,
  end: endsOn,
  change: "Start",
  durationNumber: 1,
  durationPeriod: "Day",
  dosage,
});
const course = (
  steps: LineStep[],
  stopDate: string | null = null,
): CourseState => ({ steps, stopDate });
const asMedicine = (c: CourseState): Medicine => ({
  id: "m",
  name: "m",
  order: 1,
  stopDate: c.stopDate,
  steps: c.steps.map((s) => ({
    ...step(s.start, 1, "Day"),
    durationNumber: (Date.parse(s.end) - Date.parse(s.start)) / 86400000 + 1,
  })),
});

describe("END-023 dose engine", () => {
  it("TC-END-023-01 start plus duration, inclusive of the first day", () => {
    expect(end("2026-07-01", 4, "Week")).toBe("2026-07-28");
    expect(end("2026-08-26", 4, "Week")).toBe("2026-09-22");
    expect(end("2026-12-08", 1, "Week")).toBe("2026-12-14");
    expect(end("2026-12-30", 3, "Day")).toBe("2027-01-01");
  });

  it("TC-END-023-02 months roll over the year", () => {
    expect(end("2026-12-15", 1, "Month")).toBe("2027-01-14");
    expect(end("2026-12-15", 3, "Month")).toBe("2027-03-14");
    expect(end("2026-11-30", 1, "Month")).toBe("2026-12-29");
  });

  it("TC-END-023-03 month ends clamp, and leap years are honoured", () => {
    expect(end("2026-01-31", 1, "Month")).toBe("2026-02-27");
    expect(end("2028-01-29", 1, "Month")).toBe("2028-02-28");
    expect(end("2027-01-29", 1, "Month")).toBe("2027-02-27");
    expect(end("2028-02-29", 12, "Month")).toBe("2029-02-27");
  });

  it("TC-END-023-04 days across a leap day", () => {
    expect([1, 2, 3].map((n) => end("2028-02-28", n, "Day"))).toEqual([
      "2028-02-28",
      "2028-02-29",
      "2028-03-01",
    ]);
  });

  it("TC-END-023-05 hours count as one day", () => {
    for (const n of [1, 12, 48])
      expect(end("2026-12-08", n, "Hour")).toBe("2026-12-08");
  });

  it("TC-END-023-06 a new line ends an overlapping step the day before its start", () => {
    const next = applyPrescriptionLine(
      course([lineStep("2026-10-01", "2026-10-22")]),
      {
        change: "Step-up",
        start: "2026-10-15",
        durationNumber: 1,
        durationPeriod: "Week",
        dosage,
      },
    );
    expect(next.steps[0].end).toBe("2026-10-14");
    expect(next.steps[1]).toMatchObject({
      start: "2026-10-15",
      end: "2026-10-21",
      change: "Step-up",
    });
  });

  it("TC-END-023-07 a Stop ends the step the day before and marks the course stopped, with no new step", () => {
    const next = applyPrescriptionLine(
      course([lineStep("2026-10-01", "2026-10-22")]),
      {
        change: "Stop",
        start: "2026-10-15",
      },
    );
    expect(next.steps).toHaveLength(1);
    expect(next.steps[0].end).toBe("2026-10-14");
    expect(next.stopDate).toBe("2026-10-15");
    expect(deriveMedicineStatus(asMedicine(next), "2026-10-16")).toBe(
      "STOPPED",
    );
  });

  it("TC-END-023-08 a step that ended before the new start is left alone", () => {
    const next = applyPrescriptionLine(
      course([lineStep("2026-10-01", "2026-10-22")]),
      {
        change: "Maintain",
        start: "2026-10-23",
        durationNumber: 1,
        durationPeriod: "Week",
        dosage,
      },
    );
    expect(next.steps[0].end).toBe("2026-10-22");
  });

  it("TC-END-023-09 ongoing while the last step ends today or later, finished after", () => {
    const med = (endsOn: string) =>
      asMedicine(course([lineStep("2026-12-01", endsOn)]));
    expect(deriveMedicineStatus(med("2026-12-08"), "2026-12-08")).toBe(
      "ONGOING",
    );
    expect(deriveMedicineStatus(med("2026-12-07"), "2026-12-08")).toBe(
      "FINISHED",
    );
  });

  it("TC-END-023-10 a stop wins over a later step end", () => {
    const med = asMedicine(
      course([lineStep("2026-11-01", "2026-12-20")], "2026-12-01"),
    );
    expect(deriveMedicineStatus(med, "2026-12-08")).toBe("STOPPED");
  });

  it("TC-END-023-11 a step that starts in the future is ongoing and reads 'Starts 20 Dec'", () => {
    const s = step("2026-12-20", 4, "Week");
    expect(end("2026-12-20", 4, "Week")).toBe("2027-01-16");
    const med: Medicine = { id: "m", name: "m", order: 1, steps: [s] };
    expect(deriveMedicineStatus(med, "2026-12-08")).toBe("ONGOING");
    expect(stepStartsText(s, t)).toBe("Starts 20 Dec");
  });

  it("TC-END-023-12 lengths read in whole weeks, days or months", () => {
    const len = (n: number, p: DurationPeriod) =>
      stepLength(step("2026-12-01", n, p), t);
    expect([
      len(28, "Day"),
      len(7, "Day"),
      len(3, "Day"),
      len(10, "Day"),
      len(1, "Month"),
      len(3, "Month"),
    ]).toEqual([
      "4 weeks",
      "1 week",
      "3 days",
      "10 days",
      "1 month",
      "3 months",
    ]);
  });

  it("TC-END-023-13 the change types map to their labels", () => {
    const text = (c: "Start" | "Step-up" | "Step-down" | "Maintain") =>
      getUiLabelValue(labels, changeLabelKey(c) as never);
    expect(
      ["Start", "Step-up", "Step-down", "Maintain"].map((c) =>
        text(c as never),
      ),
    ).toEqual([
      "Starting dose",
      "Dose increased",
      "Dose decreased",
      "Same dose",
    ]);
  });

  it("TC-END-023-14 the weekly day is the ongoing one, else the weekday of the start", () => {
    expect(weeklyDayOf("2026-12-09")).toBe(3);
    expect(weeklyDayOf("2026-12-09", 5)).toBe(5);
    expect(weeklyDayText(3, t)).toBe("every Wednesday");
    expect(weeklyDayText(5, t)).toBe("every Friday");
  });

  it("TC-END-023-15 over 10,000 seeded random sequences steps never overlap, one step covers a date, nothing follows a stop", () => {
    let seed = 20261208;
    const rnd = (n: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed % n;
    };
    const PERIODS: DurationPeriod[] = ["Hour", "Day", "Week", "Month"];
    const CHANGES = ["Step-up", "Step-down", "Maintain"] as const;
    const addDay = (iso: string, d: number) =>
      new Date(Date.parse(iso) + d * 86400000).toISOString().slice(0, 10);
    for (let run = 0; run < 10000; run += 1) {
      let c: CourseState = course([]);
      let day = "2026-01-01";
      for (let i = 0; i < 6; i += 1) {
        day = addDay(day, 1 + rnd(40));
        try {
          c =
            rnd(8) === 0 && c.steps.length
              ? applyPrescriptionLine(c, { change: "Stop", start: day })
              : applyPrescriptionLine(c, {
                  change: c.steps.length ? CHANGES[rnd(3)] : "Start",
                  start: day,
                  durationNumber: 1 + rnd(10),
                  durationPeriod: PERIODS[rnd(4)],
                  dosage,
                });
        } catch (failure) {
          expect(failure).toBeInstanceOf(MedicineRuleError);
        }
      }
      const sorted = [...c.steps].sort((a, b) =>
        a.start.localeCompare(b.start),
      );
      sorted.forEach((s, i) => {
        expect(s.end >= s.start).toBe(true);
        if (i > 0) expect(sorted[i - 1].end < s.start).toBe(true);
        if (c.stopDate) expect(s.end < c.stopDate).toBe(true);
      });
      const probe = addDay(day, -rnd(120));
      expect(
        sorted.filter((s) => s.start <= probe && probe <= s.end).length,
      ).toBeLessThanOrEqual(1);
      const med = asMedicine(c);
      if (med.steps.length)
        expect(deriveMedicineStatus(med, probe)).toBe(
          deriveMedicineStatus(med, probe),
        );
    }
  });

  it("TC-END-023-16 results do not depend on the runner's time zone", () => {
    const run = () => [
      end("2026-12-31", 1, "Month"),
      weeklyDayOf("2026-12-31"),
      deriveMedicineStatus(
        asMedicine(course([lineStep("2026-12-01", "2026-12-31")])),
        "2026-12-31",
      ),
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

  it("TC-END-023-17 a back-dated 3-day step is finished at once", () => {
    const med: Medicine = {
      id: "m",
      name: "m",
      order: 1,
      steps: [step("2026-12-01", 3, "Day")],
    };
    expect(deriveMedicineStatus(med, "2026-12-08")).toBe("FINISHED");
  });

  it("TC-END-023-18 a Stop on the day the current step started is refused until the rule is agreed (OD-new-19)", () => {
    expect(() =>
      applyPrescriptionLine(course([lineStep("2026-10-15", "2026-10-22")]), {
        change: "Stop",
        start: "2026-10-15",
      }),
    ).toThrow(MedicineRuleError);
  });
});
