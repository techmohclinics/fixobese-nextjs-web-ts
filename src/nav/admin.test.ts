import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { adminNav } from "@/nav/admin";
import { getNavigation, routeAccessFor } from "@/nav";
import { UI_LABEL } from "@/constants/uiLabels";
import { toSections } from "@/lib/portal-nav";

const ALL = [...new Set(adminNav.flatMap((i) => i.capability ?? []))];
const shape = (caps: string[]) =>
  toSections(getNavigation("admin", caps)).map((s) =>
    s.type === "item" ? [s.item.id] : [s.groupKey, ...s.items.map((i) => i.id)],
  );

describe("ADM-005 capability-driven Admin menu", () => {
  it("TC-ADM-005-01 a user with every capability sees every item in the agreed order", () => {
    expect(shape(ALL)).toEqual([
      ["today"],
      [
        "SHELL_NAV_GROUP_PATIENTS",
        "patients",
        "counselling-sessions",
        "diet-gaps",
        "patient-requests",
        "gym-trainer-requests",
      ],
      [
        "SHELL_NAV_GROUP_SCHEDULING",
        "appointments",
        "online-visit-links",
        "practitioner-schedules",
        "gym-coaches",
      ],
      [
        "SHELL_NAV_GROUP_CLINIC",
        "reminders-content",
        "flags",
        "activity-settings",
        "medication-settings",
        "clinic-details",
        "packages",
        "diet-templates",
        "exercise-masters",
        "medicine-slots",
        "masters-prescriptions",
      ],
    ]);
  });

  it("TC-ADM-005-02 there are no Super-admin screens: the Super-admin works in the ERP's own portal", () => {
    const ids = adminNav.map((i) => i.id);
    expect(ids).not.toContain("staff-clinics");
    expect(ids).not.toContain("privacy-consent");
    expect(routeAccessFor("/staff-clinics", ["admin"], ALL).exists).toBe(false);
  });

  it("TC-ADM-005-03 a route whose capability is missing is not allowed; with it, it is; an unknown path is not found", () => {
    const without = ALL.filter((c) => c !== "appointment.view");
    expect(routeAccessFor("/appointments", ["admin"], without)).toEqual({
      exists: true,
      allowed: false,
    });
    expect(
      routeAccessFor("/appointments/APT-1", ["admin"], without).allowed,
    ).toBe(false);
    expect(
      routeAccessFor("/appointments", ["admin"], ["appointment.view"]).allowed,
    ).toBe(true);
    expect(routeAccessFor("/nothing-here", ["admin"], ALL)).toEqual({
      exists: false,
      allowed: false,
    });
    // No capabilities at all (fail closed): only items that need none are open.
    expect(getNavigation("admin").map((i) => i.id)).toEqual([
      "today",
      "reminders-content",
      "clinic-details",
    ]);
  });

  it("TC-ADM-005-04 a group with no visible item is not drawn", () => {
    expect(shape(["masters.medications"])).toEqual([
      ["today"],
      [
        "SHELL_NAV_GROUP_CLINIC",
        "reminders-content",
        "clinic-details",
        "masters-prescriptions",
      ],
    ]);
    expect(shape([]).flat()).not.toContain("SHELL_NAV_GROUP_PATIENTS");
  });

  it("TC-ADM-005-05 the menu follows a changed capability list without signing out", () => {
    const before = getNavigation("admin", ["patient.view"]).map((i) => i.id);
    const after = getNavigation("admin", [
      "patient.view",
      "trainer.assign",
    ]).map((i) => i.id);
    expect(before).not.toContain("gym-coaches");
    expect(after).toContain("gym-coaches");
  });

  it("TC-ADM-005-06 'Gym coaches' reads 'Personal trainers' and lives at /personal-trainers", () => {
    expect(UI_LABEL.SHELL_NAV_GYM_COACHES).toBe("Personal trainers");
    const item = adminNav.find((i) => i.id === "gym-coaches");
    expect(item?.labelKey).toBe("SHELL_NAV_GYM_COACHES");
    expect(item?.href).toBe("/personal-trainers");
  });

  it("TC-ADM-005-07 no menu or guard compares a role name", () => {
    const files = [
      "src/nav/admin.ts",
      "src/nav/index.ts",
      "src/lib/portal-nav.ts",
      "src/lib/auth/route-access.ts",
      "src/components/shell/route-gate.tsx",
      "src/app/(portal)/[...slug]/page.tsx",
    ];
    for (const file of files) {
      const source = readFileSync(join(process.cwd(), file), "utf8");
      expect(source, file).not.toMatch(
        /FX [A-Z][a-z]+|business[ _-]?admin|clinic[ _-]?admin|\.roles\b|role\s*===/i,
      );
    }
  });
});
