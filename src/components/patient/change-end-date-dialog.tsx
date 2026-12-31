"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { PackageCardData, PackageView } from "@/lib/patient/package";
import DateField from "@/components/ui/date-field";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

/**
 * Change the end date of the current package (ADM-031, ADM-078). The date may be earlier than
 * today (ending a package early) but not before the start. The card's `modified` goes back as
 * the guard: if someone changed the package meanwhile the ERP answers 409, the latest card is
 * shown and the person tries again. The new date shows only after the ERP confirmed.
 */
export default function ChangeEndDateDialog({
  base,
  current,
  onClose,
  onDone,
  onStale,
}: {
  base: string;
  current: PackageCardData;
  onClose: () => void;
  onDone: (next: PackageView) => void;
  /** The package changed meanwhile: the reloaded card, dialog stays open. */
  onStale: (next: PackageView) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [end, setEnd] = useState(current.endDate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const before = end !== "" && end < current.startDate;
  const ready = end !== "" && !before;

  const save = async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await apiRequest<PackageView>(`${base}/end-date`, {
        method: "POST",
        body: { endDate: end, expectedModified: current.modified },
      });
      onDone(data);
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      const fields =
        (failure as { details?: { fields?: string[] } }).details?.fields ?? [];
      if (code === "conflict") {
        setError(t("ADMIN_PATIENT_PACKAGE_STALE_ERROR"));
        try {
          const { data } = await apiRequest<PackageView>(base);
          onStale(data);
          if (data.current) setEnd(data.current.endDate);
        } catch {
          /* the message above stays; closing and reopening reloads */
        }
      } else if (fields.includes("end_date"))
        setError(t("ADMIN_PATIENT_PACKAGE_END_REFUSED"));
      else setError(t(errorToLabelKey(failure)));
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
            labelKey="COMMON_BUTTON_SAVE"
            onClick={() => void save()}
            type="button"
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open
      title={t("ADMIN_PATIENT_PACKAGE_CHANGE_TITLE")}
    >
      <div className="grid gap-3">
        <DateField
          disabled={busy}
          errorMessage={
            before ? t("ADMIN_PATIENT_PACKAGE_END_ERROR") : undefined
          }
          label={t("ADMIN_PATIENT_PACKAGE_NEW_END_LABEL")}
          onChange={(iso) => {
            setEnd(iso);
            setError(null);
          }}
          required
          value={end}
        />
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
