"use client";

import { useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  END_NOTE_MAX,
  END_REASONS,
  EXTEND_MAX,
  EXTEND_MIN,
  isWeeks,
  type EndReason,
} from "@/lib/patient/plan-manage-rules";
import type { PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import { refusalText } from "@/components/appointments/refusal";
import { ActionDialog, failText } from "@/components/records/record-actions";
import Input from "@/components/ui/input";
import Radio from "@/components/ui/radio";
import Textarea from "@/components/ui/textarea";

type Props = {
  planId: string;
  planName: string;
  /** The plan's `modified`: the ERP refuses a stale one. */
  modified: string;
  onClose: () => void;
  /** After the ERP confirmed: the plan reloads. */
  onDone: () => void;
};

const REASON_LABEL: Record<EndReason, PlainUiLabelKey> = {
  "Patient stopped training": "ADMIN_PLAN_END_REASON_STOPPED",
  "Replaced by new plan": "ADMIN_PLAN_END_REASON_REPLACED",
  "Medical advice": "ADMIN_PLAN_END_REASON_MEDICAL",
  Other: "ADMIN_PLAN_END_REASON_OTHER",
};

/** End plan (ADM-086): a reason is required; "Other" needs text. Closes only after the ERP confirmed. */
export function EndPlanDialog({
  modified,
  onClose,
  onDone,
  planId,
  planName,
}: Props) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const key = useRef(crypto.randomUUID());
  const [reason, setReason] = useState<EndReason | "">("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = text.replace(/\s+/g, " ").trim();
  const problem = !reason
    ? t("ADMIN_PLAN_END_REASON_ERROR")
    : reason === "Other" && clean === ""
      ? t("ADMIN_PLAN_END_OTHER_ERROR")
      : reason === "Other" && clean.length > END_NOTE_MAX
        ? t("ADMIN_PLAN_END_OTHER_MAX_ERROR")
        : null;
  const confirm = async () => {
    if (busy || problem || !reason) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/workout-plans/${encodeURIComponent(planId)}/end`, {
        method: "POST",
        headers: { "Idempotency-Key": key.current },
        body: { modified, reason, note: reason === "Other" ? clean : null },
      });
      toast({ message: t("ADMIN_PLAN_END_DONE_TOAST"), tone: "success" });
      onDone();
    } catch (failure) {
      setError(
        refusalText(failure, t) ?? failText(t, failure, "ADMIN_PLAN_END_ERROR"),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionDialog
      busy={busy}
      confirmDisabled={Boolean(problem)}
      confirmKey="ADMIN_PLAN_END_BUTTON"
      error={error}
      onClose={onClose}
      onConfirm={() => void confirm()}
      title={t("ADMIN_PLAN_END_TITLE")}
    >
      <p className="rounded-md border p-3 text-sm font-medium">{planName}</p>
      <fieldset className="grid gap-2 border-0 p-0">
        <legend className="font-medium">
          {t("ADMIN_PLAN_END_REASON_LABEL")}
        </legend>
        {END_REASONS.map((r) => (
          <Radio
            checked={reason === r}
            disabled={busy}
            key={r}
            label={t(REASON_LABEL[r])}
            name="end-plan-reason"
            onChange={() => setReason(r)}
          />
        ))}
      </fieldset>
      {reason === "Other" ? (
        <Textarea
          aria-label={t("ADMIN_PLAN_END_OTHER_PLACEHOLDER")}
          disabled={busy}
          maxLength={END_NOTE_MAX + 50}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("ADMIN_PLAN_END_OTHER_PLACEHOLDER")}
          value={text}
        />
      ) : null}
      {reason === "Other" && clean.length > END_NOTE_MAX ? (
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_PLAN_END_OTHER_MAX_ERROR")}
        </p>
      ) : null}
    </ActionDialog>
  );
}

/** Extend plan (ADM-086): 1 to 4 weeks, copied from the last week. */
export function ExtendPlanDialog({
  modified,
  onClose,
  onDone,
  planId,
  planName,
}: Props) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const key = useRef(crypto.randomUUID());
  const [weeks, setWeeks] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = weeks.trim() === "" ? NaN : Number(weeks);
  const invalid = !isWeeks(n);
  const confirm = async () => {
    if (busy) return;
    setTried(true);
    if (invalid) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(
        `/api/workout-plans/${encodeURIComponent(planId)}/extend`,
        {
          method: "POST",
          headers: { "Idempotency-Key": key.current },
          body: { modified, weeks: n },
        },
      );
      toast({ message: t("ADMIN_PLAN_EXTEND_DONE_TOAST"), tone: "success" });
      onDone();
    } catch (failure) {
      setError(
        refusalText(failure, t) ??
          failText(t, failure, "ADMIN_PLAN_EXTEND_ERROR"),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionDialog
      busy={busy}
      confirmKey="ADMIN_PLAN_EXTEND_BUTTON"
      error={error}
      onClose={onClose}
      onConfirm={() => void confirm()}
      title={t("ADMIN_PLAN_EXTEND_TITLE")}
    >
      <p className="rounded-md border p-3 text-sm font-medium">{planName}</p>
      <label className="grid gap-1 text-sm font-medium">
        {t("ADMIN_PLAN_EXTEND_WEEKS_LABEL")}
        <Input
          disabled={busy}
          inputMode="numeric"
          max={EXTEND_MAX}
          min={EXTEND_MIN}
          onChange={(e) => setWeeks(e.target.value)}
          placeholder={t("ADMIN_PLAN_EXTEND_WEEKS_PLACEHOLDER")}
          type="number"
          value={weeks}
        />
      </label>
      {tried && invalid ? (
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_PLAN_EXTEND_WEEKS_ERROR")}
        </p>
      ) : null}
    </ActionDialog>
  );
}
