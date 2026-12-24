import { describe, expect, it } from "vitest";
import { getAllNavigation, getNavigation, routeAccessFor } from "@/nav";
import { PORTAL_ROLES } from "@/lib/portal-role";

const SHARED = ["/home", "/patients"];
const TRAINER_HREFS = [
  "/home",
  "/patients",
  "/plan-builder",
  "/exercise-library",
  "/weekly-availability",
  "/session-dates",
];

describe("TRN-001 the Personal trainer portal's menu and routes", () => {
  it("TC-TRN-001-02 the menu is exactly Today, My patients, Plan builder, Exercise library, Weekly availability, Session dates, in that order, with Today as the landing item and no clinic picker item", () => {
    const items = getNavigation(["personal_trainer"]);
    expect(items.map((i) => i.id)).toEqual([
      "today",
      "my-patients",
      "plan-builder",
      "exercise-library",
      "weekly-availability",
      "session-dates",
    ]);
    expect(items.map((i) => i.href)).toEqual(TRAINER_HREFS);
    expect(items[0].home).toBe(true);
    expect(items.every((i) => !i.groupKey)).toBe(true);
  });

  it("TC-TRN-001-05 a trainer is refused every other portal's screens (only /home and /patients, which the trainer's menu owns too, are shared)", () => {
    const opened: string[] = [];
    for (const role of PORTAL_ROLES) {
      if (role === "personal_trainer") continue;
      for (const item of getAllNavigation(role))
        if (routeAccessFor(item.href, ["personal_trainer"]).allowed)
          opened.push(item.href);
    }
    expect(opened.filter((h) => !SHARED.includes(h))).toEqual([]);
  });

  it("TC-TRN-031-06 the trainer's screens are refused to the Dietitian and the Endocrinologist (and to a user with no portal)", () => {
    for (const href of TRAINER_HREFS.filter((h) => !SHARED.includes(h))) {
      expect(routeAccessFor(href, ["dietitian"]).allowed, href).toBe(false);
      expect(routeAccessFor(href, ["endocrinologist"]).allowed, href).toBe(
        false,
      );
      expect(routeAccessFor(href, []).allowed, href).toBe(false);
      expect(routeAccessFor(href, ["personal_trainer"]).allowed, href).toBe(
        true,
      );
    }
  });

  it("TC-TRN-001-06 the trainer's patient, plan and marking pages are open to the trainer through the Patients menu item", () => {
    for (const path of [
      "/patients/FXO-1",
      "/patients/FXO-1/plan",
      "/patients/FXO-1/mark",
    ])
      expect(routeAccessFor(path, ["personal_trainer"]).allowed, path).toBe(
        true,
      );
  });
});
