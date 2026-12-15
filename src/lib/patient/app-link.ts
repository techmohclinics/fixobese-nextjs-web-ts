import { z } from "zod";

const erpAccount = z.object({
  status: z.enum(["signed_up", "invited", "no_app_account"]),
  whatsapp: z.boolean().nullable(),
  can_send_link: z.boolean(),
  mobile: z.string().nullable(),
  app_link_sent_at: z.string().nullable(),
});

/** What the send-link control needs from the App account card. */
export type AppLinkState = {
  status: "signed_up" | "invited" | "no_app_account";
  /** true agreed, false said no in the app, null never asked. */
  whatsapp: boolean | null;
  canSend: boolean;
  mobile: string | null;
  sentAt: string | null;
};

export function mapAppLinkState(input: unknown): AppLinkState {
  const a = erpAccount.parse(input);
  return {
    status: a.status,
    whatsapp: a.whatsapp,
    canSend: a.can_send_link,
    mobile: a.mobile,
    sentAt: a.app_link_sent_at,
  };
}

/** Fixed codes for the refused fields of `send_app_link`; the ERP text is only read to tell two cases apart. */
export function mapSendFieldErrors(
  fields: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (fields.patient_agreed)
    out.patientAgreed = /said no/i.test(fields.patient_agreed)
      ? "declined"
      : "not_agreed";
  if (fields.patient) out.patient = "not_configured";
  return out;
}

/** "N minutes" up to two hours, then whole hours rounded up (never "1 hours"). */
export function waitParts(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return minutes < 120
    ? { unit: "minutes" as const, n: minutes }
    : { unit: "hours" as const, n: Math.ceil(minutes / 60) };
}
