import { DEFAULT_CLINIC_TIME_ZONE } from "@/lib/audit/time";
import type { PortalRole } from "@/lib/portal-role";

/** In-portal notification as returned by the backend (contract pending OD-1). */
export type AppNotification = {
  id: string;
  /** Event type; unknown types render without navigation. */
  type: string;
  title: string;
  description: string;
  /** UTC ISO. */
  createdAt: string;
  read: boolean;
  target?: { id: string };
};

export type NotificationPage = {
  items: AppNotification[];
  hasMore: boolean;
  /** All unread for the user, as the ERP counts them (not just the loaded page). */
  unreadCount?: number;
};

/** What the panel needs from the backend. `markRead` must be idempotent. */
export type NotificationsApi = {
  list(options: { limit: number; before?: string }): Promise<NotificationPage>;
  markRead(id: string): Promise<void>;
};

export const NOTIFICATION_PAGE_SIZE = 50;
export const NOTIFICATION_POLL_MS = 60_000;

type TargetBuilder = (id: string, role: PortalRole) => string | null;

/**
 * Notification type -> route for the signed-in portal; `null` = nothing to open
 * (the row still shows). Portal tasks register their own types here.
 * Paths are provisional until the portal URL structure is decided (OD-new-A).
 */
export const NOTIFICATION_TARGETS: Record<string, TargetBuilder | undefined> = {
  patient: (id) => `/patients/${encodeURIComponent(id)}`,
  // Prescriptions and stopped medicines open the patient's Medicines tab (guide v5, W6).
  patient_medicines: (id) =>
    `/patients/${encodeURIComponent(id)}?tab=medicines`,
  consultation: (id) => `/consultations/${encodeURIComponent(id)}`,
  diet_review: (id) => `/diet-reviews/${encodeURIComponent(id)}`,
  wellbeing_flag: (id) => `/wellbeing-flags/${encodeURIComponent(id)}`,
  plan: (id) => `/plans/${encodeURIComponent(id)}`,
  appointment: (id, role) =>
    ({
      admin: `/appointments/${encodeURIComponent(id)}`,
      endocrinologist: "/consultations",
      dietitian: "/consultations",
      personal_trainer: null,
    })[role],
  counselling_sessions: (_id, role) =>
    role === "admin" ? "/counselling-sessions" : null,
};

/** Route for a notification, or `null` when the type is unknown or has no target. */
export function resolveNotificationTarget(
  notification: AppNotification,
  role: PortalRole = "admin",
) {
  const build = NOTIFICATION_TARGETS[notification.type];
  return build && notification.target
    ? build(notification.target.id, role)
    : null;
}

/**
 * The ERP gives a route path in `link` (guide 2026-12-14, v5): `/appointments/<id>`,
 * `/patients/<id>`, `/patients/<id>?tab=medicines` or `/counselling-sessions`, or nothing. Map it to a type and target.
 */
export function targetFromErpLink(link: string | null | undefined) {
  if (!link) return { type: "none" } as const;
  const visit = /^\/appointments\/([^/?#]+)$/.exec(link);
  if (visit && visit[1] !== "." && visit[1] !== "..")
    return { type: "appointment", target: { id: visit[1] } } as const;
  // Flags, lab values and referrals: `/patients/<patient>`; prescriptions: `...?tab=medicines`.
  const patient = /^\/patients\/([^/?#]+)(\?tab=medicines)?$/.exec(link);
  if (patient && patient[1] !== "." && patient[1] !== "..")
    return {
      type: patient[2] ? "patient_medicines" : "patient",
      target: { id: decodeURIComponent(patient[1]) },
    } as const;
  if (link === "/counselling-sessions")
    return { type: "counselling_sessions", target: { id: "list" } } as const;
  return { type: "unknown" } as const;
}

/**
 * Admin wording for the ERP's feed titles (ADM-048). A title outside this list gets the
 * generic label; the ERP's description is always shown as plain text. Nothing is invented
 * for FRD events the ERP has no title for (Invited patient signed in, Onboarding stalled,
 * First appointment requested).
 */
export const ADMIN_NOTIFICATION_TITLE_KEYS = {
  "New patient signed up": "ADMIN_NOTIF_TITLE_NEW_PATIENT",
  "Assessment submitted": "ADMIN_NOTIF_TITLE_ASSESSMENT_SUBMITTED",
  "Lab values entered": "ADMIN_NOTIF_TITLE_LAB_VALUES",
  "New visit": "ADMIN_NOTIF_TITLE_NEW_VISIT",
  "Visit moved": "ADMIN_NOTIF_TITLE_VISIT_MOVED",
  "Visit cancelled": "ADMIN_NOTIF_TITLE_VISIT_CANCELLED",
  "Online link added or changed": "ADMIN_NOTIF_TITLE_ONLINE_LINK",
  "New call-back request": "ADMIN_NOTIF_TITLE_CALLBACK",
} as const;
export type AdminNotificationTitleKey =
  | (typeof ADMIN_NOTIFICATION_TITLE_KEYS)[keyof typeof ADMIN_NOTIFICATION_TITLE_KEYS]
  | "ADMIN_NOTIF_TITLE_UNKNOWN";
export const adminNotificationTitleKey = (
  title: string,
): AdminNotificationTitleKey =>
  Object.hasOwn(ADMIN_NOTIFICATION_TITLE_KEYS, title)
    ? ADMIN_NOTIFICATION_TITLE_KEYS[
        title as keyof typeof ADMIN_NOTIFICATION_TITLE_KEYS
      ]
    : "ADMIN_NOTIF_TITLE_UNKNOWN";

/**
 * Merge a poll/page into the list: one row per id, newest first by `createdAt`
 * (not by arrival), and read is sticky so a stale poll cannot un-read a row.
 */
export function mergeNotifications(
  current: AppNotification[],
  incoming: AppNotification[],
) {
  const byId = new Map<string, AppNotification>();
  for (const item of [...current, ...incoming]) {
    const existing = byId.get(item.id);
    byId.set(
      item.id,
      existing ? { ...item, read: existing.read || item.read } : item,
    );
  }
  return [...byId.values()].sort(
    (a, b) =>
      b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
  );
}

export const unreadCountOf = (items: AppNotification[]) =>
  Math.max(0, items.filter((item) => !item.read).length);

const dayKey = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

/** "HH:MM" for items from the clinic-local current day, otherwise "DD MMM". */
export function formatNotificationTime(
  iso: string,
  now: Date,
  timeZone = DEFAULT_CLINIC_TIME_ZONE,
) {
  const date = new Date(iso);
  if (dayKey(date, timeZone) === dayKey(now, timeZone)) {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  }
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "short",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")}`;
}
