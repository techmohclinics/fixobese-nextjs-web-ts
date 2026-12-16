"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { NotificationsCard } from "@/lib/patient/notifications";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";

/**
 * Notifications & consent (ADM-034), read only: what the patient chose in the app. The ERP
 * sends nothing for a user without `notification_choice.view`, and then no card is drawn.
 * The Requests card waits for ADM-035 and ADM-036 (the ERP's `requests` is always null).
 */
export default function NotificationsConsentCard({
  patientId,
}: {
  patientId: string;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [card, setCard] = useState<NotificationsCard | null | undefined>(
    undefined,
  );
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<{ card: NotificationsCard | null }>(
        `/api/patients/${encodeURIComponent(patientId)}/notifications`,
      );
      setCard(data?.card ?? null);
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, [patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  if (error)
    return (
      <Card className="grid gap-2 p-4" role="alert">
        <p className="text-sm">{t(errorToLabelKey(error))}</p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      </Card>
    );
  if (!card) return null;

  const on = (value: boolean) => (
    <Badge variant={value ? "info" : "neutral"}>
      {t(value ? "ADMIN_PROFILE_NOTIF_ON" : "ADMIN_PROFILE_NOTIF_OFF")}
    </Badge>
  );
  const groups = [...new Set(card.choices.map((c) => c.group ?? ""))];
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-lg font-semibold">
        {t("ADMIN_PROFILE_NOTIF_TITLE")}
      </h2>
      <div className="flex items-center justify-between text-sm">
        <span>{t("ADMIN_PROFILE_NOTIF_PUSH_LABEL")}</span>
        {on(card.pushOn)}
      </div>
      {groups.map((g) => (
        <div className="grid gap-1" key={g}>
          {g ? (
            <h3 className="text-sm font-medium text-muted-foreground">{g}</h3>
          ) : null}
          {card.choices
            .filter((c) => (c.group ?? "") === g)
            .map((c) => (
              <div
                className="flex items-center justify-between text-sm"
                key={c.category}
              >
                <span>{c.label}</span>
                {on(c.on)}
              </div>
            ))}
        </div>
      ))}
      <div className="flex items-center justify-between text-sm">
        <span>{t("ADMIN_PROFILE_RESEARCH_LABEL")}</span>
        {card.researchConsent === null ? (
          <span className="text-muted-foreground">
            {t("ADMIN_PROFILE_CONSENT_NOT_RECORDED")}
          </span>
        ) : (
          <Badge variant={card.researchConsent ? "info" : "neutral"}>
            {t(
              card.researchConsent
                ? "ADMIN_PROFILE_CONSENT_GIVEN"
                : "ADMIN_PROFILE_CONSENT_WITHDRAWN",
            )}
          </Badge>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {t("ADMIN_PROFILE_NOTIF_READ_ONLY_NOTE")}
      </p>
    </Card>
  );
}
