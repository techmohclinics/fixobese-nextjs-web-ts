import { z } from "zod";

export const ALERT_KINDS = [
  "session_request",
  "plan_edited_by_admin",
  "assigned",
  "ending_soon",
  "finished",
  "no_plan",
  "inactive",
] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

const erpAlerts = z.object({
  alerts: z.array(
    z.object({
      key: z.string(),
      // A kind this version does not know is skipped, not a failure of the whole list.
      kind: z.string(),
      message: z.string(),
      patient: z.string(),
      patient_name: z.string().nullable(),
      since: z.string().nullable(),
      // Only on "ending soon" (null on every other kind). `days_left` counts today, so 1 is the
      // plan's last day; `end_date` is YYYY-MM-DD. Both always match the ERP's own sentence.
      days_left: z.number().int().nullable().optional(),
      end_date: z.string().nullable().optional(),
    }),
  ),
});

export type TrainerAlert = {
  key: string;
  kind: AlertKind;
  patientId: string;
  patientName: string | null;
  /** "Ending soon" only: days left counting today (1 = the last day). */
  daysLeft: number | null;
  /** "Ending soon" only: YYYY-MM-DD. */
  endDate: string | null;
};

/**
 * `portal.trainer.trainer_alerts`: the alerts worked out by the ERP (the rules and the
 * warning periods are the ERP's). The ERP's sentence is dropped: the screen words each kind
 * itself from the label catalogue. `patientId`, `kind` and `key` go back unchanged to dismiss.
 */
export function mapAlerts(input: unknown): TrainerAlert[] {
  return erpAlerts
    .parse(input)
    .alerts.filter((a) => (ALERT_KINDS as readonly string[]).includes(a.kind))
    .map((a) => ({
      key: a.key,
      kind: a.kind as AlertKind,
      patientId: a.patient,
      patientName: a.patient_name,
      daysLeft: a.kind === "ending_soon" ? (a.days_left ?? null) : null,
      endDate: a.kind === "ending_soon" ? (a.end_date ?? null) : null,
    }));
}

export const dismissInput = z.object({
  patient: z.string().min(1).max(140),
  kind: z.enum(ALERT_KINDS),
  key: z.string().min(1).max(140),
});
