import { describe, expect, it } from "vitest";
import {
  EMPTY_NEW_PATIENT,
  dobError,
  emailError,
  mobileError,
  nameError,
  validateDetails,
} from "@/lib/patient/new-patient";

describe("ADM-011 new patient validation", () => {
  it("TC-ADM-011-02 names: letters, spaces, hyphen and apostrophe, 1 to 50; middle name optional", () => {
    expect(nameError("", true)).toBe("ADMIN_NEW_PATIENT_REQUIRED_ERROR");
    expect(nameError("a".repeat(51), true)).toBe(
      "ADMIN_NEW_PATIENT_NAME_ERROR",
    );
    expect(nameError("Ann3", true)).toBe("ADMIN_NEW_PATIENT_NAME_ERROR");
    expect(nameError("O'Neil-Rao", true)).toBeNull();
    expect(nameError("a".repeat(50), true)).toBeNull();
    expect(nameError("", false)).toBeNull();
    expect(nameError("Ann3", false)).toBe("ADMIN_NEW_PATIENT_NAME_ERROR");
  });

  it("TC-ADM-011-03 date of birth: required, not future, 18 or older (on the birthday itself)", () => {
    const today = "2026-12-14";
    expect(dobError("", today)).toBe("ADMIN_NEW_PATIENT_REQUIRED_ERROR");
    expect(dobError("2026-12-15", today)).toBe(
      "ADMIN_NEW_PATIENT_DOB_FUTURE_ERROR",
    );
    expect(dobError("2010-01-01", today)).toBe(
      "ADMIN_NEW_PATIENT_DOB_UNDER_18_ERROR",
    );
    expect(dobError("2008-12-15", today)).toBe(
      "ADMIN_NEW_PATIENT_DOB_UNDER_18_ERROR",
    );
    expect(dobError("2008-12-14", today)).toBeNull();
    expect(dobError("2000-05-01", today)).toBeNull();
  });

  it("TC-ADM-011-05 mobile: exactly 10 digits starting with 6 to 9", () => {
    expect(mobileError("5123456789")).not.toBeNull();
    expect(mobileError("98765")).not.toBeNull();
    expect(mobileError("9876543210")).toBeNull();
    expect(mobileError("98765432101")).not.toBeNull();
  });

  it("TC-ADM-011-06 email is optional and checked when given", () => {
    expect(emailError("a@")).toBe("ADMIN_NEW_PATIENT_EMAIL_ERROR");
    expect(emailError("a@b.in")).toBeNull();
    expect(emailError("")).toBeNull();
  });

  it("TC-ADM-011-04 gender and clinic are required; a complete form has no errors", () => {
    const today = "2026-12-14";
    expect(
      Object.keys(validateDetails(EMPTY_NEW_PATIENT, today)).sort(),
    ).toEqual([
      "clinic",
      "dateOfBirth",
      "firstName",
      "gender",
      "lastName",
      "mobile",
    ]);
    expect(
      validateDetails(
        {
          firstName: "Rohan",
          middleName: "",
          lastName: "Desai",
          dateOfBirth: "1990-02-03",
          gender: "Male",
          mobile: "9876543210",
          email: "",
          clinic: "SUR",
        },
        today,
      ),
    ).toEqual({});
  });
});
