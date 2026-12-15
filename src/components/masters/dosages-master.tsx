"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type { DosageRow } from "@/lib/masters/erp-records";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import TextField from "@/components/ui/text-field";
import MasterPage from "@/components/masters/master-page";

type TimeDraft = {
  key: number;
  strength: string;
  time: string;
  slot: string | null;
};
type Draft = {
  name: string;
  appLabel: string;
  weekly: boolean;
  times: TimeDraft[];
};

let nextKey = 1;
const blankRow = (): TimeDraft => ({
  key: nextKey++,
  strength: "",
  time: "",
  slot: null,
});
const EMPTY = (): Draft => ({
  name: "",
  appLabel: "",
  weekly: false,
  times: [blankRow()],
});
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const strengthOk = (text: string) => {
  const n = Number(text);
  return text.trim() !== "" && Number.isFinite(n) && n > 0 && n <= 1000;
};

/**
 * Prescription dosage master (END-005): a name, an app label, a weekly flag and one
 * strength + time row per intake. The medicine slot of a saved row is the ERP's own
 * computation (shown, never computed here).
 */
export default function DosagesMaster() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <MasterPage<DosageRow, Draft, null>
      base="/api/masters/dosages"
      columns={() => [
        {
          id: "name",
          header: "ENDO_DOSAGE_COLUMN_NAME",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        {
          id: "perDay",
          header: "ENDO_DOSAGE_COLUMN_PER_DAY",
          cell: (r) => r.perDay,
          sortValue: (r) => r.perDay,
        },
        {
          id: "times",
          header: "ENDO_DOSAGE_COLUMN_TIMES",
          cell: (r) => r.times.map((x) => x.time).join(", "),
        },
        {
          id: "slots",
          header: "ENDO_DOSAGE_COLUMN_SLOTS",
          cell: (r) =>
            r.times
              .map((x) =>
                t("ENDO_DOSAGE_SLOT_ITEM", {
                  time: x.time,
                  slot: x.slot ?? t("ENDO_DOSAGE_NO_SLOT"),
                }),
              )
              .join(", "),
        },
        {
          id: "label",
          header: "ENDO_DOSAGE_COLUMN_APP_LABEL",
          cell: (r) => r.appLabel ?? "",
        },
        {
          id: "weekly",
          header: "ENDO_DOSAGE_COLUMN_WEEKLY",
          cell: (r) => (r.weekly ? "✓" : ""),
        },
      ]}
      emptyDraft={EMPTY()}
      emptyOptions={null}
      fields={({ busy, draft, errors, setDraft }) => {
        const setRow = (key: number, patch: Partial<TimeDraft>) =>
          setDraft({
            times: draft.times.map((r) =>
              r.key === key ? { ...r, ...patch } : r,
            ),
          });
        return (
          <>
            <TextField
              aria-required="true"
              disabled={busy}
              errorMessage={errors.name}
              labelKey="ENDO_DOSAGE_NAME_LABEL"
              placeholderKey="ENDO_DOSAGE_NAME_PLACEHOLDER"
              maxLength={140}
              name="name"
              onChange={(e) => setDraft({ name: e.target.value })}
              required
              value={draft.name}
            />
            <TextField
              aria-required="true"
              disabled={busy}
              errorMessage={errors.appLabel}
              labelKey="ENDO_DOSAGE_APP_LABEL_LABEL"
              placeholderKey="ENDO_DOSAGE_APP_LABEL_PLACEHOLDER"
              maxLength={30}
              name="appLabel"
              onChange={(e) => setDraft({ appLabel: e.target.value })}
              required
              value={draft.appLabel}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                checked={draft.weekly}
                disabled={busy}
                onChange={(e) => setDraft({ weekly: e.target.checked })}
                type="checkbox"
              />
              {t("ENDO_DOSAGE_WEEKLY_LABEL")}
            </label>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  {t("ENDO_DOSAGE_ROWS_TITLE")}
                </h3>
                <span className="text-xs text-muted-foreground">
                  {t("ENDO_DOSAGE_PER_DAY", { n: draft.times.length })}
                </span>
              </div>
              {errors.times ? (
                <p className="text-xs text-destructive">{errors.times}</p>
              ) : null}
              {draft.times.map((row, i) => (
                <fieldset
                  className="grid gap-2 rounded-lg border p-2"
                  key={row.key}
                >
                  <legend className="px-1 text-xs">
                    {t("ENDO_DOSAGE_ROW_ARIA", { n: i + 1 })}
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="grid gap-1">
                      <label
                        className="text-xs font-medium"
                        htmlFor={`dose-strength-${row.key}`}
                      >
                        {t("ENDO_DOSAGE_ROW_STRENGTH")}
                      </label>
                      <Input
                        aria-invalid={
                          errors[`times.${i}.strength`] ? true : undefined
                        }
                        disabled={busy}
                        id={`dose-strength-${row.key}`}
                        placeholder={t("ENDO_DOSAGE_STRENGTH_PLACEHOLDER")}
                        inputMode="decimal"
                        onChange={(e) =>
                          setRow(row.key, { strength: e.target.value })
                        }
                        value={row.strength}
                      />
                      {errors[`times.${i}.strength`] ? (
                        <p className="text-xs text-destructive">
                          {errors[`times.${i}.strength`]}
                        </p>
                      ) : null}
                    </div>
                    <div className="grid gap-1">
                      <label
                        className="text-xs font-medium"
                        htmlFor={`dose-time-${row.key}`}
                      >
                        {t("ENDO_DOSAGE_ROW_TIME")}
                      </label>
                      <Input
                        aria-invalid={
                          errors[`times.${i}.time`] ? true : undefined
                        }
                        disabled={busy}
                        id={`dose-time-${row.key}`}
                        placeholder={t("ENDO_DOSAGE_TIME_PLACEHOLDER")}
                        onChange={(e) =>
                          setRow(row.key, { time: e.target.value, slot: null })
                        }
                        value={row.time}
                      />
                      {errors[`times.${i}.time`] ? (
                        <p className="text-xs text-destructive">
                          {errors[`times.${i}.time`]}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {row.slot ? (
                    <p className="text-xs text-muted-foreground">
                      {t("ENDO_DOSAGE_ROW_SLOT", { slot: row.slot })}
                    </p>
                  ) : null}
                  <div>
                    <LabelButton
                      aria-label={t("ENDO_DOSAGE_REMOVE_ROW_ARIA", {
                        n: i + 1,
                      })}
                      disabled={busy || draft.times.length <= 1}
                      labelKey="ENDO_PRESCRIBE_REMOVE_ROW_LABEL"
                      onClick={() =>
                        setDraft({
                          times: draft.times.filter((r) => r.key !== row.key),
                        })
                      }
                      size="sm"
                      variant="outline"
                    />
                  </div>
                </fieldset>
              ))}
              <div>
                <LabelButton
                  disabled={busy || draft.times.length >= 24}
                  labelKey="ENDO_DOSAGE_ADD_ROW"
                  onClick={() =>
                    setDraft({ times: [...draft.times, blankRow()] })
                  }
                  variant="outline"
                />
              </div>
            </div>
          </>
        );
      }}
      getName={(r) => r.name}
      labels={{
        title: "ENDO_DOSAGE_TITLE",
        subtitle: "ENDO_DOSAGE_SUBTITLE",
        usedIn: "ENDO_DOSAGE_USED_IN",
        addButton: "ENDO_DOSAGE_ADD_BUTTON",
        addTitle: "ENDO_DOSAGE_ADD_TITLE",
        editTitle: "ENDO_DOSAGE_EDIT_TITLE",
        empty: "ENDO_DOSAGE_EMPTY",
      }}
      select={((data: DosageRow[]) => ({ rows: data, options: null })) as never}
      toBody={(d, row) => ({
        id: row?.id ?? null,
        modified: row?.modified ?? null,
        name: d.name.trim(),
        appLabel: d.appLabel.trim(),
        weekly: d.weekly,
        times: d.times.map((r) => ({
          strength: Number(r.strength),
          time: r.time,
        })),
      })}
      toDraft={(r) => ({
        name: r.name,
        appLabel: r.appLabel ?? "",
        weekly: r.weekly,
        times: r.times.map((x) => ({
          key: nextKey++,
          strength: String(x.strength),
          time: x.time,
          slot: x.slot,
        })),
      })}
      validate={(d) => {
        const found: Record<string, string> = {};
        if (!d.name.trim()) found.name = t("ENDO_DOSAGE_NAME_REQUIRED");
        if (!d.appLabel.trim() || d.appLabel.trim().length > 30)
          found.appLabel = t("ENDO_DOSAGE_APP_LABEL_REQUIRED");
        const seen = new Set<string>();
        d.times.forEach((row, i) => {
          if (!strengthOk(row.strength))
            found[`times.${i}.strength`] = t("ENDO_DOSAGE_ROW_STRENGTH_ERROR");
          if (!TIME.test(row.time))
            found[`times.${i}.time`] = t("ENDO_DOSAGE_ROW_TIME_ERROR");
          else if (seen.has(row.time))
            found[`times.${i}.time`] = t("ENDO_DOSAGE_ROW_TIME_DUPLICATE", {
              time: row.time,
            });
          else seen.add(row.time);
        });
        return Object.keys(found).length ? found : null;
      }}
    />
  );
}
