/**
 * One redirect to sign-in when a screen call shows the session is over (FND-011 AC-1, 6, 8):
 * idle timeout, expired (absolute limit), revoked, stale cookie or a deactivated account.
 * Several calls failing at once cause a single redirect, never a loop.
 */
const REASON_BY_CODE: Record<string, string> = {
  session_idle: "timeout",
  session_expired: "session",
  unauthenticated: "session",
  refresh_invalid: "session",
  account_deactivated: "deactivated",
};

export const sessionEnd = {
  go(url: string) {
    window.location.replace(url);
  },
};

let ended = false;

/** Test hook: lets the next failure redirect again. */
export function resetSessionEnd() {
  ended = false;
}

export function endSessionIfOver(path: string, status: number, code: string) {
  if (typeof window === "undefined" || ended) return;
  if (status !== 401 && status !== 403) return;
  const reason = REASON_BY_CODE[code];
  if (!reason) return;
  // Sign-in, 2-step and reset screens handle these codes themselves.
  if (path.startsWith("/api/auth/")) return;
  if (window.location.pathname === "/") return;
  ended = true;
  sessionEnd.go(`/?reason=${reason}`);
}
