/** The ERP signs staff out after 30 minutes without a normal signed-in call (auth.md). */
export const IDLE_LIMIT_SECONDS = 30 * 60;
/** The warning appears this long before that. */
export const IDLE_WARNING_SECONDS = 5 * 60;

/** Calls that don't count as staff activity: background polling (auth.md "Staff activity"). */
const NOT_ACTIVITY = ["/api/notifications"];

let lastActivity = Date.now();
const listeners = new Set<() => void>();

/** Record that a real signed-in call just happened (resets the idle clock). */
export function markActivity(now = Date.now()) {
  lastActivity = now;
  listeners.forEach((listener) => listener());
}
export const countsAsActivity = (path: string) =>
  !NOT_ACTIVITY.some((prefix) => path.startsWith(prefix));
export const getLastActivity = () => lastActivity;
export function onActivity(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Seconds left before sign-out, and whether to warn or already treat as expired. */
export function idleState(last: number, now: number) {
  const secondsLeft = Math.max(
    0,
    IDLE_LIMIT_SECONDS - Math.floor((now - last) / 1000),
  );
  return {
    secondsLeft,
    warn: secondsLeft <= IDLE_WARNING_SECONDS && secondsLeft > 0,
    expired: secondsLeft === 0,
  };
}
