import { describe, expect, it } from "vitest";
import {
  ALL_CLINICS,
  clinicFilter,
  offersAll,
  resolveSelection,
  type ContextClinic,
} from "@/lib/clinic-context";

const SUR: ContextClinic = { id: "SUR", name: "Surat", isLive: true };
const AMD: ContextClinic = { id: "AMD", name: "Ahmedabad", isLive: false };

describe("ADM-006 clinic context", () => {
  it("TC-ADM-006-07 a stored clinic that is not in the list is dropped; the default is used and never sent", () => {
    expect(resolveSelection("XYZ", [SUR, AMD], "mine")).toBe("SUR");
    expect(clinicFilter(resolveSelection("XYZ", [SUR, AMD], "mine"))).toBe(
      "SUR",
    );
    expect(resolveSelection("XYZ", [SUR, AMD], "all")).toBe(ALL_CLINICS);
    expect(clinicFilter(resolveSelection("XYZ", [SUR], "all"))).toBeNull();
  });

  it("TC-ADM-006-02 an Admin with several clinics defaults to the first; All my clinics and a stored choice are kept", () => {
    expect(resolveSelection(null, [SUR, AMD], "mine")).toBe("SUR");
    expect(resolveSelection("AMD", [SUR, AMD], "mine")).toBe("AMD");
    expect(resolveSelection(ALL_CLINICS, [SUR, AMD], "mine")).toBe(ALL_CLINICS);
  });

  it("TC-ADM-006-01 an Admin with one clinic always uses it; 'all' is not offered", () => {
    expect(offersAll("mine", 1)).toBe(false);
    expect(resolveSelection(ALL_CLINICS, [SUR], "mine")).toBe("SUR");
    expect(resolveSelection(null, [SUR], "mine")).toBe("SUR");
  });

  it("TC-ADM-006-03 a Super-admin always has the all option", () => {
    expect(offersAll("all", 1)).toBe(true);
    expect(resolveSelection(null, [SUR, AMD], "all")).toBe(ALL_CLINICS);
  });

  it("TC-ADM-006-06 no clinic: nothing is selected and no filter is sent", () => {
    expect(clinicFilter(resolveSelection("SUR", [], "mine"))).toBeNull();
  });
});
