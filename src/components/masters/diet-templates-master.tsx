"use client";

import useUiLabels from "@/hooks/use-ui-label";
import {
  TEMPLATE_MACROS,
  TEMPLATE_RANGES,
  type DietTemplateRow,
  type TemplateMacro,
} from "@/lib/masters/diet-templates";
import type { PlainUiLabelKey } from "@/types";
import MasterPage from "@/components/masters/master-page";
import TextField from "@/components/ui/text-field";

type Draft = { name: string } & Record<TemplateMacro, string>;

const EMPTY = (): Draft => ({
  name: "",
  calories: "",
  protein: "",
  carbohydrate: "",
  fat: "",
  fibre: "",
});
const COLUMN: Record<TemplateMacro, PlainUiLabelKey> = {
  calories: "ADMIN_DIETTEMPLATES_COLUMN_CALORIES",
  protein: "ADMIN_DIETTEMPLATES_COLUMN_PROTEIN",
  carbohydrate: "ADMIN_DIETTEMPLATES_COLUMN_CARBOHYDRATE",
  fat: "ADMIN_DIETTEMPLATES_COLUMN_FAT",
  fibre: "ADMIN_DIETTEMPLATES_COLUMN_FIBRE",
};
const FIELD: Record<TemplateMacro, PlainUiLabelKey> = {
  calories: "ADMIN_DIETTEMPLATES_CALORIES_LABEL",
  protein: "ADMIN_DIETTEMPLATES_PROTEIN_LABEL",
  carbohydrate: "ADMIN_DIETTEMPLATES_CARBOHYDRATE_LABEL",
  fat: "ADMIN_DIETTEMPLATES_FAT_LABEL",
  fibre: "ADMIN_DIETTEMPLATES_FIBRE_LABEL",
};
const PLACEHOLDER: Record<TemplateMacro, PlainUiLabelKey> = {
  calories: "ADMIN_DIETTEMPLATES_CALORIES_PLACEHOLDER",
  protein: "ADMIN_DIETTEMPLATES_PROTEIN_PLACEHOLDER",
  carbohydrate: "ADMIN_DIETTEMPLATES_CARBOHYDRATE_PLACEHOLDER",
  fat: "ADMIN_DIETTEMPLATES_FAT_PLACEHOLDER",
  fibre: "ADMIN_DIETTEMPLATES_FIBRE_PLACEHOLDER",
};
const RANGE_ERROR: Record<TemplateMacro, PlainUiLabelKey> = {
  calories: "ADMIN_DIETTEMPLATES_CALORIES_ERROR",
  protein: "ADMIN_DIETTEMPLATES_PROTEIN_ERROR",
  carbohydrate: "ADMIN_DIETTEMPLATES_CARBOHYDRATE_ERROR",
  fat: "ADMIN_DIETTEMPLATES_FAT_ERROR",
  fibre: "ADMIN_DIETTEMPLATES_FIBRE_ERROR",
};
const wholeIn = (macro: TemplateMacro, text: string) => {
  const n = Number(text);
  const [min, max] = TEMPLATE_RANGES[macro];
  return text.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
};

/**
 * Diet templates master (ADM-135): a name and the five starting macro targets as whole
 * numbers in the ERP's ranges. Shared with the Dietitian portal; a template is never "in
 * use" (saved targets keep copies), so delete is always offered.
 */
export default function DietTemplatesMaster() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <MasterPage<DietTemplateRow, Draft, null>
      base="/api/masters/diet-templates"
      confirmDiscard
      hideIdColumn
      deleteMessageKey="DIET_TEMPLATE_DELETE_CONFIRM_BODY"
      columns={() => [
        {
          id: "name",
          header: "ADMIN_DIETTEMPLATES_COLUMN_NAME",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        ...TEMPLATE_MACROS.map((macro) => ({
          id: macro,
          header: COLUMN[macro],
          cell: (r: DietTemplateRow) => r[macro],
          sortValue: (r: DietTemplateRow) => r[macro],
        })),
      ]}
      emptyDraft={EMPTY()}
      emptyOptions={null}
      fields={({ busy, draft, errors, setDraft }) => (
        <>
          <TextField
            aria-required="true"
            disabled={busy}
            errorMessage={errors.name}
            labelKey="ADMIN_DIETTEMPLATES_NAME_LABEL"
            maxLength={60}
            name="name"
            onChange={(e) => setDraft({ name: e.target.value })}
            placeholderKey="ADMIN_DIETTEMPLATES_NAME_PLACEHOLDER"
            required
            value={draft.name}
          />
          {TEMPLATE_MACROS.map((macro) => (
            <TextField
              aria-required="true"
              disabled={busy}
              errorMessage={errors[macro]}
              inputMode="numeric"
              key={macro}
              labelKey={FIELD[macro]}
              name={macro}
              onChange={(e) => setDraft({ [macro]: e.target.value })}
              placeholderKey={PLACEHOLDER[macro]}
              required
              value={draft[macro]}
            />
          ))}
        </>
      )}
      getName={(r) => r.name}
      labels={{
        title: "ADMIN_DIETTEMPLATES_TITLE",
        subtitle: "ADMIN_DIETTEMPLATES_SUBTITLE",
        usedIn: "ADMIN_DIETTEMPLATES_USED_IN",
        addButton: "ADMIN_DIETTEMPLATES_ADD_BUTTON",
        addTitle: "ADMIN_DIETTEMPLATES_ADD_TITLE",
        editTitle: "ADMIN_DIETTEMPLATES_EDIT_TITLE",
        empty: "ADMIN_DIETTEMPLATES_EMPTY",
      }}
      select={
        ((data: DietTemplateRow[]) => ({ rows: data, options: null })) as never
      }
      toBody={(d, row) => ({
        id: row?.id ?? null,
        modified: row?.modified ?? null,
        name: d.name.trim(),
        calories: Number(d.calories),
        protein: Number(d.protein),
        carbohydrate: Number(d.carbohydrate),
        fat: Number(d.fat),
        fibre: Number(d.fibre),
      })}
      toDraft={(r) => ({
        name: r.name,
        calories: String(r.calories),
        protein: String(r.protein),
        carbohydrate: String(r.carbohydrate),
        fat: String(r.fat),
        fibre: String(r.fibre),
      })}
      validate={(d) => {
        const found: Record<string, string> = {};
        const name = d.name.trim();
        if (!name) found.name = t("ADMIN_DIETTEMPLATES_NAME_REQUIRED");
        else if (name.length > 60)
          found.name = t("ADMIN_DIETTEMPLATES_NAME_TOO_LONG");
        for (const macro of TEMPLATE_MACROS)
          if (!wholeIn(macro, d[macro])) found[macro] = t(RANGE_ERROR[macro]);
        return Object.keys(found).length ? found : null;
      }}
    />
  );
}
