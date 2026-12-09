import { randomUUID } from "node:crypto";
import type { IdentityBackend, StaffUser } from "@/lib/adapters/identity/types";

/** Stub-mode fixtures (dev/test only; startup refuses `IDENTITY_STUB` in production). */
export const STUB_OTP = "123456";
export const STUB_PASSWORD = "Passw0rd1";
export const STUB_LIMITS = {
  MAX_ATTEMPTS: 5,
  LOCKOUT_MS: 15 * 60 * 1000,
  OTP_EXPIRY_MS: 10 * 60 * 1000,
  OTP_RESEND_MS: 30 * 1000,
} as const;

const clinics = [
  { name: "Clinic A", city: "Surat" },
  { name: "Clinic B", city: "Ahmedabad" },
];

type Account = {
  user: StaffUser;
  email: string;
  state: "active" | "deactivated" | "wrong_role" | "locked";
};
export const STUB_ACCOUNTS: Account[] = [
  {
    email: "dietitian@fixobese.test",
    state: "active",
    user: { userId: "u-die", name: "Priya Shah", role: "dietitian", clinics },
  },
  {
    email: "endo@fixobese.test",
    state: "active",
    user: { userId: "u-end", name: "Dr Rao", role: "endocrinologist", clinics },
  },
  {
    email: "trainer@fixobese.test",
    state: "active",
    user: {
      userId: "u-trn",
      name: "Asha Mehta",
      role: "personal_trainer",
      clinics: [],
    },
  },
  {
    email: "deactivated@fixobese.test",
    state: "deactivated",
    user: { userId: "u-off", name: "Old Staff", role: "dietitian", clinics },
  },
  {
    email: "wrongrole@fixobese.test",
    state: "wrong_role",
    user: { userId: "u-cus", name: "Customer", role: "dietitian", clinics: [] },
  },
  {
    email: "locked@fixobese.test",
    state: "locked",
    user: { userId: "u-lck", name: "Locked Staff", role: "dietitian", clinics },
  },
];

/** Tokens: `*-valid`, `*-expired`, `*-used`. */
const TOKEN_STATE = (token: string) =>
  token.endsWith("-valid")
    ? "valid"
    : token.endsWith("-expired")
      ? "expired"
      : token.endsWith("-used")
        ? "used"
        : "not_found";

const strongEnough = (password: string) =>
  password.length >= 8 && /[A-Za-z]/.test(password) && /[0-9]/.test(password);
const iso = (ms: number) => new Date(ms).toISOString();

type Challenge = {
  email: string;
  issuedAt: number;
  lastSentAt: number;
  wrong: number;
};

/**
 * Deterministic in-memory identity (FND-018 AC-2). All time comes from `now`, so
 * tests use a frozen clock. Wrong passwords report 4,3,2,1 attempts left; the
 * 5th locks for 15 minutes; a reset clears the counter; OTP is always 123456.
 */
export function createStubIdentity(
  now: () => number = Date.now,
): IdentityBackend & { reset(): void } {
  const failures = new Map<string, number>();
  const lockedUntil = new Map<string, number>();
  const challenges = new Map<string, Challenge>();
  const sessions = new Map<string, { user: StaffUser; revoked: boolean }>();
  const byEmail = (email: string) =>
    STUB_ACCOUNTS.find((a) => a.email === email.trim().toLowerCase());

  return {
    reset() {
      failures.clear();
      lockedUntil.clear();
      challenges.clear();
      sessions.clear();
    },

    async signIn({ email, password }) {
      const account = byEmail(email);
      // Unknown email: same answer as a wrong password, never revealing existence.
      if (!account)
        return {
          status: "invalid_credentials",
          attemptsLeft: STUB_LIMITS.MAX_ATTEMPTS - 1,
        };
      const key = account.email;
      if (account.state === "locked")
        return {
          status: "locked",
          lockedUntil: iso(now() + STUB_LIMITS.LOCKOUT_MS),
        };
      const until = lockedUntil.get(key);
      if (until && until > now())
        return { status: "locked", lockedUntil: iso(until) };
      if (until) {
        lockedUntil.delete(key);
        failures.delete(key);
      }
      if (password !== STUB_PASSWORD) {
        const count = (failures.get(key) ?? 0) + 1;
        failures.set(key, count);
        if (count >= STUB_LIMITS.MAX_ATTEMPTS) {
          const end = now() + STUB_LIMITS.LOCKOUT_MS;
          lockedUntil.set(key, end);
          return { status: "locked", lockedUntil: iso(end) };
        }
        return {
          status: "invalid_credentials",
          attemptsLeft: STUB_LIMITS.MAX_ATTEMPTS - count,
        };
      }
      if (account.state === "deactivated") return { status: "deactivated" };
      if (account.state === "wrong_role") return { status: "role_forbidden" };
      failures.delete(key);
      const challengeId = randomUUID();
      challenges.set(challengeId, {
        email: key,
        issuedAt: now(),
        lastSentAt: now(),
        wrong: 0,
      });
      return { status: "verification_required", challengeId };
    },

    async otpVerify({ challengeId, code }) {
      const challenge = challenges.get(challengeId);
      if (!challenge || now() - challenge.issuedAt > STUB_LIMITS.OTP_EXPIRY_MS)
        return { status: "expired" };
      if (code !== STUB_OTP) {
        challenge.wrong += 1;
        return {
          status: "invalid_code",
          attemptsLeft: Math.max(0, STUB_LIMITS.MAX_ATTEMPTS - challenge.wrong),
        };
      }
      const account = byEmail(challenge.email)!;
      challenges.delete(challengeId);
      const sessionId = randomUUID();
      sessions.set(sessionId, { user: account.user, revoked: false });
      return { status: "verified", sessionId, user: account.user };
    },

    async otpResend({ challengeId }) {
      const challenge = challenges.get(challengeId);
      if (!challenge || now() - challenge.issuedAt > STUB_LIMITS.OTP_EXPIRY_MS)
        return { status: "expired" };
      const wait = challenge.lastSentAt + STUB_LIMITS.OTP_RESEND_MS - now();
      if (wait > 0)
        return {
          status: "too_soon",
          retryAfterSeconds: Math.ceil(wait / 1000),
        };
      challenge.lastSentAt = now();
      challenge.issuedAt = now();
      return {
        status: "sent",
        nextResendAt: iso(now() + STUB_LIMITS.OTP_RESEND_MS),
      };
    },

    // Constant answer whether or not the email exists.
    async requestReset() {
      return { status: "accepted" };
    },

    async consumeReset({ token, password }) {
      const state = TOKEN_STATE(token);
      if (state === "expired") return { status: "expired" };
      if (state !== "valid") return { status: "used" };
      if (!strongEnough(password)) return { status: "invalid_password" };
      failures.clear();
      lockedUntil.clear();
      // A reset ends every session (password reset effect, question 7).
      for (const session of sessions.values()) session.revoked = true;
      return { status: "reset" };
    },

    async getInvite({ token }) {
      const state = TOKEN_STATE(token);
      if (state === "valid")
        return {
          status: "valid",
          email: "new.staff@fixobese.test",
          name: "New Staff",
          role: "dietitian",
        };
      return { status: state };
    },

    async activateInvite({ token, password }) {
      const state = TOKEN_STATE(token);
      if (state === "expired") return { status: "expired" };
      if (state !== "valid") return { status: "used" };
      if (!strongEnough(password)) return { status: "invalid_password" };
      return { status: "activated" };
    },

    async getSession({ sessionId }) {
      const session = sessions.get(sessionId);
      if (!session) return { status: "expired" };
      return session.revoked
        ? { status: "revoked" }
        : { status: "active", user: session.user };
    },

    async revokeSession({ sessionId }) {
      const session = sessions.get(sessionId);
      if (session) session.revoked = true;
    },
  };
}
