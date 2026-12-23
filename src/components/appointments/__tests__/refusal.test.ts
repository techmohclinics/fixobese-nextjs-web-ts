import { describe, expect, it } from "vitest";
import { refusalText } from "@/components/appointments/refusal";
import { UI_LABEL } from "@/constants/uiLabels";
import type { LabelTranslator } from "@/types";

const getUiLabel = ((key: string) =>
  (UI_LABEL as Record<string, string>)[key]) as unknown as LabelTranslator;

describe("guide v5 W9 slot refusals", () => {
  const text = (reason?: string) =>
    refusalText(
      { code: "slot_taken", details: reason ? { reason } : {} },
      getUiLabel,
    );

  it("TC-ADM-063-10 a slot refusal says why when the ERP gives the reason, and keeps the plain message otherwise", () => {
    expect(text("blocked")).toMatch(/blocked/);
    expect(text("closed")).toMatch(/closed/);
    expect(text("past")).toMatch(/passed/);
    expect(text("mode")).toMatch(/mode/);
    for (const plain of [undefined, "booked", "unknown", "other"])
      expect(text(plain)).toBe("That slot was just taken — pick another time");
  });
});

describe("guide v5 workout plan refusals", () => {
  it("TC-ADM-086-20 a plan that is not running or already ended says so", () => {
    expect(refusalText({ code: "workout_plan_not_running" }, getUiLabel)).toBe(
      "Only a plan that is running today can be ended or extended.",
    );
    expect(refusalText({ code: "workout_plan_ended" }, getUiLabel)).toBe(
      "This plan has already ended.",
    );
  });
});
