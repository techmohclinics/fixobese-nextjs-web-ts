"use client";

import { useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { packageDay, type PackageView } from "@/lib/patient/package";
import DateField from "@/components/ui/date-field";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";

/**
 * Assign a package (ADM-078, END-012): an active package of the patient's clinic and a start
 * date (default today, a past day is allowed). The end date is read-only and comes from the
 * ERP each time the package or the start changes. The dialog closes only after the ERP
 * confirmed; the new card comes back in the answer.
 */
export default function AssignPackageDialog({
  base,
  onClose,
  onDone,
  view,
}: {
  base: string;
  view: PackageView;
  onClose: () => void;
  onDone: (next: PackageView) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [packageId, setPackageId] = useState("");
  const [start, setStart] = useState(view.today);
  const [end, setEnd] = useState<string | null>(null);
  const [endFailed, setEndFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!packageId || !start) return;
    let live = true;
    const run = setTimeout(() => {
      setEnd(null);
      setEndFailed(false);
      apiRequest<{ endDate: string }>(
        `${base}/end-date?packageId=${encodeURIComponent(packageId)}&startDate=${start}`,
      )
        .then(({ data }) => live && setEnd(data.endDate))
        .catch(() => live && setEndFailed(true));
    }, 0);
    return () => {
      live = false;
      clearTimeout(run);
    };
  }, [base, packageId, start]);

  const running = view.current && view.current.status === "Active";
  const missingPackage = tried && !packageId;
  const missingStart = tried && !start;

  const save = async () => {
    if (busy) return;
    setTried(true);
    if (!packageId || !start) return;
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const { data } = await apiRequest<PackageView>(`${base}/assign`, {
        method: "POST",
        body: { packageId, startDate: start },
      });
      onDone(data);
    } catch (failure) {
      const fields =
        (failure as { details?: { fields?: string[] } }).details?.fields ?? [];
      if (fields.length) {
        const next: Record<string, string> = {};
        if (fields.includes("package"))
          next.package = t("ADMIN_PATIENT_PACKAGE_PACKAGE_ERROR");
        if (fields.includes("start_date"))
          next.start = t("ADMIN_PATIENT_PACKAGE_START_ERROR");
        if (fields.includes("patient"))
          setError(t("ADMIN_PATIENT_PACKAGE_NO_CLINIC_ERROR"));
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
            isLoading={busy}
            labelKey="ADMIN_PATIENT_PACKAGE_ASSIGN_BUTTON"
            onClick={() => void save()}
            type="button"
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open
      title={t("ADMIN_PATIENT_PACKAGE_ASSIGN_TITLE")}
    >
      <div className="grid gap-3">
        {view.offered.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("ADMIN_PATIENT_PACKAGE_PACKAGE_EMPTY")}
          </p>
        ) : (
          <label className="grid gap-1">
            <span className="font-medium">
              {t("ADMIN_PATIENT_PACKAGE_PACKAGE_LABEL")}
            </span>
            <Select
              aria-invalid={
                missingPackage || fieldErrors.package ? true : undefined
              }
              disabled={busy}
              onChange={(e) => {
                setPackageId(e.target.value);
                setFieldErrors({});
              }}
              value={packageId}
            >
              <option value="">
                {t("ADMIN_PATIENT_PACKAGE_PACKAGE_PLACEHOLDER")}
              </option>
              {view.offered.map((o) => (
                <option key={o.id} value={o.id}>
                  {t("ADMIN_PROFILE_PACKAGE_NAME_LABEL", {
                    name: o.name,
                    months: o.months,
                  })}
                </option>
              ))}
            </Select>
          </label>
        )}
        {missingPackage || fieldErrors.package ? (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.package ?? t("ADMIN_PATIENT_PACKAGE_PACKAGE_REQUIRED")}
          </p>
        ) : null}
        <DateField
          disabled={busy}
          errorMessage={
            missingStart
              ? t("ADMIN_PATIENT_PACKAGE_START_REQUIRED")
              : fieldErrors.start
          }
          label={t("ADMIN_PATIENT_PACKAGE_START_LABEL")}
          onChange={(iso) => {
            setStart(iso);
            setFieldErrors({});
          }}
          required
          value={start}
        />
        <div className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_PATIENT_PACKAGE_END_LABEL")}
          </span>
          <output className="text-sm" data-testid="package-end-date">
            {end ? packageDay(end) : endFailed ? "" : "-"}
          </output>
          <p className="text-xs text-muted-foreground">
            {t("ADMIN_PATIENT_PACKAGE_END_HELPER")}
          </p>
        </div>
        {running && view.current ? (
          <p className="text-sm">
            {t("ADMIN_PATIENT_PACKAGE_REPLACE_NOTE", {
              package: view.current.name,
              date: packageDay(view.current.endDate),
            })}
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
