import { describe, expect, it } from "vitest";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import type { LabelTranslator, UiLabels } from "@/types";
import labelsJson from "../../../../public/ui-labels-en.json";
import {
  bandFor,
  deriveOnboardingStatus,
  formatAgo,
  formatClinicDate,
  formatIdentityLine,
  formatNextVisit,
  formatScore,
  formatVisitWhen,
  onboardingBadgeText,
  roleLabelKey,
} from "@/lib/patient";
import { UI_LABEL } from "@/constants/uiLabels";

const labels = labelsJson as unknown as UiLabels;
const t = ((key: never, values?: never) =>
  getUiLabelValue(labels, key, values as never)) as unknown as LabelTranslator;
const NOW = new Date("2026-12-08T04:30:00Z"); // 10:00 IST on 8 Dec 2026

describe("TC-SHR-013-01 onboarding status", () => {
  it("TC-SHR-013-01 derives awaiting patient, pending clinic and complete", () => {
    const status = (steps: number[]) => deriveOnboardingStatus(steps);
    expect(status([])).toMatchObject({ status: "AWAITING_PATIENT", done: 0 });
    expect(status([1, 2, 3])).toMatchObject({
      status: "AWAITING_PATIENT",
      done: 3,
      tone: "neutral",
    });
    expect(status([1, 2, 3, 4, 5])).toMatchObject({
      status: "PENDING_CLINIC",
      tone: "warning",
    });
    expect(status([1, 2, 3, 4, 5, 6])).toMatchObject({
      status: "PENDING_CLINIC",
    });
    expect(status([1, 2, 3, 4, 5, 6, 7])).toMatchObject({
      status: "COMPLETE",
      tone: "success",
    });
    expect(onboardingBadgeText(status([1, 2, 3]), t)).toBe(
      "Awaiting patient (3/5)",
    );
    expect(onboardingBadgeText(status([1, 2, 3, 4, 5]), t)).toBe(
      "Pending clinic · 6–7",
    );
    expect(onboardingBadgeText(status([1, 2, 3, 4, 5, 6, 7]), t)).toBe(
      "Onboarding complete",
    );
  });
});

describe("TC-SHR-013-02 score bands", () => {
  it("TC-SHR-013-02 maps the band edges", () => {
    const edges: [number, string][] = [
      [0, "MINIMAL"],
      [15, "MINIMAL"],
      [16, "LOW"],
      [30, "LOW"],
      [31, "MODERATE"],
      [50, "MODERATE"],
      [51, "HIGH"],
      [70, "HIGH"],
      [71, "VERY_HIGH"],
      [100, "VERY_HIGH"],
    ];
    for (const [percent, band] of edges) expect(bandFor(percent)).toBe(band);
  });

  it("TC-SHR-013-03 rejects out-of-range, fractional and NaN scores", () => {
    for (const bad of [-1, 101, 49.5, Number.NaN])
      expect(() => bandFor(bad)).toThrow("invalid_score");
  });
});

describe("TC-SHR-013-04 score text", () => {
  it("TC-SHR-013-04 shows a dash until steps 1-5 are complete, never 0%", () => {
    expect(formatScore(40, false, t)).toBe("—");
    expect(formatScore(0, false, t)).toBe("—");
    expect(formatScore(null, true, t)).toBe("—");
    expect(formatScore(57, true, t)).toBe("57% High");
  });
});

describe("TC-SHR-013-05 visit time", () => {
  it("TC-SHR-013-05 says Today, or weekday day month without a leading zero", () => {
    expect(formatVisitWhen("2026-12-08T04:00:00Z", NOW, t)).toBe(
      "Today · 09:30",
    );
    expect(formatVisitWhen("2026-12-12T08:35:00Z", NOW, t)).toBe(
      "Sat 12 Dec · 14:05",
    );
    expect(formatVisitWhen("2026-12-08T18:30:00Z", NOW, t)).toBe(
      "Wed 9 Dec · 00:00",
    );
  });
});

describe("TC-SHR-013-06 next visit", () => {
  it("TC-SHR-013-06 formats date, time and mode, or a dash", () => {
    expect(
      formatNextVisit({ at: "2027-01-05T02:30:00Z", mode: "in_person" }, t),
    ).toBe("05 Jan · 08:00 · In-person");
    expect(
      formatNextVisit({ at: "2026-12-12T08:35:00Z", mode: "online" }, t),
    ).toBe("12 Dec · 14:05 · Online");
    expect(formatNextVisit(null, t)).toBe("—");
  });
});

describe("TC-SHR-013-07 identity line", () => {
  it("TC-SHR-013-07 builds the line and leaves out an unknown sex", () => {
    const base = { id: "FXO-0042", age: 34, clinic: "Clinic A · Surat" };
    expect(formatIdentityLine({ ...base, sex: "F" }, t)).toBe(
      "FXO-0042 · F · 34 yrs · Clinic A · Surat",
    );
    expect(formatIdentityLine({ ...base, age: 7, sex: "M" }, t)).toContain(
      "· M · 7 yrs",
    );
    const none = formatIdentityLine({ ...base, sex: null }, t);
    expect(none).toBe("FXO-0042 · 34 yrs · Clinic A · Surat");
    expect(none).not.toMatch(/undefined|· ·/);
  });
});

describe("TC-SHR-013-08 clinic timezone", () => {
  it("TC-SHR-013-08 uses the clinic date whatever the runner's zone is", () => {
    // 19:00Z on 7 Dec is 00:30 IST on 8 Dec; 18:30Z on 31 Dec rolls into 1 Jan.
    expect(formatClinicDate("2026-12-07T19:00:00Z")).toBe("08 Dec");
    expect(formatClinicDate("2026-12-31T18:30:00Z")).toBe("01 Jan");
    expect(formatClinicDate("2026-12-07T19:00:00Z", "America/New_York")).toBe(
      "07 Dec",
    );
  });
});

describe("TC-SHR-013-09 role names", () => {
  it("TC-SHR-013-09 maps the four roles to catalogue keys and rejects others", () => {
    expect(
      (
        [
          "COUNSELLOR",
          "ENDOCRINOLOGIST",
          "DIETITIAN",
          "PERSONAL_TRAINER",
        ] as const
      ).map((role) => t(roleLabelKey(role))),
    ).toEqual([
      "Counsellor",
      "Endocrinologist",
      "Dietitian",
      "Personal trainer",
    ]);
    expect(() => roleLabelKey("GYM_COACH")).toThrow();
    expect(() => roleLabelKey("NUTRITIONIST")).toThrow();
  });
});

describe("TC-SHR-013-10 relative time", () => {
  it("TC-SHR-013-10 picks the unit", () => {
    const ago = (seconds: number) =>
      formatAgo(new Date(NOW.getTime() - seconds * 1000), NOW, t);
    expect(ago(20)).toBe("Just now");
    expect(ago(5 * 60)).toBe("5 min ago");
    expect(ago(3 * 3600)).toBe("3 h ago");
    expect(ago(2 * 86400)).toBe("2 days ago");
    expect(ago(15 * 86400)).toBe("2 weeks ago");
    expect(ago(8 * 86400)).toBe("1 week ago");
    expect(ago(86400)).toBe("1 day ago");
  });
});

describe("TC-SHR-013-LBL labels", () => {
  it("TC-SHR-013-LBL every PATIENT_ key of the task exists in both catalogues", () => {
    const keys = Object.keys(UI_LABEL).filter((k) => k.startsWith("PATIENT_"));
    expect(keys.length).toBeGreaterThanOrEqual(26);
    for (const key of keys)
      expect(
        (labelsJson as Record<string, { value: string }>)[key]?.value,
      ).toBe(UI_LABEL[key as keyof typeof UI_LABEL]);
  });
});
