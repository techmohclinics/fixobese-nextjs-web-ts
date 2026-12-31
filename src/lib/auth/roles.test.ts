import { describe, expect, it } from "vitest";
import { portalRoleOf, portalRolesOf } from "@/lib/auth/roles";

describe("TC-FND-012-10 role to portal mapping (ERP guide 2026-12-14)", () => {
  it("TC-FND-012-10 maps the ERP role ids to portals", () => {
    expect(portalRoleOf("FX Dietitian")).toBe("dietitian");
    expect(portalRoleOf("FX Endocrinologist")).toBe("endocrinologist");
    expect(portalRoleOf("FX Gym Trainer")).toBe("personal_trainer");
    for (const id of ["FX Clinic Admin", "FX Counsellor"])
      expect(portalRoleOf(id)).toBe("admin");
    // The Super-admin uses the ERP's own portal, not this one.
    expect(portalRoleOf("FX Business Admin")).toBeUndefined();
    expect(portalRolesOf(["FX Business Admin"])).toEqual([]);
    expect(portalRoleOf("Patient")).toBeUndefined();
  });

  it("TC-FND-012-11 an Endocrinologist who is also an admin holds both portals, the Endocrinologist one first", () => {
    for (const second of ["FX Clinic Admin", "FX Counsellor"])
      expect(portalRolesOf([second, "FX Endocrinologist"])).toEqual([
        "endocrinologist",
        "admin",
      ]);
    // The Super-admin role adds nothing here (the Super-admin uses the ERP's portal).
    expect(portalRolesOf(["FX Business Admin", "FX Endocrinologist"])).toEqual([
      "endocrinologist",
    ]);
  });

  it("TC-FND-012-12 several roles open the most specific portal first; unknown roles give none", () => {
    expect(portalRolesOf(["FX Gym Trainer", "FX Dietitian"])).toEqual([
      "dietitian",
      "personal_trainer",
    ]);
    expect(portalRolesOf(["FX Clinic Admin", "FX Dietitian"])).toEqual([
      "admin",
      "dietitian",
    ]);
    expect(portalRolesOf(["Guest"])).toEqual([]);
  });
});
