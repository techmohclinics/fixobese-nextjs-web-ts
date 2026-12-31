"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError, isAppError } from "@/lib/errors/app-error";
import { formatClinicDate } from "@/lib/patient/datetime";
import { formatMobile } from "@/lib/patient/app-account";
import { dobError, emailError, localToday } from "@/lib/patient/new-patient";
import {
  personNameError,
  type DetailsFieldCode,
  type PersonalDetails,
} from "@/lib/patient/personal-details";
import type { PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import WellbeingHistoryCard from "@/components/patient/wellbeing-history-card";
import HealthCard from "@/components/patient/health-card";
import NotificationsConsentCard from "@/components/patient/notifications-card";
import PackageCard from "@/components/patient/package-card";
import { Card } from "@/components/ui/card";
import DateField from "@/components/ui/date-field";
import FormDialog from "@/components/ui/form-dialog";
import FormField from "@/components/ui/form-field";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Radio from "@/components/ui/radio";
import TextField from "@/components/ui/text-field";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
/** `2026-01-05` as `05 Jan 2026`. */
const dayText = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d} ${MONTHS[Number(m) - 1]} ${y}` : iso;
};
const lastTen = (mobile: string) => mobile.replace(/\D/g, "").slice(-10);

const CODE_LABEL: Record<DetailsFieldCode, PlainUiLabelKey> = {
  name: "ADMIN_PROFILE_EDIT_NAME_ERROR",
  dob_future: "ADMIN_NEW_PATIENT_DOB_FUTURE_ERROR",
  dob_young: "ADMIN_NEW_PATIENT_DOB_UNDER_18_ERROR",
  dob_old: "ADMIN_PROFILE_EDIT_DOB_OLD_ERROR",
  full_name_long: "ADMIN_PROFILE_EDIT_FULL_NAME_ERROR",
  mobile_invalid: "ADMIN_PROFILE_EDIT_MOBILE_ERROR",
  mobile_same: "ADMIN_PROFILE_EDIT_MOBILE_SAME_ERROR",
  mobile_taken: "ADMIN_PROFILE_EDIT_MOBILE_TAKEN_ERROR",
  invalid: "ADMIN_PROFILE_EDIT_ERROR",
};

type Props = {
  patientId: string;
  /** `patient.edit_demographics`: shows Edit. Other roles read the card only. */
  canEdit: boolean;
  /** `measurement.record` and `measurement.record_body_comp`: Record a reading (ADM-032). */
  canRecord?: boolean;
  canRecordBodyComp?: boolean;
  /** `wellbeing.view`: draws the Wellbeing history card (ADM-033). */
  canViewWellbeing?: boolean;
  /** False when Overview carries the Package card (Endocrinologist, FRD 4.13). */
  showPackage?: boolean;
};

/** Tab "Profile & settings": the Personal details card (ADM-029) and its edit dialog (ADM-030). */
function PersonalDetailsCard({
  canEdit,
  patientId,
}: Pick<Props, "canEdit" | "patientId">) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const base = `/api/patients/${encodeURIComponent(patientId)}/details`;
  const [details, setDetails] = useState<PersonalDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    gender: "" as string,
    email: "",
    dateOfBirth: "",
    mobile: "",
  });

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<PersonalDetails>(base);
      setDetails(data);
    } catch {
      setFailed(true);
    }
  }, [base]);
  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const dash = getUiLabel("PATIENT_VALUE_NONE_LABEL");

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("ADMIN_PROFILE_LOAD_ERROR")}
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
  if (!details) return <SkeletonCard lines={6} />;

  const startEdit = () => {
    setDraft({
      firstName: details.firstName,
      middleName: details.middleName,
      lastName: details.lastName,
      gender: details.gender ?? "",
      email: details.email,
      dateOfBirth: details.dateOfBirth,
      mobile: lastTen(details.mobile),
    });
    setOpen(true);
  };
  const set = (key: keyof typeof draft, value: string) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const mobileChanged = draft.mobile !== lastTen(details.mobile);

  const validate = () => {
    const errors: Record<string, string> = {};
    const name = (
      k: "firstName" | "middleName" | "lastName",
      required: boolean,
    ) => {
      const e = personNameError(draft[k], required);
      if (e)
        errors[k] = getUiLabel(
          e === "required"
            ? k === "lastName"
              ? "ADMIN_NEW_PATIENT_LAST_NAME_REQUIRED"
              : "ADMIN_NEW_PATIENT_FIRST_NAME_REQUIRED"
            : "ADMIN_PROFILE_EDIT_NAME_ERROR",
        );
    };
    name("firstName", true);
    name("middleName", false);
    name("lastName", true);
    if (draft.dateOfBirth !== details.dateOfBirth) {
      const e = dobError(draft.dateOfBirth, localToday());
      if (e) errors.dateOfBirth = getUiLabel(e);
    }
    const mail = emailError(draft.email);
    if (mail) errors.email = getUiLabel(mail);
    if (mobileChanged && !/^[6-9]\d{9}$/.test(draft.mobile))
      errors.mobile = getUiLabel("ADMIN_PROFILE_EDIT_MOBILE_ERROR");
    return errors;
  };

  const save = async () => {
    const changes: Record<string, string | null> = {};
    const same = (a: string, b: string) => a.trim() === b.trim();
    if (!same(draft.firstName, details.firstName))
      changes.firstName = draft.firstName.trim();
    if (!same(draft.middleName, details.middleName))
      changes.middleName = draft.middleName.trim() || null;
    if (!same(draft.lastName, details.lastName))
      changes.lastName = draft.lastName.trim();
    if (draft.gender && draft.gender !== details.gender)
      changes.gender = draft.gender;
    if (!same(draft.email, details.email))
      changes.email = draft.email.trim() || null;
    if (draft.dateOfBirth !== details.dateOfBirth)
      changes.dateOfBirth = draft.dateOfBirth;

    // The ERP's field messages come back as fixed codes; they are worded here.
    const worded = (failure: unknown): never => {
      const { details: info } =
        (failure as {
          details?: { fields?: Record<string, DetailsFieldCode> };
        }) ?? {};
      if (isAppError(failure) && info?.fields) {
        const fieldErrors: Record<string, string[]> = {};
        for (const [k, code] of Object.entries(info.fields))
          fieldErrors[k] = [getUiLabel(CODE_LABEL[code] ?? CODE_LABEL.invalid)];
        throw new AppError({ kind: "validation", status: 422, fieldErrors });
      }
      throw failure;
    };

    let current = details;
    try {
      if (Object.keys(changes).length) {
        const { data } = await apiRequest<PersonalDetails>(base, {
          method: "POST",
          body: { ...changes, expectedModified: current.modified },
        });
        current = data;
      }
      if (mobileChanged) {
        const { data } = await apiRequest<PersonalDetails>(`${base}/mobile`, {
          method: "POST",
          body: { mobile: draft.mobile, expectedModified: current.modified },
        });
        current = data;
      }
    } catch (failure) {
      // What the first call saved is real: show it, even when the second call failed.
      if (current !== details) setDetails(current);
      worded(failure);
    }
    setDetails(current);
    toast({
      message: getUiLabel("ADMIN_PROFILE_EDIT_SAVED_TOAST"),
      tone: "success",
    });
  };

  const row = (labelKey: PlainUiLabelKey, value: React.ReactNode) => (
    <div className="grid gap-0.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <dt className="text-muted-foreground">{getUiLabel(labelKey)}</dt>
      <dd>{value || dash}</dd>
    </div>
  );
  const changed = details.lastChanged;

  return (
    <Card className="grid gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {getUiLabel("ADMIN_PROFILE_PERSONAL_TITLE")}
        </h2>
        {canEdit ? (
          <LabelButton
            labelKey="ADMIN_PROFILE_EDIT_BUTTON"
            onClick={startEdit}
            variant="outline"
          />
        ) : null}
      </div>
      <dl className="grid gap-2 text-sm">
        {row(
          "ADMIN_PROFILE_PHOTO_LABEL",
          details.photoUrl ? (
            <span className="inline-flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed link */}
              <img
                alt=""
                className="size-8 rounded-full object-cover"
                src={details.photoUrl}
              />
              {getUiLabel("ADMIN_PROFILE_PHOTO_UPLOADED")}
            </span>
          ) : (
            getUiLabel("ADMIN_PROFILE_PHOTO_NONE")
          ),
        )}
        {row("ADMIN_PROFILE_FIRST_NAME_LABEL", details.firstName)}
        {row("ADMIN_PROFILE_MIDDLE_NAME_LABEL", details.middleName)}
        {row("ADMIN_PROFILE_LAST_NAME_LABEL", details.lastName)}
        {row("ADMIN_PROFILE_GENDER_LABEL", details.gender)}
        {row("ADMIN_PROFILE_MOBILE_LABEL", formatMobile(details.mobile))}
        {row("ADMIN_PROFILE_EMAIL_LABEL", details.email)}
        {row(
          "ADMIN_PROFILE_DOB_LABEL",
          details.dateOfBirth ? dayText(details.dateOfBirth) : "",
        )}
        {row(
          "ADMIN_PROFILE_LAST_CHANGED_LABEL",
          changed
            ? changed.byPatient
              ? getUiLabel("ADMIN_PROFILE_LAST_CHANGED_PATIENT", {
                  date: formatClinicDate(changed.on),
                })
              : getUiLabel("ADMIN_PROFILE_LAST_CHANGED_STAFF", {
                  staff: changed.by ?? dash,
                  date: formatClinicDate(changed.on),
                })
            : "",
        )}
      </dl>
      {canEdit ? (
        <FormDialog
          mode="edit"
          onOpenChange={setOpen}
          onSave={save}
          open={open}
          titleKey="ADMIN_PROFILE_EDIT_TITLE"
          validate={validate}
        >
          {({ busy, errors }) => (
            <fieldset className="grid gap-4 border-0 p-0" disabled={busy}>
              <div className="grid gap-4 md:grid-cols-3">
                <TextField
                  autoComplete="off"
                  errorMessage={errors.firstName}
                  labelKey="ADMIN_PROFILE_FIRST_NAME_LABEL"
                  name="firstName"
                  onChange={(e) => set("firstName", e.target.value)}
                  placeholderKey="ADMIN_NEW_PATIENT_FIRST_NAME_PLACEHOLDER"
                  required
                  value={draft.firstName}
                />
                <TextField
                  autoComplete="off"
                  errorMessage={errors.middleName}
                  labelKey="ADMIN_PROFILE_MIDDLE_NAME_LABEL"
                  name="middleName"
                  onChange={(e) => set("middleName", e.target.value)}
                  placeholderKey="ADMIN_NEW_PATIENT_MIDDLE_NAME_PLACEHOLDER"
                  value={draft.middleName}
                />
                <TextField
                  autoComplete="off"
                  errorMessage={errors.lastName}
                  labelKey="ADMIN_PROFILE_LAST_NAME_LABEL"
                  name="lastName"
                  onChange={(e) => set("lastName", e.target.value)}
                  placeholderKey="ADMIN_NEW_PATIENT_LAST_NAME_PLACEHOLDER"
                  required
                  value={draft.lastName}
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <DateField
                  errorMessage={errors.dateOfBirth}
                  label={getUiLabel("ADMIN_PROFILE_DOB_LABEL")}
                  max={localToday()}
                  onChange={(iso) => set("dateOfBirth", iso)}
                  required
                  value={draft.dateOfBirth}
                />
                <fieldset className="grid content-start gap-2">
                  <legend className="mb-2 text-sm font-medium">
                    {getUiLabel("ADMIN_PROFILE_GENDER_LABEL")}
                  </legend>
                  <div className="flex gap-6">
                    {(["Male", "Female"] as const).map((g) => (
                      <Radio
                        checked={draft.gender === g}
                        key={g}
                        label={getUiLabel(
                          g === "Male"
                            ? "ADMIN_NEW_PATIENT_GENDER_MALE_LABEL"
                            : "ADMIN_NEW_PATIENT_GENDER_FEMALE_LABEL",
                        )}
                        name="gender"
                        onChange={() => set("gender", g)}
                        value={g}
                      />
                    ))}
                  </div>
                </fieldset>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  error={errors.mobile}
                  label={getUiLabel("ADMIN_PROFILE_MOBILE_LABEL")}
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
                <TextField
                  autoComplete="off"
                  errorMessage={errors.email}
                  labelKey="ADMIN_PROFILE_EMAIL_LABEL"
                  name="email"
                  onChange={(e) => set("email", e.target.value)}
                  placeholderKey="ADMIN_NEW_PATIENT_EMAIL_PLACEHOLDER"
                  value={draft.email}
                />
              </div>
              {mobileChanged ? (
                <p className="text-sm text-muted-foreground" role="status">
                  {getUiLabel("ADMIN_PROFILE_EDIT_MOBILE_NOTICE")}
                </p>
              ) : null}
            </fieldset>
          )}
        </FormDialog>
      ) : null}
    </Card>
  );
}

/** Tab "Profile & settings": Personal details (ADM-029/030) and Health data (ADM-032). */
export default function ProfileTab({
  canRecord = false,
  canRecordBodyComp = false,
  canViewWellbeing = false,
  showPackage = true,
  ...rest
}: Props) {
  return (
    <div className="grid gap-4">
      <PersonalDetailsCard canEdit={rest.canEdit} patientId={rest.patientId} />
      <HealthCard
        canRecord={canRecord}
        canRecordBodyComp={canRecordBodyComp}
        patientId={rest.patientId}
      />
      {showPackage ? <PackageCard patientId={rest.patientId} /> : null}
      {canViewWellbeing ? (
        <WellbeingHistoryCard patientId={rest.patientId} />
      ) : null}
      <NotificationsConsentCard patientId={rest.patientId} />
    </div>
  );
}
