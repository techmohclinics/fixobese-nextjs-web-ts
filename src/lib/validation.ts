import { z } from "zod";
import type { LabelTranslator, PlainUiLabelKey } from "@/types";

/** "Please enter Work Email": the message for an empty text box. */
export function enterMessage(t: LabelTranslator, field: PlainUiLabelKey) {
  return t("COMMON_VALIDATION_ENTER", { field: t(field) });
}

/** "Please select Clinic": the message for an empty select box. */
export function selectMessage(t: LabelTranslator, field: PlainUiLabelKey) {
  return t("COMMON_VALIDATION_SELECT", { field: t(field) });
}

export function createEmailSchema(t: LabelTranslator) {
  return z
    .string()
    .trim()
    .min(1, { error: enterMessage(t, "AUTH_WORK_EMAIL_LABEL") })
    .email({ error: t("COMMON_VALIDATION_EMAIL_ERROR") });
}

export function createPasswordSchema(t: LabelTranslator, minimumLength = 8) {
  return z
    .string()
    .min(1, { error: enterMessage(t, "AUTH_PASSWORD_LABEL") })
    .min(minimumLength, {
      error: t("COMMON_VALIDATION_PASSWORD_MIN_ERROR", {
        count: minimumLength,
      }),
    });
}

export function createSignInSchema(t: LabelTranslator) {
  return z.object({
    email: createEmailSchema(t),
    password: z
      .string()
      .min(1, { error: enterMessage(t, "AUTH_PASSWORD_LABEL") })
      .min(8, {
        error: t("COMMON_VALIDATION_PASSWORD_MIN_ERROR", { count: 8 }),
      })
      .regex(/[A-Za-z]/, { error: t("AUTH_PASSWORD_LETTER_REQUIRED") })
      .regex(/[0-9]/, { error: t("AUTH_PASSWORD_NUMBER_REQUIRED") }),
    keepSignedIn: z.boolean(),
  });
}

/** New password rules from the ERP docs: 8 to 128 characters, a letter and a number. */
export function createNewPasswordSchema(t: LabelTranslator) {
  const password = z
    .string()
    .min(1, { error: enterMessage(t, "AUTH_NEW_PASSWORD_LABEL") })
    .min(8, { error: t("COMMON_VALIDATION_PASSWORD_MIN_ERROR", { count: 8 }) })
    .max(128, { error: t("AUTH_PASSWORD_MAX") })
    .regex(/[A-Za-z]/, { error: t("AUTH_PASSWORD_LETTER_REQUIRED") })
    .regex(/[0-9]/, { error: t("AUTH_PASSWORD_NUMBER_REQUIRED") });
  return z
    .object({
      password,
      confirm: z
        .string()
        .min(1, { error: enterMessage(t, "AUTH_CONFIRM_PASSWORD_LABEL") }),
    })
    .refine((v) => v.password === v.confirm, {
      path: ["confirm"],
      error: t("AUTH_PASSWORDS_MISMATCH"),
    });
}
