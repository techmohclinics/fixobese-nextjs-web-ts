"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type { LabTestRow } from "@/lib/masters/erp-records";
import Badge from "@/components/ui/badge";
import TextField from "@/components/ui/text-field";
import MasterPage from "@/components/masters/master-page";
import { SelectRow, StatusRow } from "@/components/masters/master-fields";

type Options = { oasisFields: string[]; units: string[] };
type Draft = {
  name: string;
  unit: string;
  normalRange: string;
  oasisField: string;
  active: boolean;
};
const EMPTY: Draft = {
  name: "",
  unit: "",
  normalRange: "",
  oasisField: "",
  active: true,
};
const EMPTY_OPTIONS: Options = { oasisFields: [], units: [] };

/**
 * Lab tests master (END-007). An OASIS field can belong to one lab test only, so a
 * field another test already uses is shown as taken; the ERP checks it again on save.
 * The unit is typed (a datalist suggests the units in use); the ERP adds a new one.
 */
export default function LabTestsMaster() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <MasterPage<LabTestRow, Draft, Options & { rows: LabTestRow[] }>
      base="/api/masters/lab-tests"
      columns={() => [
        {
          id: "name",
          header: "ENDO_LABTESTS_COLUMN_NAME",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        {
          id: "unit",
          header: "ENDO_LABTESTS_COLUMN_UNIT",
          cell: (r) => r.unit,
          sortValue: (r) => r.unit.toLowerCase(),
        },
        {
          id: "range",
          header: "ENDO_LABTESTS_COLUMN_NORMAL_RANGE",
          cell: (r) => r.normalRange ?? "",
        },
        {
          id: "oasis",
          header: "ENDO_LABTESTS_COLUMN_OASIS_FIELD",
          cell: (r) => r.oasisField ?? "",
          sortValue: (r) => r.oasisField ?? "",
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
      emptyOptions={{ ...EMPTY_OPTIONS, rows: [] }}
      fields={({ busy, draft, editing, errors, options, setDraft }) => {
        const takenBy = new Map(
          options.rows
            .filter((r) => r.oasisField && r.id !== editing?.id)
            .map((r) => [r.oasisField as string, r.name]),
        );
        return (
          <>
            <TextField
              aria-required="true"
              disabled={busy}
              errorMessage={errors.name}
              labelKey="ENDO_LABTESTS_NAME_LABEL"
              placeholderKey="ENDO_LABTESTS_NAME_PLACEHOLDER"
              maxLength={140}
              name="name"
              onChange={(e) => setDraft({ name: e.target.value })}
              required
              value={draft.name}
            />
            <TextField
              aria-required="true"
              disabled={busy}
              errorMessage={errors.unit}
              labelKey="ENDO_LABTESTS_UNIT_LABEL"
              placeholderKey="ENDO_LABTESTS_UNIT_PLACEHOLDER"
              list="lab-test-units"
              maxLength={140}
              name="unit"
              onChange={(e) => setDraft({ unit: e.target.value })}
              required
              value={draft.unit}
            />
            <datalist id="lab-test-units">
              {options.units.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
            <TextField
              disabled={busy}
              errorMessage={errors.normalRange}
              labelKey="ENDO_LABTESTS_RANGE_LABEL"
              placeholderKey="ENDO_LABTESTS_RANGE_PLACEHOLDER"
              maxLength={140}
              name="normalRange"
              onChange={(e) => setDraft({ normalRange: e.target.value })}
              value={draft.normalRange}
            />
            <SelectRow
              disabled={busy}
              error={errors.oasisField}
              id="lab-oasis"
              labelKey="ENDO_LABTESTS_OASIS_LABEL"
              noneLabelKey="ENDO_MASTER_NONE_OPTION"
              onChange={(value) => setDraft({ oasisField: value })}
              options={options.oasisFields.map((field) => ({
                value: field,
                disabled: takenBy.has(field),
                text: takenBy.has(field)
                  ? t("ENDO_LABTESTS_OASIS_MAPPED", {
                      field,
                      test: takenBy.get(field) as string,
                    })
                  : field,
              }))}
              value={draft.oasisField}
            />
            <StatusRow
              active={draft.active}
              disabled={busy}
              onChange={(active) => setDraft({ active })}
            />
          </>
        );
      }}
      getName={(r) => r.name}
      labels={{
        title: "ENDO_LABTESTS_TITLE",
        subtitle: "ENDO_LABTESTS_SUBTITLE",
        usedIn: "ENDO_LABTESTS_USED_IN",
        addButton: "ENDO_LABTESTS_ADD_BUTTON",
        addTitle: "ENDO_LABTESTS_ADD_TITLE",
        editTitle: "ENDO_LABTESTS_EDIT_TITLE",
        empty: "ENDO_LABTESTS_EMPTY",
      }}
      select={
        ((data: { rows: LabTestRow[]; options: Options }) => {
          return {
            rows: data.rows,
            options: { ...data.options, rows: data.rows },
          };
        }) as never
      }
      toBody={(d, row) => ({
        id: row?.id ?? null,
        modified: row?.modified ?? null,
        name: d.name.trim(),
        unit: d.unit.trim(),
        normalRange: d.normalRange.trim() || null,
        oasisField: d.oasisField || null,
        active: d.active,
      })}
      toDraft={(r) => ({
        name: r.name,
        unit: r.unit,
        normalRange: r.normalRange ?? "",
        oasisField: r.oasisField ?? "",
        active: r.active,
      })}
      validate={(d) => {
        const found: Record<string, string> = {};
        if (!d.name.trim()) found.name = t("ENDO_LABTESTS_NAME_REQUIRED");
        if (!d.unit.trim()) found.unit = t("ENDO_LABTESTS_UNIT_REQUIRED");
        return Object.keys(found).length ? found : null;
      }}
    />
  );
}
