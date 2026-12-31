"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError } from "@/lib/errors/app-error";
import {
  PERIODS,
  parseNumber,
  type DurationRow,
} from "@/lib/masters/erp-durations";
import { formatAgo } from "@/lib/patient";
import FormDialog from "@/components/ui/form-dialog";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import Select from "@/components/ui/select";
import TextField from "@/components/ui/text-field";

const PERIOD_LABEL = {
  Hour: "ENDO_DURATION_PERIOD_HOUR",
  Day: "ENDO_DURATION_PERIOD_DAY",
  Week: "ENDO_DURATION_PERIOD_WEEK",
  Month: "ENDO_DURATION_PERIOD_MONTH",
} as const satisfies Record<(typeof PERIODS)[number], PlainUiLabelKey>;

/**
 * Prescription duration master (END-004). A duration is named "<number> <period>",
 * so it is added or deleted, never edited; an existing row opens read only with
 * Delete. A duration that is in use cannot be deleted.
 */
export default function DurationMasterScreen({
  now = () => new Date(),
}: {
  now?: () => Date;
}) {
  const { getUiLabel } = useUiLabels();
  const [rows, setRows] = useState<DurationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<
    { mode: "add" } | { mode: "view"; row: DurationRow } | null
  >(null);
  const [number, setNumber] = useState("");
  const [period, setPeriod] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<DurationRow[]>(
        "/api/masters/durations",
      );
      setRows(data);
      setError(null);
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const columns = useMemo<ListColumn<DurationRow>[]>(
    () => [
      {
        id: "id",
        header: "ENDO_DURATION_COLUMN_ID",
        cell: (row) => row.id,
        sortValue: (row) => row.id.toLowerCase(),
      },
      {
        id: "number",
        header: "ENDO_DURATION_COLUMN_NUMBER",
        cell: (row) => row.number,
        sortValue: (row) => row.number,
      },
      {
        id: "period",
        header: "ENDO_DURATION_COLUMN_PERIOD",
        cell: (row) => row.period,
        sortValue: (row) => PERIODS.indexOf(row.period as never),
      },
      {
        id: "updated",
        header: "ENDO_MASTER_COLUMN_UPDATED",
        cell: (row) => formatAgo(row.updated, now(), getUiLabel),
        sortValue: (row) => row.updated,
      },
    ],
    [getUiLabel, now],
  );

  const viewing = dialog?.mode === "view" ? dialog.row : null;
  const parsed = parseNumber(number);
  const preview = parsed && period ? `${parsed} ${period}` : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">
            {getUiLabel("ENDO_DURATION_TITLE")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {getUiLabel("ENDO_DURATION_SUBTITLE")}
          </p>
        </div>
        <LabelButton
          labelKey="ENDO_DURATION_ADD_BUTTON"
          onClick={() => {
            setNumber("");
            setPeriod("");
            setDialog({ mode: "add" });
          }}
        />
      </header>
      <ListScreen
        columns={columns}
        emptyKey="ENDO_DURATION_EMPTY"
        error={error}
        footerContext={getUiLabel("ENDO_DURATION_USED_IN_NOTE")}
        getId={(row) => row.id}
        getName={(row) => row.id}
        getRowId={(row) => row.id}
        loading={loading}
        onRetry={() => {
          setLoading(true);
          void load();
        }}
        onRowClick={(row) => {
          setNumber(String(row.number));
          setPeriod(row.period);
          setDialog({ mode: "view", row });
        }}
        rows={rows}
      />
      <FormDialog
        mode={viewing ? "edit" : "add"}
        onDelete={
          viewing
            ? async () => {
                try {
                  await apiRequest("/api/masters/durations/delete", {
                    method: "POST",
                    body: { id: viewing.id, modified: viewing.modified },
                  });
                } catch (failure) {
                  if ((failure as { code?: string }).code === "master_in_use")
                    throw new AppError({
                      kind: "validation",
                      fieldErrors: {
                        number: [
                          getUiLabel("ENDO_DURATION_IN_USE_ERROR", {
                            name: viewing.id,
                          }),
                        ],
                      },
                    });
                  throw failure;
                }
              }
            : undefined
        }
        onDone={() => void load()}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        onSave={async () => {
          if (viewing) return; // nothing to change on an existing duration
          await apiRequest("/api/masters/durations", {
            method: "POST",
            body: { number: parsed, period },
          });
        }}
        open={dialog !== null}
        titleKey={
          viewing ? "ENDO_DURATION_VIEW_TITLE" : "ENDO_DURATION_ADD_TITLE"
        }
        validate={() => {
          if (viewing) return null;
          const found: Record<string, string> = {};
          if (parsed === null)
            found.number = getUiLabel("ENDO_DURATION_NUMBER_ERROR");
          if (!period)
            found.period = getUiLabel("ENDO_DURATION_PERIOD_REQUIRED_ERROR");
          return Object.keys(found).length ? found : null;
        }}
      >
        {({ busy, errors }) => (
          <>
            <TextField
              aria-required="true"
              disabled={busy || viewing !== null}
              errorMessage={errors.number}
              inputMode="numeric"
              labelKey="ENDO_DURATION_NUMBER_LABEL"
              placeholderKey="ENDO_DURATION_NUMBER_PLACEHOLDER"
              name="number"
              onChange={(event) => setNumber(event.target.value)}
              required
              value={number}
            />
            <div className="grid gap-1">
              <label className="text-sm font-medium" htmlFor="duration-period">
                {getUiLabel("ENDO_DURATION_PERIOD_LABEL")}
              </label>
              <Select
                aria-invalid={errors.period ? true : undefined}
                aria-required="true"
                disabled={busy || viewing !== null}
                id="duration-period"
                name="period"
                onChange={(event) => setPeriod(event.target.value)}
                value={period}
              >
                <option value="">
                  {getUiLabel("ENDO_DURATION_PERIOD_PLACEHOLDER")}
                </option>
                {PERIODS.map((p) => (
                  <option key={p} value={p}>
                    {getUiLabel(PERIOD_LABEL[p])}
                  </option>
                ))}
              </Select>
              {errors.period ? (
                <p className="text-xs text-destructive">{errors.period}</p>
              ) : null}
            </div>
            {preview ? (
              <p className="text-sm text-muted-foreground">
                {getUiLabel("ENDO_DURATION_ID_PREVIEW", { id: preview })}
              </p>
            ) : null}
            {viewing ? (
              <p className="text-xs text-muted-foreground">
                {getUiLabel("ENDO_DURATION_FIXED_NOTE")}
              </p>
            ) : null}
          </>
        )}
      </FormDialog>
    </div>
  );
}
