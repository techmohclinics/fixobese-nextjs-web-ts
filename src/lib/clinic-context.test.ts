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
    expect(resolveSelection("XYZ", [SUR, AMD])).toBe("SUR");
    expect(clinicFilter(resolveSelection("XYZ", [SUR, AMD]))).toBe("SUR");
  });

  it("TC-ADM-006-02 several clinics default to the first; All my clinics and a stored choice are kept", () => {
    expect(resolveSelection(null, [SUR, AMD])).toBe("SUR");
    expect(resolveSelection("AMD", [SUR, AMD])).toBe("AMD");
    expect(resolveSelection(ALL_CLINICS, [SUR, AMD])).toBe(ALL_CLINICS);
    expect(clinicFilter(ALL_CLINICS)).toBeNull();
  });

  it("TC-ADM-006-01 one clinic is always used; 'all' is not offered", () => {
    expect(offersAll(1)).toBe(false);
    expect(resolveSelection(ALL_CLINICS, [SUR])).toBe("SUR");
    expect(resolveSelection(null, [SUR])).toBe("SUR");
  });

  it("TC-ADM-006-06 no clinic: nothing is selected and no filter is sent", () => {
    expect(clinicFilter(resolveSelection("SUR", []))).toBeNull();
  });
});
