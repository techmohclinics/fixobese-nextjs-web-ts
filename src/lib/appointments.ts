import { z } from "zod";
import { serviceKey } from "@/lib/service-key";

export const APPT_TABS = ["upcoming", "today", "past", "cancelled"] as const;
export type ApptTab = (typeof APPT_TABS)[number];
export const APPT_SERVICES = [
  "all",
  "endocrinologist",
  "dietitian",
  "gym_trainer",
  "counselling",
] as const;
export type ApptService = (typeof APPT_SERVICES)[number];

const person = z.object({
  id: z.string(),
  name: z.string().nullable(),
  role: z.string().nullable().optional(),
  service: z.string().nullable().optional(),
});
const row = z.object({
  appointment: z.string(),
  patient: z.object({ id: z.string(), name: z.string().nullable() }),
  practitioner: person,
  starts_at: z.string(),
  minutes: z.number(),
  attend: z.object({
    mode: z.string(),
    clinic: z.object({ id: z.string(), name: z.string() }),
    link: z.object({ provider: z.string().nullish() }).nullable(),
  }),
  booked_by: z.string(),
  status: z.string(),
  patient_can_change: z
    .object({ state: z.string(), until: z.string().nullable() })
    .nullable(),
  same_visit: z
    .object({
      practitioner: person,
      starts_at: z.string(),
    })
    .nullable(),
  /** B17: what the visit used from the package; null when not counted. */
  trial: z.boolean().nullish(),
  uses: z.string().nullish(),
});
const list = z.object({
  counts: z.object({
    upcoming: z.number(),
    today: z.number(),
    past: z.number(),
    cancelled: z.number(),
  }),
  needing_outcome: z.number(),
  page: z.number(),
  page_size: z.number(),
  total: z.number(),
  rows: z.array(row),
});

export type ApptStatus =
  | "Booked"
  | "Moved"
  | "Awaiting Outcome"
  | "Completed"
  | "Didn't Attend"
  | "Cancelled";
export type ApptRow = {
  id: string;
  /** `name` is null when the patient record is missing. */
  patient: { id: string; name: string | null };
  service: string | null;
  practitionerName: string;
  startsAt: string;
  minutes: number;
  online: boolean;
  clinic: string;
  /** Online visits only: null = no link yet. The URL itself is never sent to the browser. */
  provider: "google_meet" | "zoom" | "other" | null;
  bookedBy: "App" | "Clinic";
  status: ApptStatus | string;
  canChange: { state: string; until: string | null } | null;
  sameVisit: { service: string | null; startsAt: string } | null;
  /** The ERP's own words for what the visit used ("1 of 3 endocrinologist visits"); null when unknown. */
  uses: string | null;
  /** true = the package's free trial, false = a session, null = not counted against a package. */
  trial: boolean | null;
};
export type ApptList = {
  counts: Record<ApptTab, number>;
  needingOutcome: number;
  page: number;
  pageSize: number;
  total: number;
  rows: ApptRow[];
};

export const mapAppointments = (data: unknown): ApptList => {
  const d = list.parse(data);
  return {
    counts: d.counts,
    needingOutcome: d.needing_outcome,
    page: d.page,
    pageSize: d.page_size,
    total: d.total,
    rows: d.rows.map((r) => ({
      id: r.appointment,
      patient: r.patient,
      service: serviceKey(r.practitioner.service ?? null),
      practitionerName: r.practitioner.name ?? r.practitioner.id,
      startsAt: r.starts_at,
      minutes: r.minutes,
      online: r.attend.mode === "online",
      clinic: r.attend.clinic.name,
      provider: r.attend.link
        ? r.attend.link.provider === "zoom"
          ? "zoom"
          : r.attend.link.provider === "google_meet"
            ? "google_meet"
            : "other"
        : null,
      bookedBy: r.booked_by === "App" ? "App" : "Clinic",
      status: r.status,
      canChange: r.patient_can_change,
      sameVisit: r.same_visit && {
        service: serviceKey(r.same_visit.practitioner.service ?? null),
        startsAt: r.same_visit.starts_at,
      },
      uses: r.uses ?? null,
      trial: r.trial ?? null,
    })),
  };
};

const CLINIC_TZ = "Asia/Kolkata";
/** "15 Dec · 4:30 PM" in clinic time. */
export const formatWhen = (iso: string) => {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: CLINIC_TZ,
  }).format(d);
  return `${day} · ${clockTime(iso)}`;
};
export const clockTime = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: CLINIC_TZ,
  }).format(new Date(iso));

/** Hours or days until the start; null once it has started. */
export const untilStart = (iso: string, now: Date) => {
  const minutes = Math.floor((new Date(iso).getTime() - now.getTime()) / 60000);
  if (minutes <= 0) return null;
  if (minutes < 60 * 24)
    return { unit: "h" as const, n: Math.max(1, Math.round(minutes / 60)) };
  return { unit: "d" as const, n: Math.round(minutes / (60 * 24)) };
};

const detail = z.object({
  appointment: z.string(),
  service: z.string().nullish(),
  patient: z.object({
    id: z.string(),
    name: z.string().nullable(),
    mobile: z.string().nullish(),
  }),
  practitioner: person,
  starts_at: z.string(),
  ends_at: z.string().nullish(),
  minutes: z.number(),
  attend: z.object({
    mode: z.string(),
    clinic: z.object({ id: z.string(), name: z.string() }),
    link: z
      .object({
        provider: z.string().nullish(),
        url: z.string().nullish(),
      })
      .nullable(),
  }),
  booked_by: z.string(),
  status: z.string(),
  patient_can_change: z
    .object({ state: z.string(), until: z.string().nullable() })
    .nullable(),
  same_visit: z
    .object({ practitioner: person, starts_at: z.string() })
    .nullable(),
  trial: z.boolean().nullish(),
  uses: z.string().nullish(),
  cancelled: z
    .object({ by: z.string(), reason: z.string().nullable() })
    .nullable(),
  history: z.array(
    z.object({
      at: z.string(),
      by: z.string().nullable(),
      through: z.string(),
      action: z.string(),
      from_time: z.string().nullable(),
      to_time: z.string().nullable(),
    }),
  ),
});

export type ApptDetail = {
  id: string;
  patient: { id: string; name: string | null; mobile: string | null };
  service: string | null;
  /** What `free_slots` and `book` call `appointment_type` (the visit's own type). */
  appointmentType: string;
  practitionerId: string;
  practitionerName: string;
  startsAt: string;
  minutes: number;
  online: boolean;
  clinic: string;
  clinicId: string;
  provider: "google_meet" | "zoom" | "other" | null;
  /** Only the front desk of the clinic (or the visit's own practitioner) gets it from the ERP. */
  linkUrl: string | null;
  bookedBy: "App" | "Clinic";
  status: string;
  canChange: { state: string; until: string | null } | null;
  sameVisit: {
    service: string | null;
    practitionerName: string;
    startsAt: string;
  } | null;
  cancelled: { by: string; reason: string | null } | null;
  uses: string | null;
  trial: boolean | null;
  history: {
    at: string;
    by: string | null;
    through: string;
    action: string;
    fromTime: string | null;
    toTime: string | null;
  }[];
};

export const mapAppointmentDetail = (data: unknown): ApptDetail => {
  const d = detail.parse(data);
  return {
    id: d.appointment,
    patient: {
      id: d.patient.id,
      name: d.patient.name,
      mobile: d.patient.mobile ?? null,
    },
    service: serviceKey(d.practitioner.service ?? null),
    appointmentType: d.service ?? "",
    practitionerId: d.practitioner.id,
    practitionerName: d.practitioner.name ?? d.practitioner.id,
    startsAt: d.starts_at,
    minutes: d.minutes,
    online: d.attend.mode === "online",
    clinic: d.attend.clinic.name,
    clinicId: d.attend.clinic.id,
    provider: d.attend.link
      ? d.attend.link.provider === "zoom"
        ? "zoom"
        : d.attend.link.provider === "google_meet"
          ? "google_meet"
          : "other"
      : null,
    linkUrl: d.attend.link?.url ?? null,
    bookedBy: d.booked_by === "App" ? "App" : "Clinic",
    status: d.status,
    canChange: d.patient_can_change,
    sameVisit: d.same_visit && {
      service: serviceKey(d.same_visit.practitioner.service ?? null),
      practitionerName:
        d.same_visit.practitioner.name ?? d.same_visit.practitioner.id,
      startsAt: d.same_visit.starts_at,
    },
    cancelled: d.cancelled,
    uses: d.uses ?? null,
    trial: d.trial ?? null,
    history: d.history.map((h) => ({
      at: h.at,
      by: h.by,
      through: h.through,
      action: h.action,
      fromTime: h.from_time,
      toTime: h.to_time,
    })),
  };
};

/** "Mon, 5 Oct 2026" in clinic time. */
export const formatFullDay = (iso: string) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: CLINIC_TZ,
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
};

const freeDays = z.object({
  days: z.array(z.object({ date: z.string(), free: z.boolean() })),
  next_day: z.string().nullable(),
});
export type FreeDays = {
  days: { date: string; free: boolean }[];
  nextDay: string | null;
};
export const mapFreeDays = (data: unknown): FreeDays => {
  const d = freeDays.parse(data);
  return { days: d.days, nextDay: d.next_day };
};

const freeSlots = z.object({
  day: z.string(),
  slots: z.array(
    z.object({
      starts_at: z.string(),
      free: z.boolean(),
      minutes: z.number(),
      online: z.boolean(),
    }),
  ),
});
export type FreeSlots = {
  day: string;
  /** `startsAt` is the ERP's UTC time; it is sent back to `move` and `book` exactly as received. */
  slots: { startsAt: string; free: boolean; minutes: number }[];
};
export const mapFreeSlots = (data: unknown): FreeSlots => {
  const d = freeSlots.parse(data);
  return {
    day: d.day,
    slots: d.slots.map((s) => ({
      startsAt: s.starts_at,
      free: s.free,
      minutes: s.minutes,
    })),
  };
};

export const CANCEL_REASONS = [
  "Something came up",
  "I want a different time",
  "I no longer need it",
  "Any other reason",
  "Doctor unavailable",
  "Clinic closed that day",
] as const;

const dayView = z.object({
  clinic: z.string(),
  days: z.array(z.string()),
  day: z.string(),
  columns: z.array(
    z.object({
      practitioner: person,
      visits: z.array(
        z.object({
          appointment: z.string(),
          starts_at: z.string(),
          minutes: z.number(),
          patient: z.object({ id: z.string(), name: z.string().nullable() }),
          mode: z.string(),
          status: z.string(),
          link_pending: z.boolean(),
        }),
      ),
    }),
  ),
});
export type DayView = {
  clinic: string;
  days: string[];
  day: string;
  columns: {
    practitionerId: string;
    practitionerName: string;
    service: string | null;
    visits: {
      id: string;
      startsAt: string;
      minutes: number;
      patientName: string | null;
      online: boolean;
      status: string;
      linkPending: boolean;
    }[];
  }[];
};
export const mapDayView = (data: unknown): DayView => {
  const d = dayView.parse(data);
  return {
    clinic: d.clinic,
    days: d.days,
    day: d.day,
    columns: d.columns.map((c) => ({
      practitionerId: c.practitioner.id,
      practitionerName: c.practitioner.name ?? c.practitioner.id,
      service: serviceKey(c.practitioner.service ?? null),
      visits: [...c.visits]
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
        .map((v) => ({
          id: v.appointment,
          startsAt: v.starts_at,
          minutes: v.minutes,
          patientName: v.patient.name,
          online: v.mode === "online",
          status: v.status,
          linkPending: v.link_pending,
        })),
    })),
  };
};

/** Today's date (YYYY-MM-DD) in clinic time. */
export const clinicToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: CLINIC_TZ }).format(now);

/**
 * Local check of a pasted meeting link (ADM-072). The ERP checks again and rebuilds the link;
 * this only saves a round trip for the obvious mistakes. Returns true when it looks usable.
 */
export const isMeetingLink = (value: string): boolean => {
  const text = value.trim();
  if (
    text.length === 0 ||
    text.length > 500 ||
    /\s/.test(text) ||
    text.includes(String.fromCharCode(92))
  )
    return false;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port || url.username) return false;
  if (url.hostname === "meet.google.com")
    return /^\/[a-z-]+$/i.test(url.pathname);
  if (url.hostname === "zoom.us" || url.hostname.endsWith(".zoom.us"))
    return /^\/j\/\d+\/?$/.test(url.pathname);
  return false;
};
