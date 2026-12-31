/** Staff-pasted Meet/Zoom links are only opened when they pass this allow-list (FND-016). */

export const DEFAULT_MEETING_HOSTS = ["meet.google.com", "zoom.us"] as const;
export const MAX_MEETING_URL_LENGTH = 2048;

export type MeetingLinkResult =
  | { ok: true; url: string }
  | {
      ok: false;
      reason:
        "empty" | "too_long" | "invalid" | "protocol" | "credentials" | "host";
    };

/**
 * https only; the host must equal an allowed host or be a subdomain of it
 * (`zoom.us`, `us02web.zoom.us`, but never `zoom.us.evil.example`); no
 * userinfo; no non-default port; at most 2048 characters.
 */
export function validateMeetingLink(
  input: string,
  allowedHosts: readonly string[] = DEFAULT_MEETING_HOSTS,
): MeetingLinkResult {
  const value = input.trim();
  if (!value) return { ok: false, reason: "empty" };
  if (value.length > MAX_MEETING_URL_LENGTH)
    return { ok: false, reason: "too_long" };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "protocol" };
  if (url.username || url.password) return { ok: false, reason: "credentials" };
  if (url.port) return { ok: false, reason: "host" };
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const allowed = allowedHosts
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .some((entry) => host === entry || host.endsWith(`.${entry}`));
  return allowed ? { ok: true, url: url.href } : { ok: false, reason: "host" };
}

/**
 * Opens a validated link in a new tab with `noopener,noreferrer`. Nothing is
 * opened for a rejected link; the caller shows COMMON_MEETING_LINK_INVALID.
 */
export function openMeetingLink(
  input: string,
  options: {
    allowedHosts?: readonly string[];
    open?: (url: string, target: string, features: string) => unknown;
  } = {},
): MeetingLinkResult {
  const result = validateMeetingLink(input, options.allowedHosts);
  if (!result.ok) return result;
  const open = options.open ?? ((...args) => window.open(...args));
  open(result.url, "_blank", "noopener,noreferrer");
  return result;
}
