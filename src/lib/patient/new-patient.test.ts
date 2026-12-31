import { describe, expect, it } from "vitest";
import {
  EMPTY_NEW_PATIENT,
  LIMITS,
  textError,
  dobError,
  emailError,
  mobileError,
  nameError,
  validateDetails,
} from "@/lib/patient/new-patient";

describe("ADM-011 new patient validation", () => {
  it("TC-ADM-011-02 names: letters, spaces, hyphen and apostrophe, 1 to 50; middle name optional", () => {
    expect(nameError("", true)).toBe("ADMIN_NEW_PATIENT_FIRST_NAME_REQUIRED");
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
    expect(dobError("", today)).toBe("ADMIN_NEW_PATIENT_DOB_REQUIRED");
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
          ...EMPTY_NEW_PATIENT,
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

  it("TC-ADM-012-05 alternate phone over 20 characters is an error; empty and 20 are fine", () => {
    const today = "2026-12-14";
    const base = { ...EMPTY_NEW_PATIENT, alternatePhone: "1".repeat(21) };
    expect(validateDetails(base, today).alternatePhone?.key).toBe(
      "ADMIN_NEW_PATIENT_TEXT_TOO_LONG_ERROR",
    );
    expect(
      validateDetails({ ...base, alternatePhone: "1".repeat(20) }, today)
        .alternatePhone,
    ).toBeUndefined();
    expect(
      validateDetails({ ...base, alternatePhone: "" }, today).alternatePhone,
    ).toBeUndefined();
  });

  it("TC-ADM-012-06 free text: 5000 characters at most, and a '<' must be followed by a space", () => {
    expect(textError("a".repeat(5000), LIMITS.longText)).toBeNull();
    expect(textError("a".repeat(5001), LIMITS.longText)).toEqual({
      key: "ADMIN_NEW_PATIENT_TEXT_TOO_LONG_ERROR",
      params: { max: 5000 },
    });
    expect(textError("a<b", LIMITS.longText)?.key).toBe(
      "ADMIN_NEW_PATIENT_TEXT_LT_ERROR",
    );
    expect(textError("a < b, 3 <", LIMITS.longText)).toBeNull();
    expect(textError("", LIMITS.longText)).toBeNull();
  });

  it("TC-ADM-012-04 the new optional fields never block a form without them", () => {
    const errors = validateDetails(EMPTY_NEW_PATIENT, "2026-12-14");
    for (const field of [
      "uid",
      "bloodGroup",
      "reportPreference",
      "notes",
      "medication",
    ])
      expect(errors).not.toHaveProperty(field);
  });
});
