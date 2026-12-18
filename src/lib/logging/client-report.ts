import { routePattern } from "@/lib/logging/log";

/**
 * What a browser error report may contain (HRD-006 AC-5): the error name, the route pattern and a
 * short stack with URLs cut down to their file name. No message (it can hold a name or a value),
 * no query string, no form value, no ID.
 */
export type ClientErrorReport = {
  name: string;
  route: string;
  stack: string;
  digest?: string;
};

const MAX_STACK = 1500;

export function sanitizeStack(stack: string | undefined) {
  if (!stack) return "";
  return stack
    .split("\n")
    .slice(1, 12)
    .map((line) =>
      line
        .replace(/https?:\/\/[^\s)]+\/([^/\s)?#:]+)(?:[?#][^\s):]*)?/g, "$1")
        .replace(/\(\s*\)/g, "")
        .trim(),
    )
    .join("\n")
    .slice(0, MAX_STACK);
}

export function buildClientReport(
  error: Error & { digest?: string },
  href: string,
): ClientErrorReport {
  return {
    name: error.name || "Error",
    route: routePattern(href),
    stack: sanitizeStack(error.stack),
    ...(error.digest ? { digest: error.digest } : {}),
  };
}

/** Fire and forget; a failed report never shows anything to the user. */
export function sendClientReport(error: Error & { digest?: string }) {
  try {
    const body = JSON.stringify(
      buildClientReport(error, window.location.pathname),
    );
    void fetch("/api/client-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    /* reporting must never throw */
  }
}
