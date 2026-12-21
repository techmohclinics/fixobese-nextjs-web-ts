import { describe, expect, it } from "vitest";
import { UI_LABEL } from "@/constants/uiLabels";
import { validateRows, type ValidationRow } from "@/lib/prescribing/validate";

const t = ((key: string, args?: Record<string, string>) =>
  (UI_LABEL as Record<string, string>)[key].replace(
    /\{(\w+)\}/g,
    (_, name: string) => args?.[name] ?? "",
  )) as never;
const row = (over: Partial<ValidationRow> = {}): ValidationRow => ({
  medication: "Semaglutide",
  dosage: "Once weekly",
  duration: "4 Week",
  whenToTake: "Any time",
  change: "Start",
  weeklyDay: "Monday",
  stopReason: "",
  stopReasonOther: "",
  ...over,
});
const context = (over: Record<string, string[]> = {}) => ({
  ongoing: new Set(over.ongoing ?? []),
  activeMedicines: new Set(
    over.active ?? ["Semaglutide", "Tirzepatide", "Metformin"],
  ),
  weeklyDosages: new Set(over.weekly ?? ["Once weekly"]),
});
const messages = (rows: ValidationRow[], ctx = context()) =>
  validateRows(rows, ctx).map((i) => [i.key, i.text(t)]);

describe("END-017 prescription rules", () => {
  it("TC-END-017-01 a row missing a medication, dosage or duration gets the FRD message once, on its first empty cell", () => {
    expect(messages([row({ medication: "", dosage: "" })])).toEqual([
      ["rows.0.medication", "Each row needs a medication, dosage and duration"],
    ]);
    expect(messages([row({ duration: "" })])).toEqual([
      ["rows.0.duration", "Each row needs a medication, dosage and duration"],
    ]);
  });

  it("TC-END-017-03 the same medicine on two rows flags both rows", () => {
    expect(
      messages([
        row({ medication: "Metformin" }),
        row({ medication: "Metformin" }),
      ]),
    ).toEqual([
      ["rows.0.medication", "Metformin appears on more than one row."],
      ["rows.1.medication", "Metformin appears on more than one row."],
    ]);
  });

  it("TC-END-017-04 Start for a medicine that is already ongoing says to use Maintain, Step-up or Step-down", () => {
    expect(messages([row()], context({ ongoing: ["Semaglutide"] }))).toEqual([
      [
        "rows.0.changeType",
        "Semaglutide is already ongoing — use Maintain, Step-up or Step-down",
      ],
    ]);
  });

  it("TC-END-017-05 Step-up, Maintain and Step-down with no ongoing course all say to use Start", () => {
    for (const change of ["Step-up", "Maintain", "Step-down"])
      expect(messages([row({ medication: "Tirzepatide", change })])).toEqual([
        ["rows.0.changeType", "Tirzepatide has no ongoing course — use Start"],
      ]);
  });

  it("TC-END-017-06 Stop needs an ongoing course and a reason (and the words when the reason is Other)", () => {
    expect(messages([row({ change: "Stop" })])).toEqual([
      ["rows.0.changeType", "Stop needs an ongoing course of Semaglutide."],
    ]);
    const ongoing = context({ ongoing: ["Semaglutide"] });
    expect(messages([row({ change: "Stop" })], ongoing)).toEqual([
      ["rows.0.stopReason", "Choose a reason for stopping Semaglutide."],
    ]);
    expect(
      messages([row({ change: "Stop", stopReason: "Other" })], ongoing),
    ).toHaveLength(1);
    expect(
      messages([row({ change: "Stop", stopReason: "Side effects" })], ongoing),
    ).toEqual([]);
  });

  it("TC-END-017-07 a medication that is no longer on the active list is refused as inactive", () => {
    expect(messages([row({ medication: "Orlistat" })], context())).toEqual([
      [
        "rows.0.medication",
        "Medication Orlistat is inactive and can't be prescribed.",
      ],
    ]);
  });

  it("TC-END-017-08 a weekly dosage without a weekly day, and a row without When to take or Change, each get a field error", () => {
    expect(messages([row({ weeklyDay: "" })]).map(([k]) => k)).toEqual([
      "rows.0.weeklyDay",
    ]);
    expect(messages([row({ whenToTake: "" })]).map(([k]) => k)).toEqual([
      "rows.0.whenToTake",
    ]);
    expect(messages([row({ change: "" })])).toEqual([
      ["rows.0.changeType", "Choose a change type for Semaglutide."],
    ]);
  });

  it("TC-END-017-13 a medicine whose course has finished is not ongoing, so Start is allowed", () => {
    // `ongoing` holds only ONGOING courses; a finished one is absent.
    expect(messages([row()], context({ ongoing: [] }))).toEqual([]);
  });

  it("TC-END-017-LBL the new messages come from the label catalogue with no hard-coded text", () => {
    for (const key of [
      "ENDO_PRESCRIBE_ROW_INCOMPLETE_ERROR",
      "ENDO_PRESCRIBE_DUPLICATE_MEDICINE_ERROR",
      "ENDO_PRESCRIBE_START_ON_ONGOING_ERROR",
      "ENDO_PRESCRIBE_NO_ONGOING_ERROR",
      "ENDO_PRESCRIBE_STOP_NO_ONGOING_ERROR",
      "ENDO_PRESCRIBE_STOP_REASON_REQUIRED_ERROR",
      "ENDO_PRESCRIBE_INACTIVE_MEDICINE_ERROR",
      "ENDO_PRESCRIBE_CHANGE_REQUIRED_ERROR",
    ])
      expect(UI_LABEL, key).toHaveProperty(key);
  });
});
