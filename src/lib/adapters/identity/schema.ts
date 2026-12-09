import { z } from "zod";
import { PORTAL_ROLES, type PortalRole } from "@/lib/portal-role";

/**
 * ASSUMED ERPNext response shapes (snake_case-free JSON as the existing sign-in
 * route already expects). Unknown fields are ignored (zod strips them); an
 * unknown `status` fails parsing and the adapter fails closed (kind `server`).
 */
const isoUtc = z.string().datetime();

const ROLE_ALIASES: Record<string, PortalRole> = {
  dietitian: "dietitian",
  nutritionist: "dietitian",
  endocrinologist: "endocrinologist",
  personal_trainer: "personal_trainer",
  "personal trainer": "personal_trainer",
  "gym trainer": "personal_trainer",
  "gym coach": "personal_trainer",
};

/** Backend role name -> portal role; anything else is rejected (fail closed). */
export const roleSchema = z
  .string()
  .transform((value) => ROLE_ALIASES[value.trim().toLowerCase()])
  .pipe(z.enum(PORTAL_ROLES));

const userSchema = z.object({
  userId: z.string().min(1),
  name: z.string().min(1),
  role: roleSchema,
  clinics: z
    .array(z.object({ name: z.string(), city: z.string() }))
    .default([]),
});

export const signInResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("verification_required"),
    challengeId: z.string().min(1),
  }),
  z.object({
    status: z.literal("invalid_credentials"),
    attemptsLeft: z.number().int().min(0).max(4),
  }),
  z.object({ status: z.literal("locked"), lockedUntil: isoUtc.optional() }),
  z.object({ status: z.literal("deactivated") }),
  z.object({ status: z.literal("role_forbidden") }),
]);

export const otpVerifyResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("verified"),
    sessionId: z.string().min(1),
    user: userSchema,
  }),
  z.object({
    status: z.literal("invalid_code"),
    attemptsLeft: z.number().int().min(0).optional(),
  }),
  z.object({ status: z.literal("expired") }),
  z.object({ status: z.literal("locked"), lockedUntil: isoUtc.optional() }),
]);

export const otpResendResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("sent"), nextResendAt: isoUtc.optional() }),
  z.object({
    status: z.literal("too_soon"),
    retryAfterSeconds: z.number().int().min(0),
  }),
  z.object({ status: z.literal("expired") }),
]);

export const resetRequestResultSchema = z.object({
  status: z.literal("accepted"),
});
export const resetConsumeResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("reset") }),
  z.object({ status: z.literal("expired") }),
  z.object({ status: z.literal("used") }),
  z.object({ status: z.literal("invalid_password") }),
]);

export const inviteLookupResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("valid"),
    email: z.string().email(),
    name: z.string(),
    role: roleSchema,
  }),
  z.object({ status: z.literal("expired") }),
  z.object({ status: z.literal("used") }),
  z.object({ status: z.literal("not_found") }),
]);
export const inviteActivateResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("activated") }),
  z.object({ status: z.literal("expired") }),
  z.object({ status: z.literal("used") }),
  z.object({ status: z.literal("invalid_password") }),
]);

export const sessionReadResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("active"), user: userSchema }),
  z.object({ status: z.literal("expired") }),
  z.object({ status: z.literal("revoked") }),
]);
