import { z } from "zod";

export const REQUEST_STATUSES = [
  "pending",
  "New",
  "Contacted",
  "Session booked",
  "Closed",
] as const;
export type RequestFilter = (typeof REQUEST_STATUSES)[number];
export type RequestStatus = "New" | "Contacted" | "Session booked" | "Closed";
export type PlanStatus = "Active" | "Ending soon" | "Finished" | "No plan";
export const CLOSE_NOTE_MAX = 300;

const row = z.object({
  id: z.string(),
  patient: z.string(),
  patient_name: z.string(),
  clinic: z.string(),
  clinic_name: z.string().nullable().optional(),
  trainer: z.string().nullable(),
  plan_status: z.string(),
  status: z.string(),
  requested_at: z.string(),
  contacted_at: z.string().nullable().optional(),
  booked_at: z.string().nullable().optional(),
  closed_at: z.string().nullable().optional(),
  close_note: z.string().nullable().optional(),
});
const list = z.object({
  requests: z.array(row),
  count: z.number(),
  new: z.number(),
});

export type SessionRequest = {
  id: string;
  patientId: string;
  patientName: string;
  /** The patient's clinic today (an ID). */
  clinic: string;
  /** The clinic's name (guide v4); null from an older server. */
  clinicName: string | null;
  trainer: string | null;
  planStatus: PlanStatus;
  status: RequestStatus;
  requestedAt: string;
  closeNote: string | null;
};
export type SessionRequestList = {
  rows: SessionRequest[];
  total: number;
  /** New requests in the user's clinics, whatever the filter. */
  newCount: number;
};

const STATUS: RequestStatus[] = [
  "New",
  "Contacted",
  "Session booked",
  "Closed",
];
const PLAN: PlanStatus[] = ["Active", "Ending soon", "Finished", "No plan"];
const toRow = (r: z.infer<typeof row>): SessionRequest => ({
  id: r.id,
  patientId: r.patient,
  patientName: r.patient_name,
  clinic: r.clinic,
  clinicName: r.clinic_name ?? null,
  trainer: r.trainer,
  planStatus: PLAN.find((p) => p === r.plan_status) ?? "No plan",
  status: STATUS.find((s) => s === r.status) ?? "New",
  requestedAt: r.requested_at,
  closeNote: r.close_note ?? null,
});

export const mapSessionRequests = (data: unknown): SessionRequestList => {
  const d = list.parse(data);
  return { rows: d.requests.map(toRow), total: d.count, newCount: d.new };
};
/** The three actions answer with the request as one list row. */
export const mapSessionRequest = (data: unknown): SessionRequest =>
  toRow(row.parse(data));

/** Open means New or Contacted: those are the ones with actions. */
export const isOpen = (r: Pick<SessionRequest, "status">) =>
  r.status === "New" || r.status === "Contacted";
