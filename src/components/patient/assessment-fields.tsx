"use client";

import { useId, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import {
  fromStored,
  inchesPart,
  toStored,
  type ShownUnit,
} from "@/lib/patient/assessment-units";
import type { AssessmentQuestion } from "@/lib/patient/assessment-record";
import type { SaveFieldCode } from "@/lib/patient/assessment-save";
import Checkbox from "@/components/ui/checkbox";
import Input from "@/components/ui/input";
import Radio from "@/components/ui/radio";
import Select from "@/components/ui/select";

type FieldProps = {
  question: AssessmentQuestion;
  value: unknown;
  onChange: (value: unknown) => void;
  disabled: boolean;
  error?: SaveFieldCode;
  /** Show a multiple-choice question as one Yes / No pair per option (the conditions list). */
  yesNo?: boolean;
  /** Female-only option codes are left out unless the patient is Female. */
  isFemale: boolean;
  /** Captions under the first and last option of a rating. */
  ends?: [string, string];
};

const isUnit = (u: string): u is ShownUnit =>
  ["kg", "lb", "cm", "in", "ft"].includes(u);

/** A number kept in its stored unit (kg, cm); the person may type it in another unit. */
function NumberField({
  disabled,
  error,
  onChange,
  question,
  value,
}: FieldProps) {
  const { getUiLabel } = useUiLabels();
  const id = useId();
  const stored = question.unit && isUnit(question.unit) ? question.unit : null;
  const units = question.units.filter(isUnit);
  const [unit, setUnit] = useState<ShownUnit | null>(
    stored ?? units[0] ?? null,
  );
  const numeric = typeof value === "number" ? value : null;
  const [text, setText] = useState(() =>
    numeric === null || !unit
      ? numeric === null
        ? ""
        : String(numeric)
      : fromStored(numeric, unit),
  );
  const [inches, setInches] = useState(() =>
    numeric !== null && unit === "ft" ? inchesPart(numeric) : "",
  );

  const push = (
    nextText: string,
    nextUnit: ShownUnit | null,
    nextInches: string,
  ) => {
    if (!nextText.trim() && !nextInches.trim()) return onChange(null);
    if (!nextUnit) {
      const n = Number(nextText);
      return onChange(Number.isFinite(n) ? n : nextText);
    }
    const converted = toStored(nextText || "0", nextUnit, nextInches);
    // Not a number: send what was typed so the ERP names the field.
    onChange(Number.isNaN(converted) ? nextText : converted);
  };
  const message = error
    ? getUiLabel("ADMIN_OASIS_RANGE_ERROR", {
        low: question.low ?? "",
        high: question.high ?? "",
        unit: question.unit ?? "",
      })
    : null;
  const showStored = stored && unit && unit !== stored && numeric !== null;

  return (
    <div className="grid gap-1">
      <div className="flex items-center gap-2">
        <Input
          aria-describedby={message ? `${id}-error` : undefined}
          aria-invalid={error ? true : undefined}
          aria-label={question.label}
          autoComplete="off"
          className="max-w-40"
          disabled={disabled}
          inputMode="decimal"
          placeholder={getUiLabel("ADMIN_OASIS_NUMBER_PLACEHOLDER")}
          onChange={(e) => {
            setText(e.target.value);
            push(e.target.value, unit, inches);
          }}
          value={text}
        />
        {unit === "ft" ? (
          <>
            <Input
              aria-label={getUiLabel("ADMIN_OASIS_INCHES_ARIA", {
                field: question.label,
              })}
              autoComplete="off"
              className="max-w-24"
              disabled={disabled}
              inputMode="decimal"
              placeholder={getUiLabel("ADMIN_OASIS_NUMBER_PLACEHOLDER")}
              onChange={(e) => {
                setInches(e.target.value);
                push(text, unit, e.target.value);
              }}
              value={inches}
            />
            <span className="text-sm text-muted-foreground">
              {getUiLabel("ADMIN_OASIS_UNIT_IN")}
            </span>
          </>
        ) : null}
        {units.length > 1 && unit ? (
          <Select
            aria-label={getUiLabel("ADMIN_OASIS_UNIT_ARIA", {
              field: question.label,
            })}
            className="w-24"
            disabled={disabled}
            onChange={(e) => {
              const next = e.target.value as ShownUnit;
              setUnit(next);
              // Show the same stored value in the new unit.
              if (numeric !== null) {
                setText(fromStored(numeric, next));
                setInches(next === "ft" ? inchesPart(numeric) : "");
              } else push(text, next, inches);
            }}
            value={unit}
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        ) : question.unit ? (
          <span className="text-sm text-muted-foreground">{question.unit}</span>
        ) : null}
      </div>
      {showStored ? (
        <p className="text-xs text-muted-foreground">
          {getUiLabel("ADMIN_OASIS_STORED_AS", {
            value: numeric,
            unit: stored,
          })}
        </p>
      ) : null}
      {message ? (
        <p className="text-sm text-destructive" id={`${id}-error`} role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** One question of the assessment, drawn by its kind. */
export default function QuestionField(props: FieldProps) {
  const { getUiLabel } = useUiLabels();
  const { disabled, ends, error, isFemale, onChange, question, value, yesNo } =
    props;
  const name = useId();

  if (question.kind === "number") return <NumberField {...props} />;

  const options = question.options.filter(
    (o) => isFemale || !question.femaleOnly.includes(o.code),
  );
  const message = error
    ? getUiLabel(
        error === "female_only"
          ? "ADMIN_OASIS_FEMALE_ONLY_ERROR"
          : error === "choice"
            ? "ADMIN_OASIS_CHOOSE_OPTION_ERROR"
            : "ADMIN_OASIS_FIELD_INVALID_ERROR",
      )
    : null;
  const errorLine = message ? (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  ) : null;

  if (question.kind === "multiple") {
    const picked = Array.isArray(value) ? (value as string[]) : null;
    const set = (code: string, on: boolean) => {
      const base = picked ?? [];
      onChange(
        on ? [...new Set([...base, code])] : base.filter((c) => c !== code),
      );
    };
    return (
      <div className="grid gap-2">
        {options.map((option) =>
          yesNo ? (
            <div
              className="flex flex-wrap items-center justify-between gap-2"
              key={option.code}
              role="group"
              aria-label={option.label}
            >
              <span className="text-sm">{option.label}</span>
              <span className="flex gap-4">
                <Radio
                  checked={picked !== null && picked.includes(option.code)}
                  disabled={disabled}
                  label={getUiLabel("ADMIN_OASIS_YES_LABEL")}
                  name={`${name}-${option.code}`}
                  onChange={() => set(option.code, true)}
                />
                <Radio
                  checked={picked !== null && !picked.includes(option.code)}
                  disabled={disabled}
                  label={getUiLabel("ADMIN_OASIS_NO_LABEL")}
                  name={`${name}-${option.code}`}
                  onChange={() => set(option.code, false)}
                />
              </span>
            </div>
          ) : (
            <Checkbox
              checked={picked !== null && picked.includes(option.code)}
              disabled={disabled}
              key={option.code}
              label={option.label}
              onChange={(e) => set(option.code, e.target.checked)}
            />
          ),
        )}
        {errorLine}
      </div>
    );
  }

  if (question.kind === "rating") {
    return (
      <div className="grid gap-1" role="radiogroup" aria-label={question.label}>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {options.map((option) => (
            <Radio
              checked={String(value) === option.code}
              disabled={disabled}
              key={option.code}
              label={option.label}
              name={name}
              onChange={() => onChange(option.code)}
            />
          ))}
        </div>
        {ends ? (
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{ends[0]}</span>
            <span>{ends[1]}</span>
          </div>
        ) : null}
        {errorLine}
      </div>
    );
  }

  // single choice: one option
  return (
    <div className="grid gap-2" role="radiogroup" aria-label={question.label}>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {options.map((option) => (
          <Radio
            checked={value === option.code}
            disabled={disabled}
            key={option.code}
            label={option.label}
            name={name}
            onChange={() => onChange(option.code)}
          />
        ))}
      </div>
      {errorLine}
    </div>
  );
}

type GridProps = {
  rows: AssessmentQuestion[];
  value: (code: string) => unknown;
  onChange: (code: string, value: unknown) => void;
  errors: Record<string, SaveFieldCode>;
  disabled: boolean;
  /** Visible name of the grid, also its accessible name. */
  title: string;
  helper?: string;
};

/**
 * Several single-choice questions that share one option list, drawn as a grid (one row per
 * question, one column per option) with a "N of M rated" counter. Each row is its own radio
 * group, so the arrow keys move along a row and Tab moves between rows.
 */
export function AnswerGrid({
  disabled,
  errors,
  helper,
  onChange,
  rows,
  title,
  value,
}: GridProps) {
  const { getUiLabel } = useUiLabels();
  const name = useId();
  const columns = rows[0]?.options ?? [];
  const rated = rows.filter(
    (r) => value(r.code) !== null && value(r.code) !== undefined,
  ).length;
  return (
    <div className="grid gap-2">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        {helper ? (
          <p className="text-xs text-muted-foreground">{helper}</p>
        ) : null}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 pr-3 font-medium" scope="col">
                <span className="sr-only">{title}</span>
              </th>
              {columns.map((c) => (
                <th
                  className="px-2 py-1 text-center font-medium"
                  key={c.code}
                  scope="col"
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-t" key={row.code}>
                <th className="py-2 pr-3 text-left font-normal" scope="row">
                  {row.label}
                  {errors[row.code] ? (
                    <span
                      className="block text-sm text-destructive"
                      role="alert"
                    >
                      {getUiLabel("ADMIN_OASIS_CHOOSE_OPTION_ERROR")}
                    </span>
                  ) : null}
                </th>
                {columns.map((c) => (
                  <td className="px-2 py-2 text-center" key={c.code}>
                    <Radio
                      aria-label={getUiLabel("ADMIN_OASIS_QOL_CELL_ARIA", {
                        area: row.label,
                        answer: c.label,
                      })}
                      checked={value(row.code) === c.code}
                      disabled={disabled}
                      name={`${name}-${row.code}`}
                      onChange={() => onChange(row.code, c.code)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {getUiLabel("ADMIN_OASIS_QOL_COUNTER", {
          n: rated,
          total: rows.length,
        })}
      </p>
    </div>
  );
}

/** The leading run of single-choice questions that all share one option list, or none. */
export function gridRows(
  questions: AssessmentQuestion[],
): AssessmentQuestion[] {
  const first = questions[0];
  if (!first || first.kind !== "single" || first.options.length < 2) return [];
  const key = (q: AssessmentQuestion) =>
    q.options.map((o) => `${o.code}:${o.label}`).join("|");
  const run: AssessmentQuestion[] = [];
  for (const q of questions) {
    if (q.kind !== "single" || key(q) !== key(first)) break;
    run.push(q);
  }
  return run.length >= 2 ? run : [];
}
