import type { PortalRole } from "@/lib/portal-role";

/**
 * Domain results of the identity adapters (FND-018). The backend contract
 * (OD-1/OD-2/OD-7) is not agreed: every shape here is an ASSUMPTION written in
 * `schema.ts` and listed in the task's contract table, not a decision.
 */
export type StaffUser = {
  userId: string;
  name: string;
  role: PortalRole;
  clinics: { name: string; city: string }[];
};

export type SignInResult =
  | { status: "verification_required"; challengeId: string }
  | { status: "invalid_credentials"; attemptsLeft: number }
  | { status: "locked"; lockedUntil?: string }
  | { status: "deactivated" }
  | { status: "role_forbidden" };

export type OtpVerifyResult =
  | { status: "verified"; sessionId: string; user: StaffUser }
  | { status: "invalid_code"; attemptsLeft?: number }
  | { status: "expired" }
  | { status: "locked"; lockedUntil?: string };

export type OtpResendResult =
  | { status: "sent"; nextResendAt?: string }
  | { status: "too_soon"; retryAfterSeconds: number }
  | { status: "expired" };

export type ResetRequestResult = { status: "accepted" };
export type ResetConsumeResult =
  | { status: "reset" }
  | { status: "expired" }
  | { status: "used" }
  | { status: "invalid_password" };

export type InviteLookupResult =
  | { status: "valid"; email: string; name: string; role: PortalRole }
  | { status: "expired" }
  | { status: "used" }
  | { status: "not_found" };
export type InviteActivateResult =
  | { status: "activated" }
  | { status: "expired" }
  | { status: "used" }
  | { status: "invalid_password" };

export type SessionReadResult =
  | { status: "active"; user: StaffUser }
  | { status: "expired" }
  | { status: "revoked" };

/** Everything the portal needs from identity. Same surface for the stub and ERPNext. */
export type IdentityBackend = {
  signIn(input: { email: string; password: string }): Promise<SignInResult>;
  otpVerify(input: {
    challengeId: string;
    code: string;
  }): Promise<OtpVerifyResult>;
  otpResend(input: { challengeId: string }): Promise<OtpResendResult>;
  requestReset(input: { email: string }): Promise<ResetRequestResult>;
  consumeReset(input: {
    token: string;
    password: string;
  }): Promise<ResetConsumeResult>;
  getInvite(input: { token: string }): Promise<InviteLookupResult>;
  activateInvite(input: {
    token: string;
    password: string;
  }): Promise<InviteActivateResult>;
  getSession(input: { sessionId: string }): Promise<SessionReadResult>;
  revokeSession(input: { sessionId: string }): Promise<void>;
};
