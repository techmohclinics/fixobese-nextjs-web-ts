import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { endocrinologistNav } from "@/nav/endocrinologist";
import { buildBreadcrumb, findActiveItem, toSections } from "@/lib/portal-nav";

describe("END-001 endocrinologist navigation", () => {
  it("TC-END-001-04 groups and items are in the agreed order", () => {
    const sections = toSections(endocrinologistNav);
    expect(
      sections.map((s) =>
        s.type === "item"
          ? [s.item.id]
          : [s.groupKey, ...s.items.map((i) => i.id)],
      ),
    ).toEqual([
      ["my-patients"],
      [
        "SHELL_NAV_GROUP_CLINICAL",
        "consultations",
        "prescribe",
        "wellbeing-flags",
        "referrals",
      ],
      [
        "SHELL_NAV_GROUP_MASTERS",
        "medications",
        "dosage-forms",
        "prescription-dosage",
        "prescription-duration",
        "lab-tests",
      ],
    ]);
  });

  it("TC-END-001-05 patient details keep My Patients active; Prescribe highlights its own item", () => {
    expect(
      findActiveItem(endocrinologistNav, "/endocrinologist/patients/FXO-0012")
        ?.id,
    ).toBe("my-patients");
    expect(
      findActiveItem(endocrinologistNav, "/endocrinologist/prescribe")?.id,
    ).toBe("prescribe");
  });

  it("TC-END-001-06 breadcrumbs: group / screen, and My Patients / Patient details", () => {
    expect(
      buildBreadcrumb(endocrinologistNav, "/endocrinologist/prescribe"),
    ).toEqual({
      groupKey: "SHELL_NAV_GROUP_CLINICAL",
      screenKey: "SHELL_NAV_PRESCRIBE",
    });
    expect(
      buildBreadcrumb(endocrinologistNav, "/endocrinologist/lab-tests"),
    ).toEqual({
      groupKey: "SHELL_NAV_GROUP_MASTERS",
      screenKey: "SHELL_NAV_LAB_TESTS",
    });
    expect(
      buildBreadcrumb(endocrinologistNav, "/endocrinologist/patients/FXO-0012"),
    ).toEqual({
      groupKey: "SHELL_NAV_MY_PATIENTS",
      screenKey: "ENDO_BREADCRUMB_PATIENT_DETAILS",
    });
    expect(buildBreadcrumb(endocrinologistNav, "/endocrinologist")).toEqual({
      groupKey: undefined,
      screenKey: "SHELL_NAV_MY_PATIENTS",
    });
  });

  it("TC-END-001-10 Admin screens are not in this portal's menu or route table", () => {
    expect(
      endocrinologistNav.some((item) => item.href.includes("practitioners")),
    ).toBe(false);
    expect(
      existsSync(join(process.cwd(), "src/app/endocrinologist/practitioners")),
    ).toBe(false);
  });
});
