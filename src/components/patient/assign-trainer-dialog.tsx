"use client";

import { useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { clinicToday } from "@/lib/appointments";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { PatientTrainer } from "@/lib/patient/trainer";
import { useToast } from "@/providers/toast-provider";
import DateField from "@/components/ui/date-field";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import Radio from "@/components/ui/radio";
import Select from "@/components/ui/select";

type Choice = { id: string; name: string };

/**
 * Assign or change the personal trainer (ADM-082). The trainers are the active ones of the
 * patient's clinic (from the ERP, never typed); the date is today or later. "End the current
 * plan today" sends `keep_plan` false: the ERP ends the plan running today (B21).
 * The dialog closes only after the ERP confirmed; `onDone` then reloads the header.
 */
export default function AssignTrainerDialog({
  change,
  onClose,
  onDone,
  patientId,
}: {
  patientId: string;
  /** The patient already has a trainer: the title says "Change". */
  change: boolean;
  onClose: () => void;
  onDone: (result: PatientTrainer) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const today = clinicToday();
  const [choices, setChoices] = useState<Choice[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [trainer, setTrainer] = useState("");
  const [from, setFrom] = useState(today);
  const [keepPlan, setKeepPlan] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let live = true;
    apiRequest<{ choices: Choice[] }>(
      `/api/patients/${encodeURIComponent(patientId)}/trainer/options`,
    )
      .then(({ data }) => live && setChoices(data.choices))
      .catch((failure) => live && setLoadError(failure));
    return () => {
      live = false;
    };
  }, [patientId]);

  const past = from !== "" && from < today;
  const dateError = past ? t("ADMIN_TRAINER_ASSIGN_FROM_ERROR") : undefined;
  const ready = trainer !== "" && from !== "" && !past;

  const save = async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const { data } = await apiRequest<PatientTrainer>(
        `/api/patients/${encodeURIComponent(patientId)}/trainer/assign`,
        { method: "POST", body: { trainer, effectiveFrom: from, keepPlan } },
      );
      toast({
        message: t("ADMIN_TRAINER_ASSIGN_SAVED_TOAST"),
        tone: "success",
      });
      onDone(data);
    } catch (failure) {
      const fields =
        (failure as { details?: { fields?: string[] } }).details?.fields ?? [];
      if (fields.length) {
        const next: Record<string, string> = {};
        if (fields.includes("effective_from"))
          next.from = t("ADMIN_TRAINER_ASSIGN_FROM_ERROR");
        if (fields.includes("trainer"))
          next.trainer = t("ADMIN_TRAINER_ASSIGN_SAME_ERROR");
        if (fields.includes("patient"))
          setError(t("ADMIN_TRAINER_ASSIGN_NO_CLINIC_ERROR"));
        setFieldErrors(next);
      } else setError(t(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      footer={
        <>
          <LabelButton
            disabled={busy}
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            type="button"
            variant="outline"
          />
          <LabelButton
            disabled={!ready}
            isLoading={busy}
            labelKey="ADMIN_TRAINER_ASSIGN_SAVE_BUTTON"
            onClick={() => void save()}
            type="button"
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open
      title={t(
        change
          ? "ADMIN_TRAINER_ASSIGN_TITLE_CHANGE"
          : "ADMIN_TRAINER_ASSIGN_TITLE",
      )}
    >
      <div className="grid gap-3">
        {loadError ? (
          <p className="text-sm text-destructive" role="alert">
            {t(errorToLabelKey(loadError))}
          </p>
        ) : choices && choices.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("ADMIN_TRAINER_ASSIGN_TRAINER_EMPTY")}
          </p>
        ) : (
          <label className="grid gap-1">
            <span className="font-medium">
              {t("ADMIN_TRAINER_ASSIGN_TRAINER_LABEL")}
            </span>
            <Select
              aria-invalid={fieldErrors.trainer ? true : undefined}
              disabled={busy || !choices}
              onChange={(e) => {
                setTrainer(e.target.value);
                setFieldErrors({});
              }}
              value={trainer}
            >
              <option value="">
                {t("ADMIN_TRAINER_ASSIGN_TRAINER_PLACEHOLDER")}
              </option>
              {(choices ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>
        )}
        {fieldErrors.trainer ? (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.trainer}
          </p>
        ) : null}
        <DateField
          disabled={busy}
          errorMessage={dateError ?? fieldErrors.from}
          label={t("ADMIN_TRAINER_ASSIGN_FROM_LABEL")}
          min={today}
          onChange={(iso) => {
            setFrom(iso);
            setFieldErrors({});
          }}
          required
          value={from}
        />
        <fieldset className="grid gap-2">
          <legend className="font-medium">
            {t("ADMIN_TRAINER_ASSIGN_PLAN_LABEL")}
          </legend>
          <Radio
            checked={keepPlan}
            disabled={busy}
            label={t("ADMIN_TRAINER_ASSIGN_KEEP")}
            name="trainer-plan"
            onChange={() => setKeepPlan(true)}
          />
          <Radio
            checked={!keepPlan}
            disabled={busy}
            label={t("ADMIN_TRAINER_ASSIGN_END_TODAY")}
            name="trainer-plan"
            onChange={() => setKeepPlan(false)}
          />
          <p className="text-xs text-muted-foreground">
            {t("ADMIN_TRAINER_ASSIGN_END_HELPER")}
          </p>
        </fieldset>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
