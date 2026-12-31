import { z } from "zod";

const erpAccount = z.object({
  status: z.enum(["signed_up", "invited", "no_app_account"]),
  joined: z
    .enum(["app", "clinic_then_app", "clinic_link_sent", "clinic"])
    .nullable(),
  mobile: z.string().nullable(),
  whatsapp: z.boolean().nullable(),
  reminders: z.enum(["Allowed", "Not now"]).nullable(),
  signed_up_at: z.string().nullable(),
  last_active_at: z.string().nullable(),
  app_link_sent_at: z.string().nullable(),
  can_send_link: z.boolean(),
  // `notice` is a string here and an object elsewhere; the card only needs the date and version.
  consent: z
    .object({
      accepted_at: z.string(),
      version: z.union([z.string(), z.number()]).transform(String),
    })
    .passthrough()
    .nullable(),
});

export type AppAccount = {
  status: "signed_up" | "invited" | "no_app_account";
  joined: "app" | "clinic_then_app" | "clinic_link_sent" | "clinic" | null;
  mobile: string | null;
  whatsapp: boolean | null;
  reminders: "Allowed" | "Not now" | null;
  signedUpAt: string | null;
  lastActiveAt: string | null;
  linkSentAt: string | null;
  canSendLink: boolean;
  consent: { acceptedAt: string; version: string } | null;
};

export function mapAppAccount(input: unknown): AppAccount {
  const a = erpAccount.parse(input);
  return {
    status: a.status,
    joined: a.joined,
    mobile: a.mobile,
    whatsapp: a.whatsapp,
    reminders: a.reminders,
    signedUpAt: a.signed_up_at,
    lastActiveAt: a.last_active_at,
    linkSentAt: a.app_link_sent_at,
    canSendLink: a.can_send_link,
    consent: a.consent
      ? { acceptedAt: a.consent.accepted_at, version: a.consent.version }
      : null,
  };
}

/** '98765 43210' for a 10-digit mobile; anything else is shown as sent. */
export function formatMobile(mobile: string) {
  const digits = mobile.replace(/\D/g, "").slice(-10);
  return digits.length === 10
    ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
    : mobile;
}

export type ConsentView = {
  acceptedAt: string;
  version: string | null;
  /** The three parts the FRD names; each is a list of lines. Empty when the notice does not carry it. */
  collect: string[];
  why: string[];
  whoSees: string[];
  /** Whatever else the notice holds as text, so an unexpected shape still shows. */
  other: string[];
};

const lines = (value: unknown): string[] => {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (typeof value === "number") return [String(value)];
  if (Array.isArray(value)) return value.flatMap(lines);
  if (value && typeof value === "object")
    return Object.values(value as object).flatMap(lines);
  return [];
};

/**
 * Reads the notice the patient accepted. The guide only says it has "the app's privacy
 * notice shape", so the three parts are found by key name (collect / why / who) at the top
 * level or in a `sections` list, and anything left is kept as `other`. To be confirmed
 * against a real notice.
 */
export function mapConsentView(input: unknown): ConsentView {
  const data = z
    .object({
      accepted_at: z.string(),
      notice: z.record(z.string(), z.unknown()),
    })
    .parse(input);
  const notice = data.notice;
  const parts: { key: string; value: unknown }[] = Object.entries(notice).map(
    ([key, value]) => ({ key, value }),
  );
  const sections = notice.sections;
  if (Array.isArray(sections))
    for (const section of sections) {
      if (section && typeof section === "object") {
        const s = section as Record<string, unknown>;
        const key = String(s.key ?? s.id ?? s.title ?? s.heading ?? "");
        parts.push({ key, value: s.body ?? s.text ?? s.items ?? s.content });
      }
    }
  const take = (re: RegExp) =>
    parts.filter((p) => re.test(p.key)).flatMap((p) => lines(p.value));
  const collect = take(/collect/i);
  const why = take(/^why|purpose|reason/i);
  const whoSees = take(/who|share|access|see/i);
  const used = new Set([...collect, ...why, ...whoSees]);
  const other = parts
    .filter((p) => !/^(version|sections|id|name)$/i.test(p.key))
    .flatMap((p) => lines(p.value))
    .filter((l) => !used.has(l));
  const version = notice.version;
  return {
    acceptedAt: data.accepted_at,
    version:
      typeof version === "string" || typeof version === "number"
        ? String(version)
        : null,
    collect,
    why,
    whoSees,
    other: collect.length + why.length + whoSees.length > 0 ? [] : other,
  };
}
