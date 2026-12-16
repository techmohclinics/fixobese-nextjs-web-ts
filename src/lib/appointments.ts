import { z } from "zod";

export const APPT_TABS = ["upcoming", "today", "past", "cancelled"] as const;
export type ApptTab = (typeof APPT_TABS)[number];
export const APPT_SERVICES = [
  "all",
  "endocrinologist",
  "nutritionist",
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
      service: r.practitioner.service ?? null,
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
        service: r.same_visit.practitioner.service ?? null,
        startsAt: r.same_visit.starts_at,
      },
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
