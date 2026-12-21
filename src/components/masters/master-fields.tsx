"use client";

import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import Select from "@/components/ui/select";

/** A labelled native dropdown with an error line; `options` are `[value, text]`. */
export function SelectRow({
  disabled,
  error,
  helper,
  id,
  labelKey,
  onChange,
  options,
  required,
  noneLabelKey,
  value,
}: {
  id: string;
  labelKey: PlainUiLabelKey;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; text: string; disabled?: boolean }[];
  error?: string;
  helper?: string;
  disabled?: boolean;
  required?: boolean;
  /** Text of the empty choice; "Select" unless the field is optional and shows a dash. */
  noneLabelKey?: "ENDO_MASTER_NONE_OPTION";
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <div className="grid gap-1">
      <label className="text-sm font-medium" htmlFor={id}>
        {getUiLabel(labelKey)}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <Select
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        aria-required={required ? "true" : undefined}
        disabled={disabled}
        id={id}
        name={id}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">
          {getUiLabel(noneLabelKey ?? "ENDO_MASTER_SELECT_PLACEHOLDER")}
        </option>
        {options.map((o) => (
          <option disabled={o.disabled} key={o.value} value={o.value}>
            {o.text}
          </option>
        ))}
      </Select>
      {helper ? (
        <p className="text-xs text-muted-foreground">{helper}</p>
      ) : null}
      {error ? (
        <p className="text-xs text-destructive" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Active / Inactive for masters that keep inactive records (they stay in history). */
export function StatusRow({
  active,
  disabled,
  onChange,
}: {
  active: boolean;
  disabled?: boolean;
  onChange: (active: boolean) => void;
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <SelectRow
      disabled={disabled}
      id="master-status"
      labelKey="ENDO_MASTER_STATUS_LABEL"
      onChange={(value) => onChange(value !== "inactive")}
      options={[
        { value: "active", text: getUiLabel("ENDO_MASTER_STATUS_ACTIVE") },
        { value: "inactive", text: getUiLabel("ENDO_MASTER_STATUS_INACTIVE") },
      ]}
      value={active ? "active" : "inactive"}
    />
  );
}
