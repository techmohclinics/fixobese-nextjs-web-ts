"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type {
  AssessmentRecord,
  AssessmentSection,
} from "@/lib/patient/assessment-record";
import type { SaveFieldCode } from "@/lib/patient/assessment-save";
import { clinicDateIso } from "@/lib/patient";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";

const MESSAGE = {
  not_set_up: "ADMIN_OASIS_LAB_NOT_SET_UP_ERROR",
  inactive: "ADMIN_OASIS_LAB_INACTIVE_ERROR",
  number: "ADMIN_OASIS_LAB_NUMBER_ERROR",
  unknown: "ADMIN_OASIS_LAB_NUMBER_ERROR",
  invalid: "ADMIN_OASIS_LAB_NUMBER_ERROR",
} as const;
const DATE_MESSAGE = {
  future: "ADMIN_OASIS_LAB_DATE_FUTURE_ERROR",
  before_birth: "ADMIN_OASIS_LAB_DATE_BIRTH_ERROR",
  locked: "ADMIN_OASIS_LAB_DATE_LOCKED_ERROR",
  invalid: "ADMIN_OASIS_LAB_DATE_FUTURE_ERROR",
} as const;

type Props = {
  section: AssessmentSection;
  record: AssessmentRecord;
  /** What is typed in each lab box; a code that is absent shows the stored value. */
  texts: Record<string, string>;
  onText: (code: string, text: string) => void;
  measuredOn: string;
  onMeasuredOn: (day: string) => void;
  errors: Record<string, SaveFieldCode>;
  /** False without `lab_value.record`: the values are shown, not editable. */
  canRecord: boolean;
  disabled: boolean;
};

/** Section 7 (ADM-024): the lab values the clinic types in, with HOMA-IR worked out by the ERP. */
export default function AssessmentLabs({
  canRecord,
  disabled,
  errors,
  measuredOn,
  onMeasuredOn,
  onText,
  record,
  section,
  texts,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const dash = getUiLabel("PATIENT_VALUE_NONE_LABEL");
  const stored = (code: string) => {
    const v = record.labs[code];
    return v ? String(v.value) : "";
  };
  const textOf = (code: string) => (code in texts ? texts[code] : stored(code));
  // A lab with no test set up is not shown; the ERP would refuse a value for it.
  const labs = section.labs.filter((l) => l.label !== null);
  const dateError = errors.labs_measured_on as
    keyof typeof DATE_MESSAGE | undefined;

  return (
    <div className="grid gap-3">
      {canRecord ? null : (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("ADMIN_OASIS_LABS_READ_ONLY_HELPER")}
        </p>
      )}
      <div className="grid gap-3">
        {labs.map((lab) => {
          const name = `${lab.label}${lab.unit ? ` (${lab.unit})` : ""}`;
          const error = errors[lab.code] as keyof typeof MESSAGE | undefined;
          const editable = canRecord && lab.active;
          return (
            <div className="grid gap-1" key={lab.code}>
              <label
                className="text-sm font-medium"
                htmlFor={`lab-${lab.code}`}
              >
                {name}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-invalid={error ? true : undefined}
                  autoComplete="off"
                  className="max-w-40"
                  disabled={disabled}
                  id={`lab-${lab.code}`}
                  inputMode="decimal"
                  onChange={(e) => onText(lab.code, e.target.value)}
                  placeholder={getUiLabel("ADMIN_OASIS_NUMBER_PLACEHOLDER")}
                  readOnly={!editable}
                  value={textOf(lab.code)}
                />
                {canRecord && !lab.active && textOf(lab.code) !== "" ? (
                  <LabelButton
                    disabled={disabled}
                    labelKey="ADMIN_OASIS_LAB_CLEAR_BUTTON"
                    onClick={() => onText(lab.code, "")}
                    variant="outline"
                  />
                ) : null}
                {lab.normalRange ? (
                  <span className="text-xs text-muted-foreground">
                    {getUiLabel("ADMIN_OASIS_LAB_NORMAL_RANGE", {
                      range: lab.normalRange,
                    })}
                  </span>
                ) : null}
              </div>
              {!lab.active ? (
                <p className="text-xs text-muted-foreground">
                  {getUiLabel("ADMIN_OASIS_LAB_INACTIVE_HELPER")}
                </p>
              ) : null}
              {error ? (
                <p className="text-sm text-destructive" role="alert">
                  {getUiLabel(MESSAGE[error] ?? MESSAGE.invalid)}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="text-sm">
        <span className="text-muted-foreground">
          {getUiLabel("ADMIN_OASIS_HOMA_IR_LABEL")}:{" "}
        </span>
        {record.derived.homaIr ?? dash}
      </p>
      {canRecord ? (
        <div className="grid gap-1">
          <label className="text-sm font-medium" htmlFor="labs-measured-on">
            {getUiLabel("ADMIN_OASIS_LABS_MEASURED_ON_LABEL")}
          </label>
          <input
            aria-invalid={dateError ? true : undefined}
            className="h-10 w-48 rounded-lg border border-input bg-card px-3 text-sm"
            disabled={disabled}
            id="labs-measured-on"
            max={clinicDateIso(new Date())}
            onChange={(e) => onMeasuredOn(e.target.value)}
            type="date"
            value={measuredOn}
          />
          <p className="text-xs text-muted-foreground">
            {getUiLabel("ADMIN_OASIS_LABS_MEASURED_ON_HELPER")}
          </p>
          {dateError ? (
            <p className="text-sm text-destructive" role="alert">
              {getUiLabel(DATE_MESSAGE[dateError] ?? DATE_MESSAGE.invalid)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
