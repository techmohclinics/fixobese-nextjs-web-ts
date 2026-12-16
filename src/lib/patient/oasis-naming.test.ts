import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { oasisNaming } from "@/lib/patient/oasis-naming";
import { UI_LABEL } from "@/constants/uiLabels";

const label = (key: string) => (UI_LABEL as Record<string, string>)[key];

describe("ADM-027 onboarding naming reference", () => {
  it("TC-ADM-027-01 sections 1 to 7 give keys; 0, 8 and a fraction throw", () => {
    for (let n = 1; n <= 7; n += 1) {
      const k = oasisNaming(n);
      expect(
        [k.section, k.domain, k.tab].every((x) => label(x) !== undefined),
      ).toBe(true);
    }
    for (const bad of [0, 8, -1, 1.5, Number.NaN])
      expect(() => oasisNaming(bad)).toThrow(RangeError);
  });

  it("TC-ADM-027-02 the section, domain and tab names read exactly as the FRD says", () => {
    const rows = [1, 2, 3, 4, 5, 6, 7].map((n) => {
      const k = oasisNaming(n);
      return [label(k.section), label(k.domain), label(k.tab)];
    });
    expect(rows).toEqual([
      ["About you", "Body measurements & weight history", "1 About you"],
      ["Your health", "Obesity-related health conditions", "2 Your health"],
      [
        "Daily habits",
        "Physical function, lifestyle & eating behaviours",
        "3 Daily habits",
      ],
      [
        "How you're feeling",
        "Mental health & motivation",
        "4 How you're feeling",
      ],
      ["Daily life", "Quality of life impact", "5 Daily life"],
      ["Clinic only", "Body composition (Fittr report)", "6 Body composition"],
      ["Clinic only", "Metabolic lab results", "7 Lab results"],
    ]);
  });

  it("TC-ADM-027-03 the module holds label keys only, no user-visible text", () => {
    const source = readFileSync(
      join(process.cwd(), "src/lib/patient/oasis-naming.ts"),
      "utf8",
    );
    const strings = [...source.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(
      strings.filter(
        (s) =>
          !/^ADMIN_OASIS_S\d_[A-Z_]+$/.test(s) &&
          !s.startsWith("@/") &&
          !s.startsWith("Unknown"),
      ),
    ).toEqual([]);
  });

  it("TC-ADM-027-04 no value of these keys is repeated under a second key, and none repeats a shared-card domain label", () => {
    const keys = Object.keys(UI_LABEL).filter((k) =>
      /^ADMIN_OASIS_S\d_(SECTION_NAME|DOMAIN_NAME|TAB)$/.test(k),
    );
    const values = keys.map(label);
    expect(new Set(values).size).toBe(values.length);
    const shared = Object.keys(UI_LABEL)
      .filter(
        (k) => k.startsWith("PATIENT_OASIS_DOMAIN_") && k.endsWith("_LABEL"),
      )
      .map(label);
    expect(values.filter((v) => shared.includes(v))).toEqual([]);
  });

  it("TC-ADM-027-05 none of these names uses Nutritionist, Gym coach or Gym trainer", () => {
    const keys = Object.keys(UI_LABEL).filter((k) =>
      /^ADMIN_OASIS_S\d_(SECTION_NAME|DOMAIN_NAME|TAB)$/.test(k),
    );
    for (const k of keys)
      expect(label(k)).not.toMatch(/nutritionist|gym coach|gym trainer/i);
  });
});
