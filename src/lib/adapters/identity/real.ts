import type { z } from "zod";
import { AppError } from "@/lib/errors/app-error";
import type { IdentityBackend } from "@/lib/adapters/identity/types";
import {
  inviteActivateResultSchema,
  inviteLookupResultSchema,
  otpResendResultSchema,
  otpVerifyResultSchema,
  resetConsumeResultSchema,
  resetRequestResultSchema,
  sessionReadResultSchema,
  signInResultSchema,
} from "@/lib/adapters/identity/schema";

/** Transport: POST to an ERPNext method and return the parsed JSON. Throws `AppError` (FND-001). */
export type IdentityCall = (method: string, body: unknown) => Promise<unknown>;

/** ASSUMED method names; the sign-in one is configurable (`ERPNEXT_AUTH_SIGN_IN_METHOD`). */
export const IDENTITY_METHODS = {
  signIn: "fixobese.api.auth.sign_in",
  otpVerify: "fixobese.api.auth.otp_verify",
  otpResend: "fixobese.api.auth.otp_resend",
  requestReset: "fixobese.api.auth.request_reset",
  consumeReset: "fixobese.api.auth.consume_reset",
  getInvite: "fixobese.api.auth.get_invite",
  activateInvite: "fixobese.api.auth.activate_invite",
  getSession: "fixobese.api.auth.get_session",
  revokeSession: "fixobese.api.auth.revoke_session",
} as const;

/** Validate a backend document; any mismatch or unknown status fails closed as `server`. */
function parse<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success)
    throw new AppError({ kind: "server", code: "invalid_response" });
  return result.data;
}

/**
 * ERPNext-backed identity (assumed contract). Transport errors keep the FND-001
 * kinds (401/403/409/429/5xx/network/timeout) and never carry backend text.
 */
export function createErpNextIdentity(
  call: IdentityCall,
  methods: Record<keyof typeof IDENTITY_METHODS, string> = IDENTITY_METHODS,
): IdentityBackend {
  return {
    signIn: async (input) =>
      parse(signInResultSchema, await call(methods.signIn, input)),
    otpVerify: async (input) =>
      parse(otpVerifyResultSchema, await call(methods.otpVerify, input)),
    otpResend: async (input) =>
      parse(otpResendResultSchema, await call(methods.otpResend, input)),
    requestReset: async (input) =>
      parse(resetRequestResultSchema, await call(methods.requestReset, input)),
    consumeReset: async (input) =>
      parse(resetConsumeResultSchema, await call(methods.consumeReset, input)),
    getInvite: async (input) =>
      parse(inviteLookupResultSchema, await call(methods.getInvite, input)),
    activateInvite: async (input) =>
      parse(
        inviteActivateResultSchema,
        await call(methods.activateInvite, input),
      ),
    getSession: async (input) =>
      parse(sessionReadResultSchema, await call(methods.getSession, input)),
    revokeSession: async (input) => {
      await call(methods.revokeSession, input);
    },
  };
}
