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
    }),
  ),
});

export type TrainerAlert = {
  key: string;
  kind: AlertKind;
  patientId: string;
  patientName: string | null;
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
    }));
}

export const dismissInput = z.object({
  patient: z.string().min(1).max(140),
  kind: z.enum(ALERT_KINDS),
  key: z.string().min(1).max(140),
});
