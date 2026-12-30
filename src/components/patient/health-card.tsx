"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatClinicDate } from "@/lib/patient/datetime";
import {
  BODY_COMP_KINDS,
  HEALTH_KINDS,
  HEALTH_RANGE,
  checkMeasurement,
  type HealthItem,
  type HealthKind,
} from "@/lib/patient/health-data";
import type { PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import FormDialog from "@/components/ui/form-dialog";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";
import TextField from "@/components/ui/text-field";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

const TABLE_TITLE: Partial<Record<HealthKind, PlainUiLabelKey>> = {
  weight: "ADMIN_HEALTH_WEIGHT_TITLE",
  waist: "ADMIN_HEALTH_WAIST_TITLE",
  body_fat: "ADMIN_HEALTH_BODY_FAT_TITLE",
  muscle_mass: "ADMIN_HEALTH_MUSCLE_MASS_TITLE",
};
const KIND_LABEL: Record<HealthKind, PlainUiLabelKey> = {
  weight: "ADMIN_HEALTH_KIND_WEIGHT",
  waist: "ADMIN_HEALTH_KIND_WAIST",
  height: "ADMIN_HEALTH_KIND_HEIGHT",
  body_fat: "ADMIN_HEALTH_KIND_BODY_FAT",
  muscle_mass: "ADMIN_HEALTH_KIND_MUSCLE_MASS",
};

type Props = {
  patientId: string;
  /** `measurement.record`: weight, waist, height. */
  canRecord: boolean;
  /** `measurement.record_body_comp`: body fat and muscle mass. */
  canRecordBodyComp: boolean;
};

/** Health data card of Profile & settings (ADM-032): last six readings per measurement. */
export default function HealthCard({
  canRecord,
  canRecordBodyComp,
  patientId,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const base = `/api/patients/${encodeURIComponent(patientId)}/health`;
  const [items, setItems] = useState<HealthItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<HealthKind>("weight");
  const [value, setValue] = useState("");
  const key = useRef("");

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<{ items: HealthItem[] }>(base);
      setItems(data.items);
    } catch {
      setFailed(true);
    }
  }, [base]);
  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const offered = HEALTH_KINDS.filter((k) =>
    BODY_COMP_KINDS.includes(k) ? canRecordBodyComp : canRecord,
  );
  const sourceText = (by: "patient" | "clinic") =>
    getUiLabel(
      by === "patient"
        ? "ADMIN_HEALTH_SOURCE_PATIENT"
        : "ADMIN_HEALTH_SOURCE_CLINIC",
    );

  const problem = (k: HealthKind, raw: string) => {
    const check = checkMeasurement(k, raw);
    if (check.ok) return null;
    const { min, max, unit } = HEALTH_RANGE[k];
    return check.reason === "decimal"
      ? getUiLabel("ADMIN_HEALTH_DECIMAL_ERROR")
      : check.reason === "range"
        ? getUiLabel("ADMIN_HEALTH_RANGE_ERROR", { low: min, high: max, unit })
        : getUiLabel("ENDO_READING_VALUE_REQUIRED_ERROR");
  };

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("ADMIN_HEALTH_LOAD_ERROR")}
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
  if (!items) return <SkeletonCard lines={4} />;

  const height = items.find((i) => i.kind === "height");
  const latestHeight = height?.recent[0];

  return (
    <Card className="grid gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {getUiLabel("ADMIN_HEALTH_TITLE")}
        </h2>
        {offered.length ? (
          <LabelButton
            labelKey="ADMIN_HEALTH_RECORD_BUTTON"
            onClick={() => {
              key.current = crypto.randomUUID();
              setKind(offered[0]);
              setValue("");
              setOpen(true);
            }}
            variant="outline"
          />
        ) : null}
      </div>
      {latestHeight ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          {getUiLabel(
            latestHeight.by === "patient"
              ? "ADMIN_HEALTH_HEIGHT_PATIENT"
              : "ADMIN_HEALTH_HEIGHT_CLINIC",
            {
              value: latestHeight.value,
              date: formatClinicDate(latestHeight.on),
            },
          )}
          {height?.checkAtNextVisit ? (
            <Badge variant="warning">
              {getUiLabel("ADMIN_HEALTH_CHECK_NEXT_VISIT_CHIP")}
            </Badge>
          ) : null}
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {items
          .filter((i) => TABLE_TITLE[i.kind])
          .map((i) => (
            <section
              aria-label={getUiLabel(TABLE_TITLE[i.kind]!)}
              className="grid gap-1 text-sm"
              key={i.kind}
            >
              <h3 className="font-medium">
                {getUiLabel(TABLE_TITLE[i.kind]!)}
              </h3>
              {i.recent.length ? (
                <table className="w-full">
                  <tbody>
                    {i.recent.map((r, n) => (
                      <tr className="border-t" key={`${r.on}-${r.by}-${n}`}>
                        <td className="py-1">{formatClinicDate(r.on)}</td>
                        <td className="py-1">
                          {r.value} {r.unit}
                        </td>
                        <td className="py-1 text-muted-foreground">
                          {sourceText(r.by)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-muted-foreground">
                  {getUiLabel("ADMIN_HEALTH_EMPTY")}
                </p>
              )}
            </section>
          ))}
      </div>
      <FormDialog
        mode="add"
        onDone={() => {
          toast({
            message: getUiLabel("ADMIN_HEALTH_SAVED_TOAST"),
            tone: "success",
          });
          void load();
        }}
        onOpenChange={setOpen}
        onSave={async () => {
          const check = checkMeasurement(kind, value);
          if (!check.ok) return;
          await apiRequest(base, {
            method: "POST",
            headers: { "Idempotency-Key": key.current },
            body: { kind, value: check.value },
          });
        }}
        open={open}
        titleKey="ADMIN_HEALTH_RECORD_TITLE"
        validate={() => {
          const message = problem(kind, value);
          return message ? { value: message } : null;
        }}
      >
        {({ busy, errors }) => (
          <>
            <div className="grid gap-1">
              <label className="text-sm font-medium" htmlFor="health-kind">
                {getUiLabel("ADMIN_HEALTH_MEASUREMENT_LABEL")}
              </label>
              <Select
                disabled={busy}
                id="health-kind"
                onChange={(e) => setKind(e.target.value as HealthKind)}
                value={kind}
              >
                {offered.map((k) => (
                  <option key={k} value={k}>
                    {getUiLabel(KIND_LABEL[k])}
                  </option>
                ))}
              </Select>
            </div>
            <TextField
              autoComplete="off"
              disabled={busy}
              errorMessage={errors.value}
              inputMode="decimal"
              labelKey="ADMIN_HEALTH_VALUE_LABEL"
              name="value"
              onChange={(e) => setValue(e.target.value)}
              placeholderKey="ENDO_READING_VALUE_PLACEHOLDER"
              required
              value={value}
            />
          </>
        )}
      </FormDialog>
    </Card>
  );
}
