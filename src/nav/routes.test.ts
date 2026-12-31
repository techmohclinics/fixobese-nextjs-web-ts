import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { getAllNavigation, getNavigation, routeAccessFor } from "@/nav";
import { toSections } from "@/lib/portal-nav";
import { PORTAL_ROLES } from "@/lib/portal-role";

const ADMIN = [
  "patient.view",
  "appointment.view",
  "callback.work",
  "masters.medications",
];
const ids = (items: { id: string }[]) => items.map((i) => i.id);

describe("one set of routes for every role", () => {
  it("TC-FND-012-20 no URL carries a role prefix", () => {
    const prefixes = /^\/(admin|endocrinologist|dietitian|trainer)(\/|$)/;
    for (const role of PORTAL_ROLES)
      for (const item of getAllNavigation(role)) {
        expect(item.href, item.id).not.toMatch(prefixes);
        for (const extra of item.alsoActiveFor ?? [])
          expect(extra).not.toMatch(prefixes);
      }
  });

  it("TC-FND-012-21 a route is open to the roles whose menu owns it, and forbidden to the others", () => {
    expect(routeAccessFor("/prescribe", ["endocrinologist"])).toEqual({
      exists: true,
      allowed: true,
    });
    expect(routeAccessFor("/prescribe", ["dietitian"])).toEqual({
      exists: true,
      allowed: false,
    });
    expect(routeAccessFor("/consultations", ["dietitian"]).allowed).toBe(true);
    expect(routeAccessFor("/consultations", ["admin"], ADMIN).allowed).toBe(
      false,
    );
    expect(routeAccessFor("/patients/FXO-1", ["dietitian"]).allowed).toBe(true);
    expect(routeAccessFor("/home", ["personal_trainer"]).allowed).toBe(true);
    expect(routeAccessFor("/home", []).allowed).toBe(false);
    expect(routeAccessFor("/unknown", ["endocrinologist"]).exists).toBe(false);
  });

  it("TC-FND-012-22 a user with no portal can open nothing, whatever capabilities they hold", () => {
    expect(routeAccessFor("/patients", [], ADMIN).allowed).toBe(false);
    expect(getNavigation([], ADMIN)).toEqual([]);
  });
});

describe("a person with two roles gets one menu (Endocrinologist and Clinic Admin / Counsellor)", () => {
  const sections = () =>
    toSections(getNavigation(["endocrinologist", "admin"], ADMIN)).map((s) =>
      s.type === "item"
        ? [s.item.id]
        : [s.groupKey, ...s.items.map((i) => i.id)],
    );

  it("TC-FND-012-23 the Endocrinologist menu first, then the admin items they hold a capability for, without a second landing item or duplicates", () => {
    expect(sections()).toEqual([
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
      ["SHELL_NAV_GROUP_PATIENTS", "counselling-sessions"],
      ["SHELL_NAV_GROUP_SCHEDULING", "appointments", "online-visit-links"],
      [
        "SHELL_NAV_GROUP_CLINIC",
        "reminders-content",
        "clinic-details",
        "masters-prescriptions",
      ],
    ]);
    expect(
      ids(getNavigation(["endocrinologist", "admin"], ADMIN)),
    ).not.toContain("today");
  });

  it("TC-FND-012-24 the admin items are reachable, and only through their capability", () => {
    expect(
      routeAccessFor("/appointments", ["endocrinologist", "admin"], ADMIN)
        .allowed,
    ).toBe(true);
    expect(
      routeAccessFor(
        "/appointments",
        ["endocrinologist", "admin"],
        ["patient.view"],
      ).allowed,
    ).toBe(false);
    // An Endocrinologist without the admin role never gets the admin items, even with the capability.
    expect(
      routeAccessFor("/appointments", ["endocrinologist"], ADMIN).allowed,
    ).toBe(false);
    expect(ids(getNavigation(["endocrinologist"], ADMIN))).not.toContain(
      "appointments",
    );
  });

  it("TC-FND-012-25 a Clinic Admin or Counsellor alone sees the admin menu with Today as the landing item", () => {
    expect(ids(getNavigation(["admin"], ADMIN))[0]).toBe("today");
  });
});

describe("every page is behind the route gate", () => {
  const root = join(process.cwd(), "src/app/(portal)");
  const pages: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name === "page.tsx") pages.push(path);
    }
  };
  walk(root);

  /** `(shared)/patients/[id]/page.tsx` -> `/patients/[id]`; route groups are not part of the URL. */
  const urlOf = (page: string) =>
    "/" +
    relative(root, page)
      .split(sep)
      .slice(0, -1)
      .filter((part) => !/^\(.*\)$/.test(part))
      .join("/");

  it("TC-FND-012-26 each page wraps its content in RouteGate with its own URL", () => {
    expect(pages.length).toBeGreaterThan(5);
    for (const page of pages) {
      const source = readFileSync(page, "utf8");
      if (page.includes("[...slug]")) {
        expect(source, page).toContain("<RouteGate");
        continue;
      }
      expect(source, page).toContain(`<RouteGate route="${urlOf(page)}"`);
    }
  });

  it("TC-FND-012-27 the old role-prefixed folders are gone", () => {
    for (const dir of ["admin", "endocrinologist", "dietitian", "trainer"])
      expect(() => statSync(join(process.cwd(), "src/app", dir))).toThrow();
  });
});

describe("assessment record route", () => {
  it("TC-ADM-020-12 /onboarding/{id} is owned by Patients: Admin may open it, other roles may not", () => {
    expect(routeAccessFor("/onboarding/FXO-1", ["admin"], ADMIN).allowed).toBe(
      true,
    );
    expect(
      routeAccessFor("/onboarding/FXO-1", ["dietitian"], ADMIN).allowed,
    ).toBe(false);
    expect(routeAccessFor("/onboarding/FXO-1", ["admin"], []).allowed).toBe(
      false,
    );
  });
});
