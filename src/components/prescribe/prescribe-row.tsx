"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type { PlainUiLabelKey, UiLabelKey } from "@/types";
import {
  WEEK_DAYS,
  formatIsoDate,
  lastDay,
  weekdayOf,
  suggestChange,
  type Change,
} from "@/lib/prescribing/calc";
import type { PrescribeMasters } from "@/lib/prescribing/erp-masters";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";

export type RowState = {
  key: string;
  medication: string;
  dosageForm: string;
  strength: string;
  dosage: string;
  duration: string;
  weeklyDay: string;
  weeklyDayChosen: boolean;
  whenToTake: string;
  change: string;
  changeChosen: boolean;
  instructions: string;
  stopReason: string;
  stopReasonOther: string;
};

export type Ongoing = {
  medication: string;
  dose: string;
  strength: string | null;
  /** End date of the current step ("20 Nov 2026"), from the ERP's step text; null when it can't be read. */
  until?: string | null;
  /** The weekday of a weekly course ("Monday"), to default a new weekly row to the same day. */
  weeklyDay?: string | null;
  /** `YYYY-MM-DD`: when the next prescribed step starts, if one is already prescribed. */
  nextStart?: string | null;
};

export const emptyRow = (key: string): RowState => ({
  key,
  medication: "",
  dosageForm: "",
  strength: "",
  dosage: "",
  duration: "",
  weeklyDay: "",
  weeklyDayChosen: false,
  whenToTake: "",
  change: "",
  changeChosen: false,
  instructions: "",
  stopReason: "",
  stopReasonOther: "",
});

export const CHANGE_LABEL = {
  Start: "ENDO_PRESCRIBE_CHANGE_START",
  "Step-up": "ENDO_PRESCRIBE_CHANGE_STEP_UP",
  Maintain: "ENDO_PRESCRIBE_CHANGE_MAINTAIN",
  "Step-down": "ENDO_PRESCRIBE_CHANGE_STEP_DOWN",
  Stop: "ENDO_PRESCRIBE_CHANGE_STOP",
} as const satisfies Record<Change, PlainUiLabelKey>;

const SEES_LABEL = {
  Start: "ENDO_PRESCRIBE_SEES_START",
  "Step-up": "ENDO_PRESCRIBE_SEES_STEP_UP",
  Maintain: "ENDO_PRESCRIBE_SEES_MAINTAIN",
  "Step-down": "ENDO_PRESCRIBE_SEES_STEP_DOWN",
  Stop: "ENDO_PRESCRIBE_SEES_STOP",
} as const satisfies Record<Change, UiLabelKey>;

const STOP_REASONS = [
  ["Course completed", "ENDO_PRESCRIBE_STOP_REASON_COMPLETED"],
  ["Side effects", "ENDO_PRESCRIBE_STOP_REASON_SIDE_EFFECTS"],
  ["Not effective", "ENDO_PRESCRIBE_STOP_REASON_NOT_EFFECTIVE"],
  ["Patient request", "ENDO_PRESCRIBE_STOP_REASON_PATIENT_REQUEST"],
  ["Other", "ENDO_PRESCRIBE_STOP_REASON_OTHER"],
] as const satisfies readonly (readonly [string, PlainUiLabelKey])[];

/** FRD 6.2 marks these with `*`; the weekly day is mandatory for a weekly dosage (it shows only then). */
const MANDATORY = new Set([
  "medication",
  "dosage",
  "duration",
  "whenToTake",
  "weeklyDay",
  "changeType",
]);

/** A row after a field changed: derives defaults and the suggested change (END-014/015). */
export function applyRowChange(
  row: RowState,
  patch: Partial<RowState>,
  masters: PrescribeMasters,
  ongoing: Ongoing | undefined,
  startDate: string,
): RowState {
  const next = { ...row, ...patch };
  if (patch.medication !== undefined && patch.medication !== row.medication) {
    const med = masters.medications.find((m) => m.name === patch.medication);
    next.dosageForm = med?.dosageForm ?? "";
    next.dosage = med?.defaultDosage ?? "";
    next.duration = med?.defaultDuration ?? "";
    next.whenToTake = med?.whenToTake ?? "";
    next.strength = med?.strengths[0] ?? "";
    next.weeklyDay = "";
    next.weeklyDayChosen = false;
    next.changeChosen = false;
    next.stopReason = "";
    next.stopReasonOther = "";
  }
  const weekly = masters.dosages.find((d) => d.name === next.dosage)?.weekly;
  if (!weekly) {
    next.weeklyDay = "";
    next.weeklyDayChosen = false;
  } else if (!next.weeklyDayChosen) {
    next.weeklyDay = ongoing?.weeklyDay || weekdayDefault(startDate);
  }
  if (!next.changeChosen && next.medication) {
    const suggestion = suggestChange(
      Boolean(ongoing),
      ongoing?.strength ?? null,
      next.strength || null,
    );
    next.change = suggestion ?? (ongoing ? "" : "Start");
  }
  if (next.change !== "Stop") {
    next.stopReason = "";
    next.stopReasonOther = "";
  }
  return next;
}

const weekdayDefault = (startDate: string) =>
  startDate ? weekdayOf(startDate) : "";

type Props = {
  index: number;
  row: RowState;
  masters: PrescribeMasters;
  ongoing: Ongoing | undefined;
  usedElsewhere: Set<string>;
  startDate: string;
  today: string;
  errors: Record<string, string>;
  canRemove: boolean;
  disabled: boolean;
  onChange: (patch: Partial<RowState>) => void;
  onRemove: () => void;
};

/** One medicine row: dependent dropdowns, Change, Instructions, Current and end-date lines. */
export default function PrescribeRow({
  canRemove,
  disabled,
  errors,
  index,
  masters,
  onChange,
  onRemove,
  ongoing,
  row,
  startDate,
  today,
  usedElsewhere,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const n = index + 1;
  const med = masters.medications.find((m) => m.name === row.medication);
  const weekly = masters.dosages.find((d) => d.name === row.dosage)?.weekly;
  const err = (field: string) => errors[`rows.${index}.${field}`];
  const id = (field: string) => `prescribe-${row.key}-${field}`;
  const end = row.change === "Stop" ? null : lastDay(startDate, row.duration);
  const placeholder = getUiLabel("ENDO_PRESCRIBE_SELECT_PLACEHOLDER");
  const change = row.change as Change | "";

  const field = (
    name: string,
    labelKey: PlainUiLabelKey,
    control: React.ReactNode,
  ) => (
    <div className="grid content-start gap-1">
      <label className="text-xs font-medium" htmlFor={id(name)}>
        {getUiLabel(labelKey)}
        {MANDATORY.has(name) ? <span aria-hidden="true"> *</span> : null}
      </label>
      {control}
      {err(name) ? (
        <p className="text-xs text-destructive" id={`${id(name)}-error`}>
          {err(name)}
        </p>
      ) : null}
    </div>
  );
  const invalid = (name: string) => ({
    "aria-invalid": err(name) ? true : undefined,
    "aria-describedby": err(name) ? `${id(name)}-error` : undefined,
    disabled,
    id: id(name),
  });
  const options = (values: string[], current: string) => {
    const list =
      current && !values.includes(current) ? [current, ...values] : values;
    return list.map((v) => (
      <option key={v} value={v}>
        {v}
      </option>
    ));
  };

  return (
    <fieldset
      className="grid gap-3 rounded-lg border p-3"
      data-testid="prescribe-row"
    >
      <legend className="px-1 text-sm font-semibold">
        {getUiLabel("ENDO_PRESCRIBE_ROW_ARIA", { n })}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {field(
          "medication",
          "ENDO_PRESCRIBE_COLUMN_MEDICATION",
          <Select
            {...invalid("medication")}
            onChange={(e) => onChange({ medication: e.target.value })}
            value={row.medication}
          >
            <option value="">{placeholder}</option>
            {masters.medications.map((m) => (
              <option
                disabled={usedElsewhere.has(m.name)}
                key={m.name}
                value={m.name}
              >
                {usedElsewhere.has(m.name)
                  ? getUiLabel("ENDO_PRESCRIBE_ALREADY_ADDED", {
                      medicine: m.name,
                    })
                  : m.name}
              </option>
            ))}
          </Select>,
        )}
        {field(
          "dosageForm",
          "ENDO_PRESCRIBE_COLUMN_DOSAGE_FORM",
          <Select
            {...invalid("dosageForm")}
            onChange={(e) => onChange({ dosageForm: e.target.value })}
            value={row.dosageForm}
          >
            <option value="">{placeholder}</option>
            {options(masters.dosageForms, row.dosageForm)}
          </Select>,
        )}
        {field(
          "strength",
          "ENDO_PRESCRIBE_COLUMN_STRENGTH",
          <Select
            {...invalid("strength")}
            onChange={(e) => onChange({ strength: e.target.value })}
            value={row.strength}
          >
            <option value="">{placeholder}</option>
            {options(med?.strengths ?? [], row.strength)}
          </Select>,
        )}
        {field(
          "dosage",
          "ENDO_PRESCRIBE_COLUMN_DOSAGE",
          <Select
            {...invalid("dosage")}
            onChange={(e) => onChange({ dosage: e.target.value })}
            value={row.dosage}
          >
            <option value="">{placeholder}</option>
            {options(
              masters.dosages.map((d) => d.name),
              row.dosage,
            )}
          </Select>,
        )}
        {field(
          "duration",
          "ENDO_PRESCRIBE_COLUMN_DURATION",
          <Select
            {...invalid("duration")}
            onChange={(e) => onChange({ duration: e.target.value })}
            value={row.duration}
          >
            <option value="">{placeholder}</option>
            {options(masters.durations, row.duration)}
          </Select>,
        )}
        {field(
          "whenToTake",
          "ENDO_PRESCRIBE_COLUMN_WHEN",
          <Select
            {...invalid("whenToTake")}
            onChange={(e) => onChange({ whenToTake: e.target.value })}
            value={row.whenToTake}
          >
            <option value="">{placeholder}</option>
            {options(masters.whenToTake, row.whenToTake)}
          </Select>,
        )}
        {weekly
          ? field(
              "weeklyDay",
              "ENDO_PRESCRIBE_COLUMN_WEEKLY_DAY",
              <Select
                {...invalid("weeklyDay")}
                onChange={(e) =>
                  onChange({ weeklyDay: e.target.value, weeklyDayChosen: true })
                }
                value={row.weeklyDay}
              >
                <option value="">{placeholder}</option>
                {WEEK_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {getUiLabel("ENDO_PRESCRIBE_WEEKLY_DAY_OPTION", { day })}
                  </option>
                ))}
              </Select>,
            )
          : null}
        {field(
          "changeType",
          "ENDO_PRESCRIBE_COLUMN_CHANGE",
          <Select
            {...invalid("changeType")}
            onChange={(e) =>
              onChange({ change: e.target.value, changeChosen: true })
            }
            value={row.change}
          >
            <option value="">{placeholder}</option>
            {(Object.keys(CHANGE_LABEL) as Change[]).map((c) => (
              <option key={c} value={c}>
                {getUiLabel(CHANGE_LABEL[c])}
              </option>
            ))}
          </Select>,
        )}
        {row.change === "Stop"
          ? field(
              "stopReason",
              "ENDO_PRESCRIBE_COLUMN_STOP_REASON",
              <Select
                {...invalid("stopReason")}
                onChange={(e) => onChange({ stopReason: e.target.value })}
                value={row.stopReason}
              >
                <option value="">{placeholder}</option>
                {STOP_REASONS.map(([value, key]) => (
                  <option key={value} value={value}>
                    {getUiLabel(key)}
                  </option>
                ))}
              </Select>,
            )
          : null}
        {row.change === "Stop" && row.stopReason === "Other"
          ? field(
              "stopReasonOther",
              "ENDO_PRESCRIBE_COLUMN_STOP_OTHER",
              <Input
                {...invalid("stopReasonOther")}
                maxLength={140}
                placeholder={getUiLabel(
                  "ENDO_PRESCRIBE_STOP_OTHER_PLACEHOLDER",
                )}
                onChange={(e) => onChange({ stopReasonOther: e.target.value })}
                value={row.stopReasonOther}
              />,
            )
          : null}
      </div>
      {field(
        "instructions",
        "ENDO_PRESCRIBE_COLUMN_INSTRUCTIONS",
        <>
          <Input
            {...invalid("instructions")}
            maxLength={200}
            placeholder={getUiLabel("ENDO_PRESCRIBE_INSTRUCTIONS_PLACEHOLDER")}
            onChange={(e) => onChange({ instructions: e.target.value })}
            value={row.instructions}
          />
          <span className="text-xs text-muted-foreground">
            {getUiLabel("ENDO_PRESCRIBE_INSTRUCTIONS_COUNTER", {
              n: row.instructions.length,
            })}
          </span>
        </>,
      )}
      {row.medication ? (
        <p className="text-sm text-muted-foreground">
          {ongoing
            ? getUiLabel("ENDO_PRESCRIBE_CURRENT_LINE", {
                dose: ongoing.dose,
              }) +
              (ongoing.until
                ? getUiLabel("ENDO_PRESCRIBE_CURRENT_UNTIL", {
                    date: ongoing.until,
                  })
                : "") +
              (ongoing.nextStart
                ? getUiLabel("ENDO_PRESCRIBE_CURRENT_NEXT", {
                    date: formatIsoDate(ongoing.nextStart),
                  })
                : "") +
              (row.strength &&
              suggestChange(true, ongoing.strength, row.strength)
                ? getUiLabel("ENDO_PRESCRIBE_CURRENT_SUGGESTED", {
                    change: getUiLabel(
                      CHANGE_LABEL[
                        suggestChange(
                          true,
                          ongoing.strength,
                          row.strength,
                        ) as Change
                      ],
                    ),
                  })
                : "")
            : getUiLabel("ENDO_PRESCRIBE_CURRENT_NONE", {
                medicine: row.medication,
              })}
        </p>
      ) : null}
      {change ? (
        <p className="text-xs text-muted-foreground">
          {getUiLabel("ENDO_PRESCRIBE_PATIENT_SEES", {
            text: getUiLabel(SEES_LABEL[change], {
              date: startDate ? formatIsoDate(startDate) : "",
            }),
          })}
          {end
            ? ` · ${getUiLabel("ENDO_PRESCRIBE_ENDS", { date: formatIsoDate(end) })}`
            : ""}
        </p>
      ) : null}
      {end && end < today ? (
        <p className="text-xs text-warning">
          {getUiLabel("ENDO_PRESCRIBE_ENDED_WARNING")}
        </p>
      ) : null}
      <div>
        <LabelButton
          aria-label={getUiLabel("ENDO_PRESCRIBE_REMOVE_ROW_ARIA", { n })}
          disabled={disabled || !canRemove}
          labelKey="ENDO_PRESCRIBE_REMOVE_ROW_LABEL"
          onClick={onRemove}
          size="sm"
          variant="outline"
        />
      </div>
    </fieldset>
  );
}
