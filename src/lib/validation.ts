import { z } from "zod";
import type { LabelTranslator } from "@/types";

export function createEmailSchema(t: LabelTranslator) {
  return z
    .string()
    .trim()
    .min(1, { error: t("COMMON_VALIDATION_REQUIRED") })
    .email({ error: t("COMMON_VALIDATION_EMAIL_ERROR") });
}

export function createPasswordSchema(t: LabelTranslator, minimumLength = 8) {
  return z
    .string()
    .min(1, { error: t("COMMON_VALIDATION_REQUIRED") })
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
      .min(1, { error: t("COMMON_VALIDATION_REQUIRED") })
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
    .min(1, { error: t("COMMON_VALIDATION_REQUIRED") })
    .min(8, { error: t("COMMON_VALIDATION_PASSWORD_MIN_ERROR", { count: 8 }) })
    .max(128, { error: t("AUTH_PASSWORD_MAX") })
    .regex(/[A-Za-z]/, { error: t("AUTH_PASSWORD_LETTER_REQUIRED") })
    .regex(/[0-9]/, { error: t("AUTH_PASSWORD_NUMBER_REQUIRED") });
  return z
    .object({
      password,
      confirm: z.string().min(1, { error: t("COMMON_VALIDATION_REQUIRED") }),
    })
    .refine((v) => v.password === v.confirm, {
      path: ["confirm"],
      error: t("AUTH_PASSWORDS_MISMATCH"),
    });
}
