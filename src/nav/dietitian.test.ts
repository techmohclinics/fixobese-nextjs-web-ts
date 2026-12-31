import { describe, expect, it } from "vitest";
import { dietitianNav } from "@/nav/dietitian";
import { getNavigation, routeAccessFor } from "@/nav";
import { buildBreadcrumb, findActiveItem, toSections } from "@/lib/portal-nav";

describe("DIE-001 dietitian navigation", () => {
  it("TC-DIE-001-02 the menu is Diet tracking, My patients, Nutrition (Consultations, Macro targets, Diet plans) and Masters (Diet templates), and nothing else", () => {
    const sections = toSections(dietitianNav);
    expect(
      sections.map((s) =>
        s.type === "item"
          ? [s.item.id]
          : [s.groupKey, ...s.items.map((i) => i.id)],
      ),
    ).toEqual([
      ["diet-tracking"],
      ["my-patients"],
      [
        "SHELL_NAV_GROUP_NUTRITION",
        "consultations",
        "macro-targets",
        "diet-plans",
      ],
      ["SHELL_NAV_GROUP_MASTERS", "diet-templates"],
    ]);
    expect(dietitianNav.filter((i) => i.home).map((i) => i.id)).toEqual([
      "diet-tracking",
    ]);
    expect(getNavigation(["dietitian"]).length).toBe(dietitianNav.length);
  });

  it("TC-DIE-001-03 patient details keep My patients active, and Macro targets reads 'Nutrition / Macro targets'", () => {
    expect(findActiveItem(dietitianNav, "/patients/FXO-0042")?.id).toBe(
      "my-patients",
    );
    expect(findActiveItem(dietitianNav, "/macro-targets")?.id).toBe(
      "macro-targets",
    );
    expect(buildBreadcrumb(dietitianNav, "/macro-targets")).toEqual({
      groupKey: "SHELL_NAV_GROUP_NUTRITION",
      screenKey: "SHELL_NAV_MACRO_TARGETS",
    });
  });

  it("TC-DIE-001-08 the dietitian's screens are refused to the Personal trainer and the Endocrinologist", () => {
    for (const href of ["/macro-targets", "/diet-plans", "/diet-templates"]) {
      expect(routeAccessFor(href, ["dietitian"]).allowed, href).toBe(true);
      expect(routeAccessFor(href, ["personal_trainer"]).allowed, href).toBe(
        false,
      );
      expect(routeAccessFor(href, ["endocrinologist"]).allowed, href).toBe(
        false,
      );
    }
  });

  it("TC-DIE-001-11 no item for prescribing, wellbeing, referrals, schedules, staff, finance or other masters", () => {
    expect(
      dietitianNav.filter((i) =>
        /prescri|wellbeing|referral|schedule|staff|practitioner|financ|medicat|lab-tests|packages/.test(
          i.href,
        ),
      ),
    ).toEqual([]);
  });
});
