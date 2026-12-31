"use client";

import useUiLabels from "@/hooks/use-ui-label";
import { WHEN_TO_TAKE, type MedicationRow } from "@/lib/masters/erp-records";
import type { LabelTranslator, PlainUiLabelKey } from "@/types";
import Badge from "@/components/ui/badge";
import TextField from "@/components/ui/text-field";
import MasterPage from "@/components/masters/master-page";
import { SelectRow, StatusRow } from "@/components/masters/master-fields";

type Options = {
  dosageForms: string[];
  dosages: string[];
  durations: string[];
};
type Draft = {
  name: string;
  genericName: string;
  dosageForm: string;
  strengths: string;
  defaultDosage: string;
  defaultDuration: string;
  appLabel: string;
  whenToTake: string;
  active: boolean;
};

const WHEN_LABEL = {
  "After food": "ENDO_WHEN_AFTER_FOOD",
  "Before food": "ENDO_WHEN_BEFORE_FOOD",
  "With food": "ENDO_WHEN_WITH_FOOD",
  "Empty stomach": "ENDO_WHEN_EMPTY_STOMACH",
  "At bedtime": "ENDO_WHEN_AT_BEDTIME",
  "Any time": "ENDO_WHEN_ANY_TIME",
} as const satisfies Record<(typeof WHEN_TO_TAKE)[number], PlainUiLabelKey>;

const EMPTY: Draft = {
  name: "",
  genericName: "",
  dosageForm: "",
  strengths: "",
  defaultDosage: "",
  defaultDuration: "",
  appLabel: "",
  whenToTake: "",
  active: true,
};
const EMPTY_OPTIONS: Options = { dosageForms: [], dosages: [], durations: [] };

const select = (data: { rows: MedicationRow[]; options: Options }) => data;

const whenText = (t: LabelTranslator, value: string | null) =>
  value && value in WHEN_LABEL
    ? t(WHEN_LABEL[value as keyof typeof WHEN_LABEL])
    : (value ?? "");

/** Medications master (END-006): the medicines doctors can prescribe; Inactive hides one from the Prescribe list. */
export default function MedicationsMaster() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <MasterPage<MedicationRow, Draft, Options>
      base="/api/masters/medications"
      columns={() => [
        {
          id: "name",
          header: "ENDO_MEDICATIONS_COLUMN_NAME",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        {
          id: "generic",
          header: "ENDO_MEDICATIONS_COLUMN_GENERIC_NAME",
          cell: (r) => r.genericName,
          sortValue: (r) => r.genericName.toLowerCase(),
        },
        {
          id: "form",
          header: "ENDO_MEDICATIONS_COLUMN_DOSAGE_FORM",
          cell: (r) => r.dosageForm,
          sortValue: (r) => r.dosageForm.toLowerCase(),
        },
        {
          id: "strengths",
          header: "ENDO_MEDICATIONS_COLUMN_STRENGTHS",
          cell: (r) => r.strengths.join(", "),
        },
        {
          id: "dosage",
          header: "ENDO_MEDICATIONS_COLUMN_DEFAULT_DOSAGE",
          cell: (r) => r.defaultDosage ?? "",
        },
        {
          id: "duration",
          header: "ENDO_MEDICATIONS_COLUMN_DEFAULT_DURATION",
          cell: (r) => r.defaultDuration ?? "",
        },
        {
          id: "label",
          header: "ENDO_MEDICATIONS_COLUMN_APP_LABEL",
          cell: (r) => r.appLabel ?? "",
        },
        {
          id: "when",
          header: "ENDO_MEDICATIONS_COLUMN_WHEN_TO_TAKE",
          cell: (r) => whenText(t, r.whenToTake),
        },
        {
          id: "status",
          header: "ENDO_MASTER_STATUS_COLUMN",
          cell: (r) => (
            <Badge variant={r.active ? "info" : "neutral"}>
              {t(
                r.active
                  ? "ENDO_MASTER_STATUS_ACTIVE"
                  : "ENDO_MASTER_STATUS_INACTIVE",
              )}
            </Badge>
          ),
          sortValue: (r) => (r.active ? 0 : 1),
        },
      ]}
      emptyDraft={EMPTY}
      emptyOptions={EMPTY_OPTIONS}
      fields={({ busy, draft, errors, options, setDraft }) => (
        <>
          <TextField
            aria-required="true"
            disabled={busy}
            errorMessage={errors.name}
            labelKey="ENDO_MEDICATIONS_NAME_LABEL"
            placeholderKey="ENDO_MEDICATIONS_NAME_PLACEHOLDER"
            maxLength={100}
            name="name"
            onChange={(e) => setDraft({ name: e.target.value })}
            required
            value={draft.name}
          />
          <TextField
            disabled={busy}
            errorMessage={errors.genericName}
            labelKey="ENDO_MEDICATIONS_GENERIC_LABEL"
            placeholderKey="ENDO_MEDICATIONS_GENERIC_PLACEHOLDER"
            maxLength={140}
            name="genericName"
            onChange={(e) => setDraft({ genericName: e.target.value })}
            value={draft.genericName}
          />
          <p className="-mt-3 text-xs text-muted-foreground">
            {t("ENDO_MEDICATIONS_GENERIC_HELPER")}
          </p>
          <SelectRow
            disabled={busy}
            error={errors.dosageForm}
            id="med-form"
            labelKey="ENDO_MEDICATIONS_FORM_LABEL"
            onChange={(value) => setDraft({ dosageForm: value })}
            options={withCurrent(options.dosageForms, draft.dosageForm)}
            required
            value={draft.dosageForm}
          />
          <TextField
            aria-required="true"
            disabled={busy}
            errorMessage={errors.strengths}
            labelKey="ENDO_MEDICATIONS_STRENGTHS_LABEL"
            placeholderKey="ENDO_MEDICATIONS_STRENGTHS_PLACEHOLDER"
            maxLength={1000}
            name="strengths"
            onChange={(e) => setDraft({ strengths: e.target.value })}
            required
            value={draft.strengths}
          />
          <p className="-mt-3 text-xs text-muted-foreground">
            {t("ENDO_MEDICATIONS_STRENGTHS_HELPER")}
          </p>
          <SelectRow
            disabled={busy}
            error={errors.defaultDosage}
            id="med-dosage"
            labelKey="ENDO_MEDICATIONS_DEFAULT_DOSAGE_LABEL"
            onChange={(value) => setDraft({ defaultDosage: value })}
            options={withCurrent(options.dosages, draft.defaultDosage)}
            value={draft.defaultDosage}
          />
          <SelectRow
            disabled={busy}
            error={errors.defaultDuration}
            id="med-duration"
            labelKey="ENDO_MEDICATIONS_DEFAULT_DURATION_LABEL"
            onChange={(value) => setDraft({ defaultDuration: value })}
            options={withCurrent(options.durations, draft.defaultDuration)}
            value={draft.defaultDuration}
          />
          <TextField
            disabled={busy}
            errorMessage={errors.appLabel}
            labelKey="ENDO_MEDICATIONS_APP_LABEL_LABEL"
            placeholderKey="ENDO_MEDICATIONS_APP_LABEL_PLACEHOLDER"
            maxLength={30}
            name="appLabel"
            onChange={(e) => setDraft({ appLabel: e.target.value })}
            value={draft.appLabel}
          />
          <p className="-mt-3 text-xs text-muted-foreground">
            {t("ENDO_MEDICATIONS_APP_LABEL_HELPER")}
          </p>
          <SelectRow
            // Old records may have no value; they can still be saved once one is chosen.
            disabled={busy}
            error={errors.whenToTake}
            id="med-when"
            labelKey="ENDO_MEDICATIONS_WHEN_LABEL"
            onChange={(value) => setDraft({ whenToTake: value })}
            options={WHEN_TO_TAKE.map((value) => ({
              value,
              text: t(WHEN_LABEL[value]),
            }))}
            required
            value={draft.whenToTake}
          />
          <StatusRow
            active={draft.active}
            disabled={busy}
            onChange={(active) => setDraft({ active })}
          />
        </>
      )}
      getName={(r) => r.name}
      labels={{
        title: "ENDO_MEDICATIONS_TITLE",
        subtitle: "ENDO_MEDICATIONS_SUBTITLE",
        usedIn: "ENDO_MEDICATIONS_USED_IN",
        addButton: "ENDO_MEDICATIONS_ADD_BUTTON",
        addTitle: "ENDO_MEDICATIONS_ADD_TITLE",
        editTitle: "ENDO_MEDICATIONS_EDIT_TITLE",
        empty: "ENDO_MEDICATIONS_EMPTY",
      }}
      select={select as never}
      toBody={(d, row) => ({
        id: row?.id ?? null,
        modified: row?.modified ?? null,
        name: d.name.trim(),
        genericName: d.genericName.trim() || null,
        dosageForm: d.dosageForm,
        strengths: d.strengths,
        defaultDosage: d.defaultDosage || null,
        defaultDuration: d.defaultDuration || null,
        appLabel: d.appLabel.trim() || null,
        whenToTake: d.whenToTake,
        active: d.active,
      })}
      toDraft={(r) => ({
        name: r.name,
        genericName: r.genericName === r.name ? "" : r.genericName,
        dosageForm: r.dosageForm,
        strengths: r.strengths.join(", "),
        defaultDosage: r.defaultDosage ?? "",
        defaultDuration: r.defaultDuration ?? "",
        appLabel: r.appLabel ?? "",
        whenToTake: r.whenToTake ?? "",
        active: r.active,
      })}
      validate={(d) => {
        const found: Record<string, string> = {};
        if (!d.name.trim()) found.name = t("ENDO_MEDICATIONS_NAME_REQUIRED");
        else if (d.name.trim().length > 100)
          found.name = t("ENDO_MEDICATIONS_NAME_TOO_LONG");
        if (!d.dosageForm)
          found.dosageForm = t("ENDO_MEDICATIONS_FORM_REQUIRED");
        if (!d.strengths.split(",").some((s) => s.trim()))
          found.strengths = t("ENDO_MEDICATIONS_STRENGTHS_REQUIRED");
        if (d.appLabel.trim().length > 30)
          found.appLabel = t("ENDO_MEDICATIONS_APP_LABEL_TOO_LONG");
        if (!d.whenToTake)
          found.whenToTake = t("ENDO_MEDICATIONS_WHEN_REQUIRED");
        return Object.keys(found).length ? found : null;
      }}
    />
  );
}

/** The list plus the record's current value, so an archived or renamed choice still shows. */
function withCurrent(values: string[], current: string) {
  const all =
    current && !values.includes(current) ? [current, ...values] : values;
  return all.map((value) => ({ value, text: value }));
}
