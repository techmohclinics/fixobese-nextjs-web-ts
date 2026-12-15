import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { adminNav } from "@/nav/admin";
import { getNavigation } from "@/nav";
import { UI_LABEL } from "@/constants/uiLabels";
import { routeAccess, toSections } from "@/lib/portal-nav";

const ALL = [...new Set(adminNav.flatMap((i) => i.capability ?? []))];
const CLINIC_ADMIN = ALL.filter(
  (c) => c !== "masters.staff_clinics" && c !== "settings.privacy",
);
const shape = (caps: string[]) =>
  toSections(getNavigation("admin", caps)).map((s) =>
    s.type === "item" ? [s.item.id] : [s.groupKey, ...s.items.map((i) => i.id)],
  );

describe("ADM-005 capability-driven Admin menu", () => {
  it("TC-ADM-005-01 a user with every capability sees every item, Administration last, in order", () => {
    expect(shape(ALL)).toEqual([
      ["today"],
      [
        "SHELL_NAV_GROUP_PATIENTS",
        "patients",
        "counselling-sessions",
        "diet-gaps",
        "patient-requests",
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
        "masters-prescriptions",
      ],
      ["ADMIN_NAV_GROUP_ADMINISTRATION", "staff-clinics", "privacy-consent"],
    ]);
  });

  it("TC-ADM-005-02 without the Super-admin capabilities those items are absent and their routes are forbidden", () => {
    const ids = getNavigation("admin", CLINIC_ADMIN).map((i) => i.id);
    expect(ids).not.toContain("staff-clinics");
    expect(ids).not.toContain("privacy-consent");
    for (const path of ["/admin/staff-clinics", "/admin/privacy-consent"]) {
      const access = routeAccess(adminNav, path, CLINIC_ADMIN);
      expect(access.item).not.toBeNull();
      expect(access.allowed).toBe(false);
    }
  });

  it("TC-ADM-005-03 a route whose capability is missing is not allowed; with it, it is; an unknown path has no item", () => {
    const without = ALL.filter((c) => c !== "patient.view");
    expect(routeAccess(adminNav, "/admin/patients", without).allowed).toBe(
      false,
    );
    expect(
      routeAccess(adminNav, "/admin/patients/FXO-1", without).allowed,
    ).toBe(false);
    expect(
      routeAccess(adminNav, "/admin/patients", ["patient.view"]).allowed,
    ).toBe(true);
    // An unknown path falls under the home item (no capability); the catch-all page then answers 404.
    expect(routeAccess(adminNav, "/admin/nothing-here", []).item?.id).toBe(
      "today",
    );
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
    const before = getNavigation("admin", CLINIC_ADMIN).map((i) => i.id);
    const after = getNavigation("admin", [
      ...CLINIC_ADMIN,
      "settings.privacy",
    ]).map((i) => i.id);
    expect(before).not.toContain("privacy-consent");
    expect(after).toContain("privacy-consent");
  });

  it("TC-ADM-005-06 'Gym coaches' reads 'Personal trainers'", () => {
    expect(UI_LABEL.SHELL_NAV_GYM_COACHES).toBe("Personal trainers");
    expect(adminNav.find((i) => i.id === "gym-coaches")?.labelKey).toBe(
      "SHELL_NAV_GYM_COACHES",
    );
  });

  it("TC-ADM-005-07 no menu or guard compares a role name", () => {
    const files = [
      "src/nav/admin.ts",
      "src/nav/index.ts",
      "src/lib/portal-nav.ts",
      "src/lib/auth/route-access.ts",
      "src/app/admin/[...slug]/page.tsx",
    ];
    for (const file of files) {
      const source = readFileSync(join(process.cwd(), file), "utf8");
      expect(source, file).not.toMatch(
        /FX [A-Z][a-z]+|business[ _-]?admin|clinic[ _-]?admin|\.roles\b|role\s*===/i,
      );
    }
  });

  it("TC-ADM-005-08 every Admin page except the home calls the route gate", () => {
    const root = join(process.cwd(), "src/app/admin");
    const pages: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (name === "page.tsx") pages.push(path);
      }
    };
    walk(root);
    for (const page of pages) {
      if (page === join(root, "page.tsx")) continue;
      expect(readFileSync(page, "utf8"), page).toContain("requireRoute(");
    }
    expect(existsSync(join(root, "[...slug]", "page.tsx"))).toBe(true);
  });
});
