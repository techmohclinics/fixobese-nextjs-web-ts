"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import useUnsavedGuard from "@/hooks/use-unsaved-guard";
import { apiRequest } from "@/lib/api/client";
import {
  EMPTY_NEW_PATIENT,
  GENDERS,
  localToday,
  validateDetails,
  type NewPatientDetails,
  type NewPatientField,
} from "@/lib/patient/new-patient";
import { useClinicContext } from "@/components/shell/clinic-context";
import Badge from "@/components/ui/badge";
import DateField from "@/components/ui/date-field";
import FormField from "@/components/ui/form-field";
import Input from "@/components/ui/input";
import Radio from "@/components/ui/radio";
import SelectField from "@/components/ui/select-field";
import Tabs from "@/components/ui/tabs";
import TextField from "@/components/ui/text-field";
import UnsavedChangesDialog from "@/components/ui/unsaved-changes-dialog";

type ClinicOption = { id: string; name: string; isLive: boolean };

const GENDER_LABEL = {
  Male: "ADMIN_NEW_PATIENT_GENDER_MALE_LABEL",
  Female: "ADMIN_NEW_PATIENT_GENDER_FEMALE_LABEL",
} as const;

/**
 * New Patient (ADM-011): the "Patient details" section, the same fields the patient fills
 * in the app. Saving (ADM-013) and the Medical History tab (ADM-012) are built on top: they
 * receive the valid details through `onValid` and enable the second tab.
 */
export default function NewPatientScreen({
  onValid,
}: {
  /** Called with the details when the form is submitted and every field is valid. */
  onValid?: (details: NewPatientDetails) => void;
}) {
  const { getUiLabel } = useUiLabels();
  const context = useClinicContext();
  const [stored, setDraft] = useState<NewPatientDetails>(EMPTY_NEW_PATIENT);
  const [touched, setTouched] = useState<Set<NewPatientField>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [clinics, setClinics] = useState<ClinicOption[] | null>(null);
  const [clinicsFailed, setClinicsFailed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedGuard(dirty);

  useEffect(() => {
    let live = true;
    apiRequest<{ clinics: ClinicOption[] }>("/api/patients/clinics")
      .then(({ data }) => live && setClinics(data.clinics))
      .catch(() => live && setClinicsFailed(true));
    return () => {
      live = false;
    };
  }, []);

  // The clinic is the person's choice when the server offers it, else the sidebar clinic,
  // else the only clinic; a stale id is never used.
  const defaultClinic =
    clinics?.find((c) => c.id === context.clinicId) ??
    (clinics?.length === 1 ? clinics[0] : undefined);
  const draft: NewPatientDetails = {
    ...stored,
    clinic: clinics?.some((c) => c.id === stored.clinic)
      ? stored.clinic
      : (defaultClinic?.id ?? ""),
  };

  const errors = useMemo(() => validateDetails(draft, localToday()), [draft]);
  const shown = (field: NewPatientField) =>
    submitted || touched.has(field)
      ? errors[field]
        ? getUiLabel(errors[field])
        : undefined
      : undefined;

  const set = <K extends NewPatientField>(
    field: K,
    value: NewPatientDetails[K],
  ) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setTouched((current) => new Set(current).add(field));
    setDirty(true);
  };
  const blur = (field: NewPatientField) =>
    setTouched((current) => new Set(current).add(field));

  const noClinic = clinics !== null && clinics.length === 0;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (noClinic || Object.keys(errors).length > 0) return;
    onValid?.(draft);
  };

  const clinicError = clinicsFailed
    ? getUiLabel("ADMIN_NEW_PATIENT_CLINIC_LOAD_ERROR")
    : noClinic
      ? getUiLabel("ADMIN_NEW_PATIENT_CLINIC_NONE_ERROR")
      : shown("clinic");

  const nameField = (
    field: "firstName" | "middleName" | "lastName",
    labelKey:
      | "ADMIN_NEW_PATIENT_FIRST_NAME_LABEL"
      | "ADMIN_NEW_PATIENT_MIDDLE_NAME_LABEL"
      | "ADMIN_NEW_PATIENT_LAST_NAME_LABEL",
    placeholderKey:
      | "ADMIN_NEW_PATIENT_FIRST_NAME_PLACEHOLDER"
      | "ADMIN_NEW_PATIENT_MIDDLE_NAME_PLACEHOLDER"
      | "ADMIN_NEW_PATIENT_LAST_NAME_PLACEHOLDER",
  ) => (
    <TextField
      autoComplete="off"
      errorMessage={shown(field)}
      labelKey={labelKey}
      onBlur={() => blur(field)}
      onChange={(e) => set(field, e.target.value)}
      placeholderKey={placeholderKey}
      required={field !== "middleName"}
      value={draft[field]}
    />
  );

  const details = (
    <form className="grid gap-6" noValidate onSubmit={submit}>
      <h2 className="text-base font-semibold">
        {getUiLabel("ADMIN_NEW_PATIENT_DETAILS_SECTION_TITLE")}
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {nameField(
          "firstName",
          "ADMIN_NEW_PATIENT_FIRST_NAME_LABEL",
          "ADMIN_NEW_PATIENT_FIRST_NAME_PLACEHOLDER",
        )}
        {nameField(
          "middleName",
          "ADMIN_NEW_PATIENT_MIDDLE_NAME_LABEL",
          "ADMIN_NEW_PATIENT_MIDDLE_NAME_PLACEHOLDER",
        )}
        {nameField(
          "lastName",
          "ADMIN_NEW_PATIENT_LAST_NAME_LABEL",
          "ADMIN_NEW_PATIENT_LAST_NAME_PLACEHOLDER",
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <DateField
          errorMessage={shown("dateOfBirth")}
          label={getUiLabel("ADMIN_NEW_PATIENT_DOB_LABEL")}
          max={localToday()}
          onChange={(iso) => set("dateOfBirth", iso)}
          required
          value={draft.dateOfBirth}
        />
        <fieldset
          aria-describedby={shown("gender") ? "gender-error" : undefined}
          className="grid content-start gap-2"
        >
          <legend className="mb-2 text-sm font-medium">
            {getUiLabel("ADMIN_NEW_PATIENT_GENDER_LABEL")}
            <span aria-hidden="true" className="ml-0.5 text-destructive">
              *
            </span>
          </legend>
          <div className="flex gap-6">
            {GENDERS.map((gender) => (
              <Radio
                checked={draft.gender === gender}
                key={gender}
                label={getUiLabel(GENDER_LABEL[gender])}
                name="gender"
                onChange={() => set("gender", gender)}
                value={gender}
              />
            ))}
          </div>
          {shown("gender") ? (
            <p
              className="text-sm text-destructive"
              id="gender-error"
              role="alert"
            >
              {shown("gender")}
            </p>
          ) : null}
        </fieldset>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          error={shown("mobile")}
          hint={getUiLabel("ADMIN_NEW_PATIENT_MOBILE_HELPER")}
          label={getUiLabel("ADMIN_NEW_PATIENT_MOBILE_LABEL")}
          required
        >
          {(control) => (
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-10 items-center rounded-lg border border-input bg-muted px-3 text-sm"
              >
                +91
              </span>
              <Input
                {...control}
                autoComplete="off"
                inputMode="numeric"
                maxLength={10}
                onBlur={() => blur("mobile")}
                onChange={(e) =>
                  set("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder={getUiLabel("ADMIN_NEW_PATIENT_MOBILE_PLACEHOLDER")}
                value={draft.mobile}
              />
            </div>
          )}
        </FormField>
        <FormField
          error={shown("email")}
          hint={getUiLabel("ADMIN_NEW_PATIENT_EMAIL_HELPER")}
          label={getUiLabel("ADMIN_NEW_PATIENT_EMAIL_LABEL")}
        >
          {(control) => (
            <Input
              {...control}
              autoComplete="off"
              onBlur={() => blur("email")}
              onChange={(e) => set("email", e.target.value)}
              placeholder={getUiLabel("ADMIN_NEW_PATIENT_EMAIL_PLACEHOLDER")}
              type="email"
              value={draft.email}
            />
          )}
        </FormField>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField
          disabled={clinics === null && !clinicsFailed}
          errorMessage={clinicError}
          labelKey="ADMIN_NEW_PATIENT_CLINIC_LABEL"
          onBlur={() => blur("clinic")}
          onChange={(e) => set("clinic", e.target.value)}
          required
          value={draft.clinic}
        >
          {(clinics ?? []).map((clinic) => (
            <option key={clinic.id} value={clinic.id}>
              {clinic.isLive
                ? clinic.name
                : getUiLabel("ADMIN_CLINIC_OPTION_NOT_LIVE", {
                    clinic: clinic.name,
                  })}
            </option>
          ))}
        </SelectField>
      </div>
    </form>
  );

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("ADMIN_NEW_PATIENT_TITLE")}
        </h1>
        <Badge variant="warning">
          {getUiLabel("ADMIN_NEW_PATIENT_NOT_SAVED_BADGE")}
        </Badge>
      </header>
      <Tabs
        ariaLabel={getUiLabel("ADMIN_NEW_PATIENT_TABS_ARIA")}
        tabs={[
          {
            value: "details",
            label: getUiLabel("ADMIN_NEW_PATIENT_TAB_DETAILS"),
            content: details,
          },
          {
            // Enabled by ADM-012, which builds this tab.
            value: "medical-history",
            label: getUiLabel("ADMIN_NEW_PATIENT_TAB_MEDICAL_HISTORY"),
            content: null,
            disabled: true,
          },
        ]}
      />
      <UnsavedChangesDialog
        onDiscard={guard.discard}
        onKeepEditing={guard.keepEditing}
        open={guard.dialogOpen}
      />
    </div>
  );
}
