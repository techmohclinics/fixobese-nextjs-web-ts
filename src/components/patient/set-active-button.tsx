"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { useToast } from "@/providers/toast-provider";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

type Props = {
  patientId: string;
  patientName: string;
  active: boolean;
  /** Called after the ERP confirmed the change (the badge only flips then). */
  onChanged: (active: boolean) => void;
};

/**
 * Mark a patient active or inactive (ADM-010, `patient.set_active`). The flag only drives
 * lists and filters; the patient keeps the app. Nothing changes on screen until the ERP answers.
 */
export default function SetActiveButton({
  active,
  onChanged,
  patientId,
  patientName,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = !active;

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await apiRequest<{ id: string; active: boolean }>(
        `/api/patients/${encodeURIComponent(patientId)}/active`,
        { method: "POST", body: { active: next } },
      );
      setOpen(false);
      toast({
        message: getUiLabel(
          data.active
            ? "ADMIN_PATIENT_SET_ACTIVE_TOAST_ACTIVE"
            : "ADMIN_PATIENT_SET_ACTIVE_TOAST_INACTIVE",
          { patient: patientName },
        ),
        tone: "success",
      });
      onChanged(data.active);
    } catch {
      setError(getUiLabel("ADMIN_PATIENT_SET_ACTIVE_ERROR"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <LabelButton
        labelKey={
          active
            ? "ADMIN_PATIENT_MARK_INACTIVE_BUTTON"
            : "ADMIN_PATIENT_MARK_ACTIVE_BUTTON"
        }
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        type="button"
        variant="outline"
      />
      <Dialog
        footer={
          <div className="flex gap-2">
            <LabelButton
              disabled={busy}
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={() => setOpen(false)}
              variant="outline"
            />
            <LabelButton
              isLoading={busy}
              labelKey="COMMON_BUTTON_CONFIRM"
              onClick={() => void confirm()}
            />
          </div>
        }
        onOpenChange={(value) => {
          if (!value && !busy) setOpen(false);
        }}
        open={open}
        title={getUiLabel(
          next
            ? "ADMIN_PATIENT_SET_ACTIVE_CONFIRM_TITLE_ACTIVE"
            : "ADMIN_PATIENT_SET_ACTIVE_CONFIRM_TITLE_INACTIVE",
          { patient: patientName },
        )}
      >
        <p className="text-sm">
          {getUiLabel(
            next
              ? "ADMIN_PATIENT_SET_ACTIVE_CONFIRM_BODY_ACTIVE"
              : "ADMIN_PATIENT_SET_ACTIVE_CONFIRM_BODY_INACTIVE",
          )}
        </p>
        {error ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </Dialog>
    </>
  );
}
