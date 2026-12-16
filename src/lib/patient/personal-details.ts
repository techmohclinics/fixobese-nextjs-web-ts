import { z } from "zod";

/** `portal.patient.details` and the answers of `update_details` / `change_mobile`. */
const erpDetails = z.object({
  patient: z.string(),
  first_name: z.string(),
  middle_name: z.string().nullable(),
  last_name: z.string().nullable(),
  gender: z.string().nullable(),
  mobile: z.string(),
  email: z.string().nullable(),
  date_of_birth: z.string().nullable(),
  modified: z.string(),
  photo: z.object({ url: z.string() }).nullable(),
  last_changed: z
    .object({
      by: z.string().nullable(),
      by_patient: z.boolean(),
      on: z.string(),
    })
    .nullable(),
});

export type PersonalDetails = {
  patientId: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: "Male" | "Female" | null;
  mobile: string;
  email: string;
  dateOfBirth: string;
  /** Send back exactly as received as `expectedModified` (never parse it). */
  modified: string;
  photoUrl: string | null;
  lastChanged: { byPatient: boolean; by: string | null; on: string } | null;
};

export function mapPersonalDetails(input: unknown): PersonalDetails {
  const d = erpDetails.parse(input);
  return {
    patientId: d.patient,
    firstName: d.first_name,
    middleName: d.middle_name ?? "",
    lastName: d.last_name ?? "",
    gender: d.gender === "Male" || d.gender === "Female" ? d.gender : null,
    mobile: d.mobile,
    email: d.email ?? "",
    dateOfBirth: d.date_of_birth ?? "",
    modified: d.modified,
    photoUrl: d.photo?.url ?? null,
    lastChanged: d.last_changed
      ? {
          byPatient: d.last_changed.by_patient,
          by: d.last_changed.by,
          on: d.last_changed.on,
        }
      : null,
  };
}

/** What the edit dialog sends: only the fields that changed, plus the token. */
export const detailsUpdateInput = z.object({
  firstName: z.string().max(120).optional(),
  middleName: z.string().max(120).nullable().optional(),
  lastName: z.string().max(120).optional(),
  gender: z.enum(["Male", "Female"]).optional(),
  email: z.string().max(140).nullable().optional(),
  dateOfBirth: z.string().max(10).optional(),
  expectedModified: z.string().nullable(),
});
export const mobileChangeInput = z.object({
  mobile: z.string().min(1).max(40),
  expectedModified: z.string().nullable(),
});

export type DetailsFieldCode =
  | "name"
  | "dob_future"
  | "dob_young"
  | "dob_old"
  | "full_name_long"
  | "mobile_invalid"
  | "mobile_same"
  | "mobile_taken"
  | "invalid";

const FIELD = {
  first_name: "firstName",
  middle_name: "middleName",
  last_name: "lastName",
  gender: "gender",
  email: "email",
  date_of_birth: "dateOfBirth",
  mobile: "mobile",
} as const;

/** Fixed codes for the ERP's field messages, so no ERP text reaches the browser. */
export function mapDetailsFieldErrors(
  fields: Record<string, string>,
): Record<string, DetailsFieldCode> {
  const out: Record<string, DetailsFieldCode> = {};
  for (const [name, message] of Object.entries(fields)) {
    const key = FIELD[name as keyof typeof FIELD] ?? name;
    out[key] = /in the future/i.test(message)
      ? "dob_future"
      : /18 or older/i.test(message)
        ? "dob_young"
        : /year of birth/i.test(message)
          ? "dob_old"
          : /full name is too long/i.test(message)
            ? "full_name_long"
            : /already the mobile/i.test(message)
              ? "mobile_same"
              : /already exists/i.test(message)
                ? "mobile_taken"
                : /valid 10-digit/i.test(message)
                  ? "mobile_invalid"
                  : "invalid";
  }
  return out;
}

const NAME = /^[\p{L}][\p{L} .'’-]*$/u;
/** FRD 2.1: letters, spaces, apostrophes, dots and hyphens, up to 40 characters. */
export function personNameError(value: string, required: boolean) {
  const text = value.trim();
  if (!text) return required ? ("required" as const) : null;
  return text.length > 40 || !NAME.test(text) ? ("name" as const) : null;
}
