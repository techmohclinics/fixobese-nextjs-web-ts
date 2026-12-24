"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";

type Row = { patientId: string; name: string | null };

/** The sidebar's Plan builder (TRN-014 AC-1): choose one of your patients, then the builder opens for them. */
export default function PlanBuilderPicker() {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [patient, setPatient] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const go = setTimeout(() => {
      apiRequest<{ rows: Row[] }>("/api/trainer/patients", {
        params: { planStatus: "all", page: 1, pageSize: 500 },
      })
        .then((r) => setRows(r.data.rows))
        .catch(setError);
    }, 0);
    return () => clearTimeout(go);
  }, []);

  return (
    <div className="grid max-w-xl gap-4">
      <h1 className="text-2xl font-semibold">
        {t("TRAINER_PLAN_BUILDER_PAGE_TITLE")}
      </h1>
      <p className="text-sm text-muted-foreground">
        {t("TRAINER_PLAN_BUILDER_PICKER_BODY")}
      </p>
      {error ? (
        <p className="text-sm" role="alert">
          {t(errorToLabelKey(error))}
        </p>
      ) : rows && rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("TRAINER_PLAN_BUILDER_PICKER_EMPTY")}
        </p>
      ) : (
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm">
            {t("TRAINER_PLAN_BUILDER_PICKER_LABEL")}
            <Select
              aria-invalid={missing ? true : undefined}
              className="h-11 md:h-10"
              onChange={(e) => {
                setPatient(e.target.value);
                setMissing(false);
              }}
              value={patient}
            >
              <option value="">
                {t("TRAINER_PLAN_BUILDER_PICKER_PLACEHOLDER")}
              </option>
              {(rows ?? []).map((r) => (
                <option key={r.patientId} value={r.patientId}>
                  {r.name ?? r.patientId}
                </option>
              ))}
            </Select>
            {missing ? (
              <span className="text-xs text-destructive" role="alert">
                {t("TRAINER_PLAN_BUILDER_PICKER_ERROR")}
              </span>
            ) : null}
          </label>
          <div>
            <LabelButton
              labelKey="TRAINER_PLAN_BUILDER_PICKER_CONTINUE"
              onClick={() =>
                patient
                  ? router.push(`/patients/${encodeURIComponent(patient)}/plan`)
                  : setMissing(true)
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
