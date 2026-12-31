import { z } from "zod";

/** What the browser sends to save changes. Labs are added with ADM-024. */
export const assessmentSaveInput = z.object({
  answers: z.record(z.string().max(80), z.unknown()).default({}),
  sex: z.enum(["Male", "Female"]).nullable().optional(),
  /** Lab code -> value, or null to clear. Needs `lab_value.record`. */
  labs: z
    .record(z.string().max(80), z.union([z.number(), z.string(), z.null()]))
    .optional(),
  /** Clinic day `YYYY-MM-DD` the new lab values were measured; empty means today. */
  labsMeasuredOn: z.string().max(10).nullable().optional(),
  expectedModified: z.string().nullable(),
});
export type AssessmentSaveInput = z.infer<typeof assessmentSaveInput>;

export type SaveFieldCode =
  | "range"
  | "choice"
  | "female_only"
  | "unknown"
  | "not_set_up"
  | "inactive"
  | "number"
  | "future"
  | "before_birth"
  | "locked"
  | "invalid";

/**
 * Fixed codes for the ERP's field messages, so no ERP text reaches the browser; the page
 * words each one with its own label and the question's range (ADM-021 AC-4).
 */
export function mapSaveFieldErrors(
  fields: Record<string, string>,
): Record<string, SaveFieldCode> {
  const out: Record<string, SaveFieldCode> = {};
  for (const [name, message] of Object.entries(fields)) {
    if (name === "labs_measured_on") {
      out[name] = /future/i.test(message)
        ? "future"
        : /before the patient was born/i.test(message)
          ? "before_birth"
          : /can't be changed/i.test(message)
            ? "locked"
            : "invalid";
      continue;
    }
    out[name] = /isn't set up/i.test(message)
      ? "not_set_up"
      : /no longer used/i.test(message)
        ? "inactive"
        : /zero or higher/i.test(message)
          ? "number"
          : /enter a number from/i.test(message)
            ? "range"
            : /only for female/i.test(message)
              ? "female_only"
              : /choose/i.test(message)
                ? "choice"
                : /unknown/i.test(message)
                  ? "unknown"
                  : "invalid";
  }
  return out;
}
