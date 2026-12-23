import { z } from "zod";

const rowSchema = z.object({
  appointment: z.string(),
  starts_at: z.string(),
  minutes: z.number().int(),
  patient: z.object({ id: z.string(), name: z.string() }),
  mode: z.string(),
  link: z.object({ provider: z.string().nullish() }).nullable(),
  link_pending: z.boolean(),
  status: z.string(),
  can_mark_attended: z.boolean(),
  // W2 (guide v5): "2 of 3 endocrinologist visits", "The nutritionist trial", or null.
  uses: z.string().nullish(),
  trial: z.boolean().nullish(),
});
const listSchema = z.object({
  today: z.object({ count: z.number().int(), rows: z.array(rowSchema) }),
  upcoming: z.object({
    count: z.number().int(),
    page: z.number().int(),
    page_size: z.number().int(),
    rows: z.array(rowSchema),
  }),
});

export type ConsultationStatus =
  "ATTENDED" | "DUE_NOW" | "AWAITING_OUTCOME" | "DIDNT_ATTEND" | "OPEN";
export type ConsultationRow = {
  id: string;
  startsAt: string;
  minutes: number;
  patient: { id: string; name: string };
  online: boolean;
  /** `null` = in person, or online with no link yet (see `linkPending`). The URL itself only comes from `join`. */
  provider: "google_meet" | "zoom" | null;
  linkPending: boolean;
  status: ConsultationStatus;
  canMarkAttended: boolean;
  /** What the visit counts against ("2 of 3 endocrinologist visits"), or null. */
  uses: string | null;
};
export type ConsultationList = {
  today: { count: number; rows: ConsultationRow[] };
  upcoming: {
    count: number;
    page: number;
    pageSize: number;
    rows: ConsultationRow[];
  };
};

const STATUS: Record<string, ConsultationStatus> = {
  Attended: "ATTENDED",
  "Due now": "DUE_NOW",
  "Awaiting Outcome": "AWAITING_OUTCOME",
  "Didn't Attend": "DIDNT_ATTEND",
};

const mapRow = (r: z.infer<typeof rowSchema>): ConsultationRow => ({
  id: r.appointment,
  startsAt: r.starts_at,
  minutes: r.minutes,
  patient: r.patient,
  online: r.mode === "online",
  provider:
    r.link?.provider === "zoom"
      ? "zoom"
      : r.link?.provider === "google_meet"
        ? "google_meet"
        : null,
  linkPending: r.link_pending,
  status: STATUS[r.status] ?? "OPEN",
  canMarkAttended: r.can_mark_attended,
  uses: r.uses ?? null,
});

/** `portal.scheduling.consultations`: the signed-in consultant's own visits. */
export function mapConsultations(input: unknown): ConsultationList {
  const d = listSchema.parse(input);
  return {
    today: { count: d.today.count, rows: d.today.rows.map(mapRow) },
    upcoming: {
      count: d.upcoming.count,
      page: d.upcoming.page,
      pageSize: d.upcoming.page_size,
      rows: d.upcoming.rows.map(mapRow),
    },
  };
}

/** Minutes until the start, floored; `null` once it has started. */
export function minutesUntil(startsAt: string, now: Date) {
  const ms = new Date(startsAt).getTime() - now.getTime();
  return ms <= 0 ? null : Math.max(1, Math.floor(ms / 60_000));
}
