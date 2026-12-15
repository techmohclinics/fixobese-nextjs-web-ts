import { z } from "zod";

/** What the browser sends to save changes. Labs are added with ADM-024. */
export const assessmentSaveInput = z.object({
  answers: z.record(z.string().max(80), z.unknown()).default({}),
  sex: z.enum(["Male", "Female"]).nullable().optional(),
  expectedModified: z.string().nullable(),
});
export type AssessmentSaveInput = z.infer<typeof assessmentSaveInput>;

export type SaveFieldCode =
  "range" | "choice" | "female_only" | "unknown" | "invalid";

/**
 * Fixed codes for the ERP's field messages, so no ERP text reaches the browser; the page
 * words each one with its own label and the question's range (ADM-021 AC-4).
 */
export function mapSaveFieldErrors(
  fields: Record<string, string>,
): Record<string, SaveFieldCode> {
  const out: Record<string, SaveFieldCode> = {};
  for (const [name, message] of Object.entries(fields)) {
    out[name] = /enter a number from/i.test(message)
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
