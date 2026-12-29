"use client";

import Link from "@/components/ui/app-link";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import type { AlertKind, TrainerAlert } from "@/lib/trainer/alerts";
import { useToast } from "@/providers/toast-provider";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";

const TEXT = {
  ending_soon: "TRAINER_ALERT_ENDING_SOON",
  finished: "TRAINER_ALERT_FINISHED_NO_PLAN",
  no_plan: "TRAINER_ALERT_NO_PLAN",
  session_request: "TRAINER_ALERT_SESSION_REQUEST",
  plan_edited_by_admin: "TRAINER_ALERT_ADMIN_EDIT",
  assigned: "TRAINER_ALERT_ASSIGNED",
  inactive: "TRAINER_ALERT_INACTIVE",
} as const satisfies Record<AlertKind, string>;

/**
 * Alerts on the trainer's Today (TRN-005). The ERP works the alerts out (what counts as
 * "ending soon" is its setting) and leaves out those this trainer dismissed; each alert is
 * worded here from its kind. Dismissing waits for the ERP before the alert leaves. The ERP
 * has no inactivity alerts yet (its Phase 3), and no alert history to read back.
 */
export default function TrainerAlerts() {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<TrainerAlert[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [dismissError, setDismissError] = useState<string | null>(null);
  const ticket = useRef(0);

  const load = useCallback(async () => {
    const mine = ++ticket.current;
    try {
      const { data } = await apiRequest<TrainerAlert[]>("/api/trainer/alerts");
      if (mine !== ticket.current) return;
      setAlerts(data);
      setFailed(false);
    } catch {
      if (mine === ticket.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const idOf = (a: TrainerAlert) => `${a.patientId}|${a.kind}|${a.key}`;
  const name = (a: TrainerAlert) =>
    a.patientName ?? getUiLabel("TRAINER_TODAY_NO_NAME");

  /** Ending soon says when, from the ERP's days left and end date; the other kinds are one fixed sentence. */
  const wording = (a: TrainerAlert) => {
    if (a.kind === "ending_soon" && a.daysLeft !== null && a.endDate) {
      return a.daysLeft <= 1
        ? getUiLabel("TRAINER_ALERT_ENDING_SOON_TODAY", { patient: name(a) })
        : getUiLabel("TRAINER_ALERT_ENDING_SOON_DAYS", {
            patient: name(a),
            days: a.daysLeft,
            date: formatFlagDay(a.endDate),
          });
    }
    return getUiLabel(TEXT[a.kind], { patient: name(a) });
  };

  const dismiss = async (a: TrainerAlert) => {
    if (busy) return;
    setBusy(idOf(a));
    setDismissError(null);
    try {
      await apiRequest("/api/trainer/alerts/dismiss", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: { patient: a.patientId, kind: a.kind, key: a.key },
      });
      setAlerts((cur) => (cur ?? []).filter((x) => idOf(x) !== idOf(a)));
      toast({
        message: getUiLabel("TRAINER_ALERT_DISMISSED_TOAST"),
        tone: "success",
      });
    } catch {
      setDismissError(idOf(a));
    } finally {
      setBusy(null);
    }
  };

  const count = alerts?.length ?? 0;
  return (
    <section aria-label={getUiLabel("TRAINER_ALERTS_REGION_ARIA", { count })}>
      <Card className="grid gap-2 p-4">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {getUiLabel("TRAINER_ALERTS_TITLE")}
          {count > 0 ? (
            <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
              {count}
            </span>
          ) : null}
        </h2>
        {failed ? (
          <div className="grid justify-items-start gap-2" role="alert">
            <p className="text-sm text-destructive">
              {getUiLabel("TRAINER_ALERTS_ERROR")}
            </p>
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => void load()}
              variant="outline"
            />
          </div>
        ) : null}
        {alerts && alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {getUiLabel("TRAINER_ALERTS_EMPTY")}
          </p>
        ) : null}
        {alerts && alerts.length > 0 ? (
          <ul className="grid gap-2">
            {alerts.map((a) => (
              <li
                className="flex flex-wrap items-center justify-between gap-2"
                key={idOf(a)}
              >
                <Link
                  className="min-h-11 flex-1 cursor-pointer py-2 text-sm hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-0 md:py-0"
                  href={`/patients/${encodeURIComponent(a.patientId)}`}
                >
                  {wording(a)}
                </Link>
                {a.kind === "session_request" ? (
                  <Link
                    className="inline-flex min-h-11 items-center text-sm text-primary underline md:min-h-8"
                    href="/session-dates"
                  >
                    {getUiLabel("TRAINER_ALERT_ADD_SESSION_DATE")}
                  </Link>
                ) : null}
                <LabelButton
                  aria-label={getUiLabel("TRAINER_ALERT_DISMISS_ARIA", {
                    patient: name(a),
                  })}
                  className="min-h-11 md:min-h-8"
                  disabled={busy !== null}
                  labelKey="TRAINER_ALERT_DISMISS_BUTTON"
                  onClick={() => void dismiss(a)}
                  type="button"
                  variant="outline"
                />
                {dismissError === idOf(a) ? (
                  <p className="w-full text-sm text-destructive" role="alert">
                    {getUiLabel("TRAINER_ALERT_DISMISS_ERROR")}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
    </section>
  );
}
