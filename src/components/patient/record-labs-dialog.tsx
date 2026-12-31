"use client";

import { useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { AssessmentRecord } from "@/lib/patient/assessment-record";
import type { SaveFieldCode } from "@/lib/patient/assessment-save";
import { clinicDateIso } from "@/lib/patient";
import { useToast } from "@/providers/toast-provider";
import AssessmentLabs from "@/components/patient/assessment-labs";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import Skeleton from "@/components/ui/skeleton";

/**
 * "Record lab values" (ADM-123): the lab boxes of the assessment's section 7 in a dialog of
 * their own, opened from the values card. The ERP has no lab endpoint, so it saves through
 * `portal.assessment.save` with only the changed labs and the token of the last read. Nothing
 * is written unless every value is valid; a conflict keeps what was typed.
 */
export default function RecordLabsDialog({
  onClose,
  onSaved,
  patientId,
}: {
  patientId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [record, setRecord] = useState<AssessmentRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [measuredOn, setMeasuredOn] = useState("");
  const [errors, setErrors] = useState<Record<string, SaveFieldCode>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const url = `/api/patients/${encodeURIComponent(patientId)}/assessment`;

  const load = async () => {
    try {
      const { data } = await apiRequest<AssessmentRecord>(url);
      setRecord(data);
      setLoadError(null);
    } catch (error) {
      setLoadError(t(errorToLabelKey(error)));
    }
  };
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const section = record?.sections.find((s) => s.labs.length > 0) ?? null;
  const shown = section?.labs.filter((l) => l.label !== null) ?? [];
  const noLabs = record !== null && !shown.some((l) => l.active);

  // Only the boxes whose text differs from the stored value are sent; an emptied box sends null.
  const changesOf = () => {
    const out: Record<string, number | string | null> = {};
    for (const [code, text] of Object.entries(texts)) {
      const original = record?.labs[code]?.value;
      const clean = text.trim();
      if (clean === (original === undefined ? "" : String(original))) continue;
      out[code] =
        clean === ""
          ? null
          : /^\d+(\.\d+)?$/.test(clean)
            ? Number(clean)
            : clean;
    }
    return out;
  };

  const save = async () => {
    if (inFlight.current || !record) return;
    setMessage(null);
    const labs = changesOf();
    const found: Record<string, SaveFieldCode> = {};
    for (const [code, v] of Object.entries(labs))
      if (typeof v === "string") found[code] = "number";
    if (measuredOn && measuredOn > clinicDateIso(new Date()))
      found.labs_measured_on = "future";
    setErrors(found);
    if (Object.keys(found).length) return;
    if (!Object.keys(labs).length) {
      setMessage(t("ADMIN_LABS_NO_CHANGES"));
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const { data } = await apiRequest<{ changedSections: number[] }>(url, {
        method: "POST",
        body: {
          answers: {},
          labs,
          labsMeasuredOn: measuredOn || null,
          expectedModified: record.expectedModified,
        },
      });
      if (!data.changedSections.length) {
        setMessage(t("ADMIN_LABS_NO_CHANGES"));
        return;
      }
      toast({ message: t("ADMIN_LABS_SAVED_TOAST"), tone: "success" });
      onSaved();
    } catch (failure) {
      const { code, details } = failure as {
        code?: string;
        details?: { fields?: Record<string, SaveFieldCode> };
      };
      if (details?.fields) setErrors(details.fields);
      else if (code === "conflict") setMessage(t("ADMIN_LABS_CONFLICT_ERROR"));
      else if (code === "forbidden")
        setMessage(t("ADMIN_OASIS_LABS_FORBIDDEN_ERROR"));
      else setMessage(t(errorToLabelKey(failure)));
    } finally {
      inFlight.current = false;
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
          {message && message === t("ADMIN_LABS_CONFLICT_ERROR") ? (
            <LabelButton
              disabled={busy}
              labelKey="ADMIN_OASIS_CONFLICT_RELOAD_BUTTON"
              onClick={() => {
                setMessage(null);
                void load();
              }}
              type="button"
              variant="outline"
            />
          ) : null}
          <LabelButton
            disabled={busy || !record || noLabs}
            isLoading={busy}
            labelKey="ADMIN_LABS_SAVE_BUTTON"
            onClick={() => void save()}
            type="button"
          />
        </>
      }
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      open
      title={t("ADMIN_LABS_RECORD_TITLE")}
    >
      {loadError ? (
        <p className="text-sm text-destructive" role="alert">
          {loadError}
        </p>
      ) : !record || !section ? (
        record ? (
          <p className="text-sm">{t("ADMIN_LABS_EMPTY")}</p>
        ) : (
          <Skeleton className="h-40 w-full" />
        )
      ) : noLabs ? (
        <p className="text-sm">{t("ADMIN_LABS_EMPTY")}</p>
      ) : (
        <div className="grid gap-3">
          <AssessmentLabs
            canRecord
            disabled={busy}
            errors={errors}
            measuredOn={measuredOn}
            onMeasuredOn={(day) => {
              setMeasuredOn(day);
              setErrors((e) => {
                const { labs_measured_on: _drop, ...rest } = e;
                void _drop;
                return rest;
              });
            }}
            onText={(code, text) => {
              setTexts((x) => ({ ...x, [code]: text }));
              setErrors((e) => {
                const { [code]: _drop, ...rest } = e;
                void _drop;
                return rest;
              });
            }}
            record={record}
            section={section}
            texts={texts}
          />
          {message ? (
            <p className="text-sm text-destructive" role="alert">
              {message}
            </p>
          ) : null}
        </div>
      )}
    </Dialog>
  );
}
