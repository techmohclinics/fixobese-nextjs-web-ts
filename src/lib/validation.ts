import { z } from "zod";
import type { LabelTranslator } from "@/types";

export function createEmailSchema(t: LabelTranslator) {
  return z
    .string()
    .trim()
    .min(1, { error: t("VALIDATION_REQUIRED") })
    .email({ error: t("VALIDATION_EMAIL_INVALID") });
}

export function createPasswordSchema(t: LabelTranslator, minimumLength = 8) {
  return z
    .string()
    .min(1, { error: t("VALIDATION_REQUIRED") })
    .min(minimumLength, {
      error: t("VALIDATION_PASSWORD_MIN_LENGTH", { count: minimumLength }),
    });
}

export function createSignInSchema(t: LabelTranslator) {
  return z.object({
    email: createEmailSchema(t),
    password: z
      .string()
      .min(1, { error: t("VALIDATION_REQUIRED") })
      .min(8, {
        error: t("VALIDATION_PASSWORD_MIN_LENGTH", { count: 8 }),
      })
      .regex(/[A-Za-z]/, { error: t("AUTH_PASSWORD_LETTER_REQUIRED") })
      .regex(/[0-9]/, { error: t("AUTH_PASSWORD_NUMBER_REQUIRED") }),
    keepSignedIn: z.boolean(),
  });
}
