import { vi } from "vitest";

/** Fixed "now" for every deterministic test (clinic timezone Asia/Kolkata). */
export const FIXED_NOW_ISO = "2026-12-08T09:15:00.000Z";
export const CLINIC_TIMEZONE = "Asia/Kolkata";

/** Policy thresholds from the FRDs, in milliseconds. */
export const TIME_LIMITS = {
  OTP_EXPIRY_MS: 10 * 60 * 1000,
  OTP_RESEND_MS: 30 * 1000,
  LOCKOUT_MS: 15 * 60 * 1000,
  RESET_TOKEN_MS: 30 * 60 * 1000,
} as const;

export function freezeClock(iso: string = FIXED_NOW_ISO) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(iso));
}

export function advanceMs(ms: number) {
  vi.advanceTimersByTime(ms);
}
export const advanceSeconds = (s: number) => advanceMs(s * 1000);
export const advanceMinutes = (m: number) => advanceMs(m * 60 * 1000);
export const advanceDays = (d: number) => advanceMs(d * 24 * 60 * 60 * 1000);

export function restoreClock() {
  vi.useRealTimers();
}

/** True once strictly more than `limitMs` has elapsed since `startedAt`. */
export function isExpired(
  startedAt: number,
  limitMs: number,
  now = Date.now(),
) {
  return now - startedAt > limitMs;
}
