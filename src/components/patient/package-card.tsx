"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { formatClinicDate } from "@/lib/patient/datetime";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  packageDay,
  trialReasonKey,
  usageLabelKey,
  type PackageCardData,
  type PackageView,
} from "@/lib/patient/package";
import { useToast } from "@/providers/toast-provider";
import { useConfirm } from "@/providers/confirm-provider";
import AssignPackageDialog from "@/components/patient/assign-package-dialog";
import ChangeEndDateDialog from "@/components/patient/change-end-date-dialog";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import Switch from "@/components/ui/switch";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

/**
 * Package card of a patient (ADM-031, ADM-078, END-012): the current package, its usage, the
 * dietitian trial switch and the buttons the ERP says this caller may use (`actions`, never
 * a role check). Every change shows only after the ERP confirmed, from the card it returns.
 */
export default function PackageCard({ patientId }: { patientId: string }) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const base = `/api/patients/${encodeURIComponent(patientId)}/package`;
  const [view, setView] = useState<PackageView | null>(null);
  const [failed, setFailed] = useState(false);
  const [dialog, setDialog] = useState<"assign" | "end" | null>(null);
  const confirm = useConfirm();
  const [completeBusy, setCompleteBusy] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const [trialBusy, setTrialBusy] = useState(false);
  const [trialError, setTrialError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<PackageView>(base);
      setView(data);
    } catch {
      setFailed(true);
    }
  }, [base]);
  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_PROFILE_PACKAGE_LOAD_ERROR")}
        </p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      </Card>
    );
  if (!view) return <SkeletonCard lines={5} />;

  const { actions, current } = view;
  const saved = (next: PackageView) => {
    setView(next);
    setDialog(null);
    toast({ message: t("ADMIN_PATIENT_PACKAGE_SAVED_TOAST"), tone: "success" });
  };

  /** Mark completed or undo it (decision 0135): asks first, then waits for the ERP; a stale card reloads. */
  const completion = async (kind: "complete" | "undo") => {
    if (!current || completeBusy) return;
    const go =
      kind === "complete"
        ? ({
            titleKey: "ADMIN_PACKAGE_COMPLETE_CONFIRM_TITLE",
            messageKey: "ADMIN_PACKAGE_COMPLETE_CONFIRM_BODY",
            confirmKey: "ADMIN_PACKAGE_COMPLETE_CONFIRM_BUTTON",
          } as const)
        : ({
            titleKey: "ADMIN_PACKAGE_UNDO_CONFIRM_TITLE",
            messageKey: "ADMIN_PACKAGE_UNDO_CONFIRM_BODY",
            confirmKey: "ADMIN_PACKAGE_UNDO_CONFIRM_BUTTON",
          } as const);
    if ((await confirm(go)) !== "confirmed") return;
    setCompleteBusy(true);
    setCompleteError(null);
    try {
      const { data } = await apiRequest<PackageView>(
        `${base}/${kind === "complete" ? "complete" : "undo-completion"}`,
        {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
          body: { expectedModified: current.modified },
        },
      );
      setView(data);
      toast({
        message: t(
          kind === "complete"
            ? "ADMIN_PACKAGE_COMPLETED_TOAST"
            : "ADMIN_PACKAGE_UNDONE_TOAST",
        ),
        tone: "success",
      });
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      setCompleteError(
        t(
          code === "conflict" || code === "validation_error"
            ? "ADMIN_PACKAGE_COMPLETE_REFUSED"
            : errorToLabelKey(failure),
        ),
      );
      void load();
    } finally {
      setCompleteBusy(false);
    }
  };

  const setTrial = async (selected: boolean) => {
    if (trialBusy) return;
    setTrialBusy(true);
    setTrialError(null);
    try {
      const { data } = await apiRequest<PackageView>(`${base}/trial`, {
        method: "POST",
        body: { selected },
      });
      setView(data);
      toast({
        message: t("ADMIN_PACKAGE_TRIAL_SAVED_TOAST"),
        tone: "success",
      });
    } catch (failure) {
      setTrialError(t(errorToLabelKey(failure)));
      void load();
    } finally {
      setTrialBusy(false);
    }
  };

  const endChip = (c: PackageCardData) =>
    c.status === "Completed" ? (
      <Badge variant="neutral">
        {c.completedAt
          ? t("ADMIN_PROFILE_PACKAGE_COMPLETED_ON", {
              date: formatClinicDate(c.completedAt),
              name: c.completedByName ?? t("PATIENT_VALUE_NONE_LABEL"),
            })
          : t("ADMIN_PROFILE_PACKAGE_COMPLETED_BADGE")}
      </Badge>
    ) : c.status === "Not started" ? (
      <Badge variant="info">
        {t("ADMIN_PROFILE_PACKAGE_STARTS_ON", {
          date: packageDay(c.startDate),
        })}
      </Badge>
    ) : c.endDate < view.today ? (
      // The end date passing does not complete a package: it stays Active (decision 0135).
      <Badge variant="warning">{t("ADMIN_PROFILE_PACKAGE_DATE_PASSED")}</Badge>
    ) : c.endsInDays === 0 ? (
      <Badge variant="warning">{t("ADMIN_PROFILE_PACKAGE_ENDS_TODAY")}</Badge>
    ) : c.endsInDays !== null ? (
      <Badge variant="info">
        {c.endsInDays === 1
          ? t("ADMIN_PROFILE_PACKAGE_ENDS_IN_ONE_LABEL")
          : t("ADMIN_PROFILE_PACKAGE_ENDS_IN_LABEL", { days: c.endsInDays })}
      </Badge>
    ) : null;

  const hasTrialRow =
    !!current &&
    (current.dietitianTrial ||
      current.usage.some((u) => u.service === "dietitian" && u.trial));
  const reason = current ? trialReasonKey(current.trialUnavailable) : null;
  const trialOn = !!current?.dietitianTrial;
  const trialEnabled = !!current && (trialOn || current.trialSelectable);

  return (
    <Card className="grid gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {t("ADMIN_PROFILE_PACKAGE_TITLE")}
        </h2>
        <div className="flex gap-2">
          {current && actions.canChangeEndDate ? (
            <LabelButton
              labelKey="ADMIN_PROFILE_PACKAGE_CHANGE_END_BUTTON"
              onClick={() => setDialog("end")}
              variant="outline"
            />
          ) : null}
          {current && actions.canComplete ? (
            <LabelButton
              disabled={completeBusy}
              labelKey="ADMIN_PACKAGE_COMPLETE_BUTTON"
              onClick={() => void completion("complete")}
              variant="outline"
            />
          ) : null}
          {current && actions.canUndo ? (
            <LabelButton
              disabled={completeBusy}
              labelKey="ADMIN_PACKAGE_UNDO_COMPLETION_BUTTON"
              onClick={() => void completion("undo")}
              variant="outline"
            />
          ) : null}
          {actions.canAssign ? (
            <LabelButton
              labelKey="ADMIN_PATIENT_PACKAGE_ASSIGN_BUTTON"
              onClick={() => setDialog("assign")}
              variant="outline"
            />
          ) : null}
        </div>
      </div>
      {completeError ? (
        <p className="text-sm text-destructive" role="alert">
          {completeError}
        </p>
      ) : null}
      {current ? (
        <div className="grid gap-3 text-sm">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-medium">
              {t("ADMIN_PROFILE_PACKAGE_NAME_LABEL", {
                name: current.name,
                months: current.months,
              })}
            </span>
            {endChip(current)}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">
              {t("ADMIN_PROFILE_PACKAGE_START_LABEL")}
            </dt>
            <dd>{packageDay(current.startDate)}</dd>
            <dt className="text-muted-foreground">
              {t("ADMIN_PROFILE_PACKAGE_END_LABEL")}
            </dt>
            <dd>{packageDay(current.endDate)}</dd>
            {current.usage.map((u) => (
              <div className="contents" key={`${u.service}-${u.trial}`}>
                <dt className="text-muted-foreground">{t(usageLabelKey(u))}</dt>
                <dd>
                  {t("ADMIN_PROFILE_PACKAGE_USED_LABEL", {
                    used: u.used,
                    total: u.included,
                  })}
                </dd>
              </div>
            ))}
          </dl>
          {hasTrialRow ? (
            actions.canSetTrial ? (
              <div className="grid gap-1">
                <Switch
                  checked={trialOn}
                  disabled={trialBusy || !trialEnabled}
                  label={t("ADMIN_PACKAGE_TRIAL_SWITCH_LABEL")}
                  onChange={(e) => void setTrial(e.target.checked)}
                />
                {!trialEnabled && reason ? (
                  <p className="text-xs text-muted-foreground">{t(reason)}</p>
                ) : null}
                {trialError ? (
                  <p className="text-xs text-destructive" role="alert">
                    {trialError}
                  </p>
                ) : null}
              </div>
            ) : (
              <p>
                {t(
                  trialOn
                    ? "ADMIN_PACKAGE_TRIAL_SELECTED_LABEL"
                    : "ADMIN_PACKAGE_TRIAL_NOT_SELECTED_LABEL",
                )}
              </p>
            )
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_PROFILE_PACKAGE_EMPTY")}
        </p>
      )}
      {dialog === "assign" ? (
        <AssignPackageDialog
          base={base}
          onClose={() => setDialog(null)}
          onDone={saved}
          view={view}
        />
      ) : null}
      {dialog === "end" && current ? (
        <ChangeEndDateDialog
          base={base}
          current={current}
          onClose={() => setDialog(null)}
          onDone={saved}
          onStale={(next) => setView(next)}
        />
      ) : null}
    </Card>
  );
}
