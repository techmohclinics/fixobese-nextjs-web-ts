"use client";

import Link from "@/components/ui/app-link";
import SendAppLink from "@/components/patient/send-app-link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import useUnsavedGuard from "@/hooks/use-unsaved-guard";
import { apiRequest } from "@/lib/api/client";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import type { CreatedPatient } from "@/lib/patient/erp-new-patient";
import { onboardingBadgeText } from "@/lib/patient/onboarding";
import { useToast } from "@/providers/toast-provider";
import {
  BLOOD_GROUPS,
  EMPTY_NEW_PATIENT,
  LIMITS,
  REPORT_PREFERENCES,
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
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import LabelButton from "@/components/ui/label-button";
import TextareaField from "@/components/ui/textarea-field";
import type { PlainUiLabelKey } from "@/types";
import TextField from "@/components/ui/text-field";
import UnsavedChangesDialog from "@/components/ui/unsaved-changes-dialog";

/** Names shown in "Missing or invalid: ...". */
const FIELD_LABEL: Record<NewPatientField, PlainUiLabelKey> = {
  firstName: "ADMIN_NEW_PATIENT_FIRST_NAME_LABEL",
  middleName: "ADMIN_NEW_PATIENT_MIDDLE_NAME_LABEL",
  lastName: "ADMIN_NEW_PATIENT_LAST_NAME_LABEL",
  dateOfBirth: "ADMIN_NEW_PATIENT_DOB_LABEL",
  gender: "ADMIN_NEW_PATIENT_GENDER_LABEL",
  mobile: "ADMIN_NEW_PATIENT_MOBILE_LABEL",
  email: "ADMIN_NEW_PATIENT_EMAIL_LABEL",
  clinic: "ADMIN_NEW_PATIENT_CLINIC_LABEL",
  bloodGroup: "ADMIN_NEW_PATIENT_BLOOD_GROUP_LABEL",
  uid: "ADMIN_NEW_PATIENT_UID_LABEL",
  reportPreference: "ADMIN_NEW_PATIENT_REPORT_PREFERENCE_LABEL",
  alternatePhone: "ADMIN_NEW_PATIENT_ALT_PHONE_LABEL",
  referredBy: "ADMIN_NEW_PATIENT_REFERRED_BY_LABEL",
  notes: "ADMIN_NEW_PATIENT_NOTES_LABEL",
  medication: "ADMIN_NEW_PATIENT_MEDICATION_LABEL",
  medicalHistory: "ADMIN_NEW_PATIENT_MEDICAL_HISTORY_LABEL",
  surgicalHistory: "ADMIN_NEW_PATIENT_SURGICAL_HISTORY_LABEL",
  familyHistory: "ADMIN_NEW_PATIENT_FAMILY_HISTORY_LABEL",
  allergyHistory: "ADMIN_NEW_PATIENT_ALLERGY_HISTORY_LABEL",
  occupation: "ADMIN_NEW_PATIENT_OCCUPATION_LABEL",
  activityLevel: "ADMIN_NEW_PATIENT_ACTIVITY_LEVEL_LABEL",
};

const MEDICAL_FIELDS: string[] = [
  "medication",
  "medicalHistory",
  "surgicalHistory",
  "familyHistory",
  "allergyHistory",
  "occupation",
  "activityLevel",
];

type ClinicOption = { id: string; name: string; isLive: boolean };

const REPORT_PREFERENCE_LABEL = {
  App: "ADMIN_NEW_PATIENT_REPORT_PREF_APP",
  Email: "ADMIN_NEW_PATIENT_REPORT_PREF_EMAIL",
  Print: "ADMIN_NEW_PATIENT_REPORT_PREF_PRINT",
} as const;

const GENDER_LABEL = {
  Male: "ADMIN_NEW_PATIENT_GENDER_MALE_LABEL",
  Female: "ADMIN_NEW_PATIENT_GENDER_FEMALE_LABEL",
} as const;

/**
 * New Patient (ADM-011): the "Patient details" section, the same fields the patient fills
 * in the app. Saving (ADM-013) and the Medical History tab (ADM-012) are built on top: they
 * add the next-step actions of the onboarding assessment.
 */
export default function NewPatientScreen() {
  const { getUiLabel } = useUiLabels();
  const context = useClinicContext();
  const [stored, setDraft] = useState<NewPatientDetails>(EMPTY_NEW_PATIENT);
  const [touched, setTouched] = useState<Set<NewPatientField>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [clinics, setClinics] = useState<ClinicOption[] | null>(null);
  const [clinicsFailed, setClinicsFailed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState("details");
  const guard = useUnsavedGuard(dirty);
  const router = useRouter();
  const { toast } = useToast();
  const [whatsapp, setWhatsapp] = useState(false);
  const [sendLink, setSendLink] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<CreatedPatient | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  // What the ERP refused, as fixed codes by field; cleared when that field is edited (ADM-014).
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [retryable, setRetryable] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const formRef = useRef<HTMLFormElement>(null);
  // One key per form: a retry after a lost answer returns the same patient (ADM-013 AC-8).
  const idempotencyKey = useRef<string | null>(null);
  const linkTicked = whatsapp && sendLink;

  useEffect(() => {
    let live = true;
    apiRequest<{ clinics: ClinicOption[] }>("/api/patients/clinics")
      .then(({ data }) => live && setClinics(data.clinics))
      .catch(() => live && setClinicsFailed(true));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (Object.keys(serverErrors).length > 0)
      focusFirstInvalid(formRef.current);
  }, [serverErrors]);

  // Save stays off until the rate-limit wait is over.
  useEffect(() => {
    if (blockedUntil <= Date.now()) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [blockedUntil]);
  const waitSeconds = Math.max(0, Math.ceil((blockedUntil - now) / 1000));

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
  const SERVER_KEY: Record<string, PlainUiLabelKey> = {
    "mobile:duplicate": "ADMIN_NEW_PATIENT_MOBILE_DUPLICATE_ERROR",
    "mobile:other_clinic": "ADMIN_NEW_PATIENT_MOBILE_REGISTERED_ERROR",
    "uid:duplicate": "ADMIN_NEW_PATIENT_UID_DUPLICATE_ERROR",
    "clinic:invalid": "ADMIN_NEW_PATIENT_CLINIC_ERROR",
  };
  const shown = (field: NewPatientField) => {
    const serverKey = SERVER_KEY[`${field}:${serverErrors[field]}`];
    if (serverKey) return getUiLabel(serverKey);
    const error = errors[field];
    return error && (submitted || touched.has(field))
      ? getUiLabel(error.key as never, error.params as never)
      : undefined;
  };

  const set = <K extends NewPatientField>(
    field: K,
    value: NewPatientDetails[K],
  ) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setServerErrors((current) => {
      if (!(field in current)) return current;
      const rest = { ...current };
      delete rest[field];
      return rest;
    });
    setTouched((current) => new Set(current).add(field));
    setDirty(true);
  };
  const blur = (field: NewPatientField) =>
    setTouched((current) => new Set(current).add(field));

  const noClinic = clinics !== null && clinics.length === 0;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    attempt();
  };
  const attempt = () => {
    setSubmitted(true);
    const failing = Object.keys(errors);
    // Show the tab that holds the first problem.
    if (failing.length > 0 && failing.every((f) => MEDICAL_FIELDS.includes(f)))
      setTab("medical-history");
    if (noClinic || failing.length > 0) {
      setFormError(
        failing.length > 0
          ? getUiLabel("ADMIN_NEW_PATIENT_MISSING_FIELDS_ERROR", {
              fields: failing
                .map((f) => getUiLabel(FIELD_LABEL[f as NewPatientField]))
                .join(", "),
            })
          : null,
      );
      return;
    }
    void save();
  };

  const loadClinics = () =>
    apiRequest<{ clinics: ClinicOption[] }>("/api/patients/clinics")
      .then(({ data }) => setClinics(data.clinics))
      .catch(() => setClinicsFailed(true));

  /** Every failure of the create call, as a field error or a banner (ADM-014). */
  const handleFailure = (failure: unknown) => {
    const { code, details, retryAfterSeconds } = failure as {
      code?: string;
      details?: { fields?: Record<string, string>; retryIn?: number };
      retryAfterSeconds?: number;
    };
    setRetryable(false);
    // The ERP refused it, so nothing was created and a fresh key is safe.
    const refused = Boolean(details?.fields) || code === "out_of_scope";
    if (refused) idempotencyKey.current = null;
    if (code === "out_of_scope") {
      setServerErrors({ clinic: "invalid" });
      setDraft((c) => ({ ...c, clinic: "" }));
      void loadClinics();
      return;
    }
    if (details?.fields) {
      const fields = details.fields;
      setServerErrors(fields);
      if (fields.clinic) {
        setDraft((c) => ({ ...c, clinic: "" }));
        void loadClinics();
      }
      if (fields.sendAppLink) {
        setFormError(
          getUiLabel(
            fields.sendAppLink === "whatsapp_not_agreed"
              ? "ADMIN_NEW_PATIENT_LINK_WHATSAPP_ERROR"
              : "ADMIN_NEW_PATIENT_LINK_UNAVAILABLE_ERROR",
          ),
        );
        return;
      }
      const loose = Object.keys(fields).filter(
        (f) => fields[f] === "invalid" && f in FIELD_LABEL,
      );
      if (loose.length > 0)
        setFormError(
          getUiLabel("ADMIN_NEW_PATIENT_MISSING_FIELDS_ERROR", {
            fields: loose
              .map((f) => getUiLabel(FIELD_LABEL[f as NewPatientField]))
              .join(", "),
          }),
        );
      return;
    }
    if (code === "rate_limited") {
      const seconds = details?.retryIn ?? retryAfterSeconds ?? 60;
      setNow(Date.now());
      setBlockedUntil(Date.now() + seconds * 1000);
      idempotencyKey.current = null;
      return;
    }
    if (
      code === "idempotency_key_reused" ||
      code === "request_in_progress" ||
      code === "conflict"
    ) {
      setFormError(getUiLabel("ADMIN_NEW_PATIENT_IN_PROGRESS_ERROR"));
      return;
    }
    // 5xx or network: keep the data and the key so Try again cannot double-create.
    setFormError(getUiLabel("ADMIN_NEW_PATIENT_GENERIC_ERROR"));
    setRetryable(true);
  };

  const save = async () => {
    if (busy || saved) return;
    setBusy(true);
    setFormError(null);
    setServerErrors({});
    setRetryable(false);
    idempotencyKey.current ??= crypto.randomUUID();
    try {
      const { data } = await apiRequest<CreatedPatient>("/api/patients", {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey.current },
        body: {
          ...draft,
          bloodGroup: draft.bloodGroup || null,
          reportPreference: draft.reportPreference || null,
          whatsapp,
          sendAppLink: linkTicked,
        },
      });
      setSaved(data);
      setDirty(false);
      toast({
        message: data.appLinkRequested
          ? getUiLabel("ADMIN_NEW_PATIENT_SAVED_LINK_TOAST", {
              mobile: data.mobile,
            })
          : getUiLabel("ADMIN_NEW_PATIENT_SAVED_TOAST"),
        tone: "success",
      });
    } catch (failure) {
      handleFailure(failure);
    } finally {
      setBusy(false);
    }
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

  const text = (
    field: NewPatientField,
    labelKey: PlainUiLabelKey,
    placeholderKey: PlainUiLabelKey,
    maxLength?: number,
  ) => (
    <TextField
      autoComplete="off"
      errorMessage={shown(field)}
      labelKey={labelKey}
      maxLength={maxLength}
      onBlur={() => blur(field)}
      onChange={(e) => set(field, e.target.value as never)}
      placeholderKey={placeholderKey}
      value={draft[field]}
    />
  );
  const area = (
    field: NewPatientField,
    labelKey: PlainUiLabelKey,
    placeholderKey: PlainUiLabelKey,
  ) => (
    <TextareaField
      errorMessage={shown(field)}
      labelKey={labelKey}
      onBlur={() => blur(field)}
      onChange={(e) => set(field, e.target.value as never)}
      placeholderKey={placeholderKey}
      rows={3}
      value={draft[field]}
    />
  );

  const details = (
    <form noValidate onSubmit={submit} ref={formRef}>
      <fieldset
        className="grid min-w-0 gap-6 border-0 p-0"
        disabled={Boolean(saved)}
      >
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
            hint={
              serverErrors.mobile === "duplicate" ? (
                <Link
                  className="underline"
                  href={`/patients?q=${encodeURIComponent(draft.mobile)}`}
                >
                  {getUiLabel("ADMIN_NEW_PATIENT_MOBILE_OPEN_LINK")}
                </Link>
              ) : (
                getUiLabel("ADMIN_NEW_PATIENT_MOBILE_HELPER")
              )
            }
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
                    set(
                      "mobile",
                      e.target.value.replace(/\D/g, "").slice(0, 10),
                    )
                  }
                  placeholder={getUiLabel(
                    "ADMIN_NEW_PATIENT_MOBILE_PLACEHOLDER",
                  )}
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
        <section className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">
              {getUiLabel("ADMIN_NEW_PATIENT_CLINIC_ONLY_SECTION_TITLE")}
            </h2>
            {/* Phase 2 placeholder: drawn, disabled, does nothing. */}
            <Button
              disabled
              title={getUiLabel("ADMIN_NEW_PATIENT_ABDM_TOOLTIP")}
              type="button"
              variant="outline"
            >
              {getUiLabel("ADMIN_NEW_PATIENT_ABDM_BUTTON")}
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <FormField label={getUiLabel("ADMIN_NEW_PATIENT_STATUS_LABEL")}>
              {(control) => (
                <Input
                  {...control}
                  placeholder={getUiLabel("PATIENT_STATUS_ACTIVE_BADGE")}
                  readOnly
                  value={getUiLabel("PATIENT_STATUS_ACTIVE_BADGE")}
                />
              )}
            </FormField>
            <SelectField
              labelKey="ADMIN_NEW_PATIENT_BLOOD_GROUP_LABEL"
              onChange={(e) =>
                set(
                  "bloodGroup",
                  e.target.value as NewPatientDetails["bloodGroup"],
                )
              }
              value={draft.bloodGroup}
            >
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </SelectField>
            {text(
              "uid",
              "ADMIN_NEW_PATIENT_UID_LABEL",
              "ADMIN_NEW_PATIENT_UID_PLACEHOLDER",
              LIMITS.shortText,
            )}
            <SelectField
              labelKey="ADMIN_NEW_PATIENT_REPORT_PREFERENCE_LABEL"
              onChange={(e) =>
                set(
                  "reportPreference",
                  e.target.value as NewPatientDetails["reportPreference"],
                )
              }
              value={draft.reportPreference}
            >
              {REPORT_PREFERENCES.map((preference) => (
                <option key={preference} value={preference}>
                  {getUiLabel(REPORT_PREFERENCE_LABEL[preference])}
                </option>
              ))}
            </SelectField>
            {text(
              "alternatePhone",
              "ADMIN_NEW_PATIENT_ALT_PHONE_LABEL",
              "ADMIN_NEW_PATIENT_ALT_PHONE_PLACEHOLDER",
            )}
            {text(
              "referredBy",
              "ADMIN_NEW_PATIENT_REFERRED_BY_LABEL",
              "ADMIN_NEW_PATIENT_REFERRED_BY_PLACEHOLDER",
              LIMITS.shortText,
            )}
          </div>
          {area(
            "notes",
            "ADMIN_NEW_PATIENT_NOTES_LABEL",
            "ADMIN_NEW_PATIENT_NOTES_PLACEHOLDER",
          )}
        </section>
        <section className="grid gap-2">
          <Checkbox
            checked={whatsapp}
            label={getUiLabel("ADMIN_NEW_PATIENT_WHATSAPP_AGREED_LABEL")}
            onChange={(e) => {
              setWhatsapp(e.target.checked);
              setDirty(true);
            }}
          />
          <Checkbox
            checked={linkTicked}
            disabled={!whatsapp}
            label={getUiLabel("ADMIN_NEW_PATIENT_SEND_LINK_LABEL")}
            onChange={(e) => {
              setSendLink(e.target.checked);
              setDirty(true);
            }}
          />
          <p className="text-sm text-muted-foreground">
            {getUiLabel("ADMIN_NEW_PATIENT_SEND_LINK_HELPER")}
          </p>
        </section>
      </fieldset>
    </form>
  );

  const history = (
    <form noValidate onSubmit={submit}>
      <fieldset
        className="grid min-w-0 gap-4 border-0 p-0"
        disabled={Boolean(saved)}
      >
        {area(
          "medication",
          "ADMIN_NEW_PATIENT_MEDICATION_LABEL",
          "ADMIN_NEW_PATIENT_MEDICATION_PLACEHOLDER",
        )}
        {area(
          "medicalHistory",
          "ADMIN_NEW_PATIENT_MEDICAL_HISTORY_LABEL",
          "ADMIN_NEW_PATIENT_MEDICAL_HISTORY_PLACEHOLDER",
        )}
        {area(
          "surgicalHistory",
          "ADMIN_NEW_PATIENT_SURGICAL_HISTORY_LABEL",
          "ADMIN_NEW_PATIENT_SURGICAL_HISTORY_PLACEHOLDER",
        )}
        {area(
          "familyHistory",
          "ADMIN_NEW_PATIENT_FAMILY_HISTORY_LABEL",
          "ADMIN_NEW_PATIENT_FAMILY_HISTORY_PLACEHOLDER",
        )}
        {area(
          "allergyHistory",
          "ADMIN_NEW_PATIENT_ALLERGY_HISTORY_LABEL",
          "ADMIN_NEW_PATIENT_ALLERGY_HISTORY_PLACEHOLDER",
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {text(
            "occupation",
            "ADMIN_NEW_PATIENT_OCCUPATION_LABEL",
            "ADMIN_NEW_PATIENT_OCCUPATION_PLACEHOLDER",
            LIMITS.shortText,
          )}
          {text(
            "activityLevel",
            "ADMIN_NEW_PATIENT_ACTIVITY_LEVEL_LABEL",
            "ADMIN_NEW_PATIENT_ACTIVITY_LEVEL_PLACEHOLDER",
            LIMITS.shortText,
          )}
        </div>
      </fieldset>
    </form>
  );

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("ADMIN_NEW_PATIENT_TITLE")}
        </h1>
        {saved ? (
          <>
            <Badge variant="success">
              {getUiLabel("ADMIN_NEW_PATIENT_SAVED_BADGE")}
            </Badge>
            <Badge variant="neutral">{saved.id}</Badge>
            <Badge variant="neutral">
              {onboardingBadgeText(
                { status: "AWAITING_PATIENT", done: 0, tone: "neutral" },
                getUiLabel,
              )}
            </Badge>
          </>
        ) : (
          <Badge variant="warning">
            {getUiLabel("ADMIN_NEW_PATIENT_NOT_SAVED_BADGE")}
          </Badge>
        )}
        {saved ? null : (
          <LabelButton
            className="ml-auto"
            disabled={(clinics === null && !clinicsFailed) || waitSeconds > 0}
            isLoading={busy}
            labelKey="COMMON_BUTTON_SAVE"
            onClick={attempt}
          />
        )}
      </header>
      {waitSeconds > 0 ? (
        <p
          className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {getUiLabel("ADMIN_NEW_PATIENT_RATE_LIMIT_ERROR", {
            minutes: Math.ceil(waitSeconds / 60),
          } as never)}
        </p>
      ) : null}
      {formError ? (
        <div
          className="flex flex-wrap items-center gap-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          <span>{formError}</span>
          {retryable ? (
            <LabelButton
              disabled={busy}
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={attempt}
              variant="outline"
            />
          ) : null}
        </div>
      ) : null}
      {saved ? (
        <section
          aria-label={getUiLabel("ADMIN_NEW_PATIENT_NEXT_STEP_TITLE")}
          className="grid gap-3 rounded-lg border bg-card p-4"
        >
          <h2 className="text-base font-semibold">
            {getUiLabel("ADMIN_NEW_PATIENT_NEXT_STEP_TITLE")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {/* The assessment record is ADM-020. */}
            <LabelButton
              labelKey="ADMIN_NEW_PATIENT_FILL_ASSESSMENT_BUTTON"
              onClick={() =>
                router.push(`/onboarding/${encodeURIComponent(saved.id)}`)
              }
            />
            {saved.appLinkRequested || linkSent ? null : (
              <SendAppLink
                labelKey="ADMIN_NEW_PATIENT_SEND_LINK_BUTTON"
                onSent={() => setLinkSent(true)}
                patientId={saved.id}
                state={{
                  canSend: true,
                  mobile: saved.mobile,
                  status: "no_app_account",
                  // Ticked at creation = agreed; otherwise the patient was never asked.
                  whatsapp: whatsapp ? true : null,
                }}
              />
            )}
            <LabelButton
              labelKey="ADMIN_NEW_PATIENT_BACK_BUTTON"
              onClick={() => router.push("/patients")}
              variant="outline"
            />
          </div>
        </section>
      ) : null}
      <Tabs
        ariaLabel={getUiLabel("ADMIN_NEW_PATIENT_TABS_ARIA")}
        onValueChange={setTab}
        value={tab}
        tabs={[
          {
            value: "details",
            label: getUiLabel("ADMIN_NEW_PATIENT_TAB_DETAILS"),
            content: details,
          },
          {
            value: "medical-history",
            label: getUiLabel("ADMIN_NEW_PATIENT_TAB_MEDICAL_HISTORY"),
            content: history,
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
