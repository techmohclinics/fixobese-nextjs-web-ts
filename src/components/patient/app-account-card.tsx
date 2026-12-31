"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  formatMobile,
  type AppAccount,
  type ConsentView,
} from "@/lib/patient/app-account";
import { formatClinicDateTime } from "@/lib/patient";
import type { PlainUiLabelKey } from "@/types";
import SendAppLink from "@/components/patient/send-app-link";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

const STATUS = {
  signed_up: ["ADMIN_APP_ACCOUNT_SIGNED_UP_BADGE", "success"],
  invited: ["ADMIN_APP_ACCOUNT_INVITED_BADGE", "warning"],
  no_app_account: ["ADMIN_APP_ACCOUNT_NONE_BADGE", "neutral"],
} as const;
const JOINED: Record<string, PlainUiLabelKey> = {
  app: "ADMIN_APP_ACCOUNT_JOINED_APP",
  clinic_then_app: "ADMIN_APP_ACCOUNT_JOINED_CLINIC_THEN_APP",
  clinic_link_sent: "ADMIN_APP_ACCOUNT_JOINED_LINK_SENT",
  clinic: "ADMIN_APP_ACCOUNT_JOINED_CLINIC",
};

/**
 * App account & consent (ADM-015): how the patient came to the app, their consent and, for
 * someone without an app user, Send / Resend App Link (ADM-016). Loads on its own, so a
 * failure here leaves the rest of Patient details alone. Staff can only read the consent.
 */
export default function AppAccountCard({ patientId }: { patientId: string }) {
  const { getUiLabel } = useUiLabels();
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [error, setError] = useState(false);
  const [consent, setConsent] = useState<ConsentView | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<AppAccount>(
        `/api/patients/${encodeURIComponent(patientId)}/app-account`,
      );
      setAccount(data);
      setError(false);
      if (!data.consent) {
        setConsent(null);
        return;
      }
      try {
        const view = await apiRequest<ConsentView>(
          `/api/patients/${encodeURIComponent(patientId)}/consent`,
        );
        setConsent(view.data);
      } catch {
        // 404 = not accepted yet: no button. A failed read hides it too; the card still shows.
        setConsent(null);
      }
    } catch {
      setError(true);
    }
  }, [patientId]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const row = (label: PlainUiLabelKey, value: React.ReactNode) => (
    <div className="grid gap-0.5 sm:grid-cols-[12rem_1fr]">
      <dt className="text-muted-foreground">{getUiLabel(label)}</dt>
      <dd>{value}</dd>
    </div>
  );
  const dash = getUiLabel("PATIENT_VALUE_NONE_LABEL");
  const when = (iso: string | null) => (iso ? formatClinicDateTime(iso) : dash);

  return (
    <Card className="grid gap-3 p-4 md:col-span-2">
      <div>
        <h2 className="text-base font-semibold">
          {getUiLabel("ADMIN_APP_ACCOUNT_TITLE")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {getUiLabel("ADMIN_APP_ACCOUNT_SUBTITLE")}
        </p>
      </div>
      {error ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-sm text-destructive">
            {getUiLabel("ADMIN_APP_ACCOUNT_LOAD_ERROR")}
          </p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      ) : null}
      {account ? (
        <>
          <dl className="grid gap-2 text-sm">
            {row(
              "ADMIN_APP_ACCOUNT_STATUS_LABEL",
              <Badge variant={STATUS[account.status][1]}>
                {getUiLabel(STATUS[account.status][0])}
              </Badge>,
            )}
            {row(
              "ADMIN_APP_ACCOUNT_JOINED_LABEL",
              account.joined ? getUiLabel(JOINED[account.joined]) : dash,
            )}
            {row(
              "ADMIN_APP_ACCOUNT_MOBILE_LABEL",
              account.mobile ? formatMobile(account.mobile) : dash,
            )}
            {account.status === "signed_up"
              ? row(
                  "ADMIN_APP_ACCOUNT_SIGNED_UP_LABEL",
                  when(account.signedUpAt),
                )
              : null}
            {row(
              "ADMIN_APP_ACCOUNT_CONSENT_LABEL",
              <span className="flex flex-wrap items-center gap-2">
                {account.consent
                  ? getUiLabel("ADMIN_APP_ACCOUNT_CONSENT_ACCEPTED", {
                      date: formatClinicDateTime(account.consent.acceptedAt),
                      version: account.consent.version,
                    })
                  : getUiLabel("ADMIN_APP_ACCOUNT_CONSENT_NOT_YET")}
                {consent ? (
                  <LabelButton
                    labelKey="ADMIN_APP_ACCOUNT_VIEW_CONSENT_BUTTON"
                    onClick={() => setOpen(true)}
                    variant="outline"
                  />
                ) : null}
              </span>,
            )}
            {account.status === "signed_up"
              ? row(
                  "ADMIN_APP_ACCOUNT_REMINDERS_LABEL",
                  account.reminders === "Allowed"
                    ? getUiLabel("ADMIN_APP_ACCOUNT_REMINDERS_ALLOWED")
                    : account.reminders === "Not now"
                      ? getUiLabel("ADMIN_APP_ACCOUNT_REMINDERS_NOT_NOW")
                      : dash,
                )
              : null}
            {account.status === "invited"
              ? row(
                  "ADMIN_APP_ACCOUNT_LINK_SENT_LABEL",
                  when(account.linkSentAt),
                )
              : null}
            {account.status === "signed_up"
              ? row(
                  "ADMIN_APP_ACCOUNT_LAST_ACTIVE_LABEL",
                  when(account.lastActiveAt),
                )
              : null}
          </dl>
          <SendAppLink
            onSent={() => void load()}
            onStale={() => void load()}
            patientId={patientId}
            state={{
              canSend: account.canSendLink,
              mobile: account.mobile,
              status: account.status,
              whatsapp: account.whatsapp,
            }}
          />
        </>
      ) : null}
      <Dialog
        footer={
          <LabelButton
            labelKey="COMMON_BUTTON_CLOSE"
            onClick={() => setOpen(false)}
            variant="outline"
          />
        }
        onOpenChange={setOpen}
        open={open && consent !== null}
        title={getUiLabel("ADMIN_CONSENT_DIALOG_TITLE")}
      >
        {consent ? (
          <div className="grid gap-3 text-sm">
            {(
              [
                ["ADMIN_CONSENT_DIALOG_WHAT_WE_COLLECT", consent.collect],
                ["ADMIN_CONSENT_DIALOG_WHY", consent.why],
                ["ADMIN_CONSENT_DIALOG_WHO_SEES", consent.whoSees],
              ] as const
            ).map(([label, items]) =>
              items.length ? (
                <section className="grid gap-1" key={label}>
                  <h3 className="font-semibold">{getUiLabel(label)}</h3>
                  <ul className="list-disc pl-5">
                    {items.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              ) : null,
            )}
            {consent.other.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="text-muted-foreground">
              {getUiLabel("ADMIN_CONSENT_DIALOG_ACCEPTED_LINE", {
                date: formatClinicDateTime(consent.acceptedAt),
                version: consent.version ?? "",
              })}
            </p>
          </div>
        ) : null}
      </Dialog>
    </Card>
  );
}
