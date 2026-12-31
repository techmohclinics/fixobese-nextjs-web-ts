"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type { FocusRow } from "@/lib/masters/activity";
import Badge from "@/components/ui/badge";
import TextField from "@/components/ui/text-field";
import MasterPage from "@/components/masters/master-page";
import { StatusRow } from "@/components/masters/master-fields";

type Draft = { name: string; order: string; active: boolean };
const EMPTY: Draft = { name: "", order: "", active: true };
const select = (data: { rows: FocusRow[] }) => ({
  rows: data.rows,
  options: {},
});

/** Workout focus master (ADM-095): the label of a plan day, in the order the plan builder offers it. */
export default function FocusMaster() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <MasterPage<FocusRow, Draft, Record<string, never>>
      base="/api/masters/workout-focuses"
      canDelete={false}
      columns={() => [
        {
          id: "order",
          header: "ADMIN_FOCUS_ORDER_LABEL",
          cell: (r) => r.order,
          sortValue: (r) => r.order,
        },
        {
          id: "name",
          header: "ADMIN_FOCUS_NAME_LABEL",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        {
          id: "status",
          header: "ADMIN_FOCUS_STATUS_LABEL",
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
      emptyOptions={{}}
      fields={({ busy, draft, errors, setDraft }) => (
        <>
          <TextField
            aria-required="true"
            disabled={busy}
            errorMessage={errors.name}
            labelKey="ADMIN_FOCUS_NAME_LABEL"
            maxLength={30}
            name="name"
            onChange={(e) => setDraft({ name: e.target.value })}
            placeholderKey="ADMIN_FOCUS_NAME_PLACEHOLDER"
            required
            value={draft.name}
          />
          <TextField
            disabled={busy}
            errorMessage={errors.order}
            inputMode="numeric"
            labelKey="ADMIN_FOCUS_ORDER_LABEL"
            name="order"
            onChange={(e) => setDraft({ order: e.target.value })}
            placeholderKey="ADMIN_FOCUS_ORDER_PLACEHOLDER"
            value={draft.order}
          />
          <StatusRow
            active={draft.active}
            disabled={busy}
            onChange={(active) => setDraft({ active })}
          />
        </>
      )}
      getName={(r) => r.name}
      hideIdColumn
      labels={{
        title: "ADMIN_FOCUS_TITLE",
        subtitle: "ADMIN_FOCUS_SUBTITLE",
        usedIn: "ADMIN_FOCUS_USED_IN",
        addButton: "ADMIN_FOCUS_NEW_BUTTON",
        addTitle: "ADMIN_FOCUS_FORM_TITLE_NEW",
        editTitle: "ADMIN_FOCUS_FORM_TITLE_EDIT",
        empty: "ADMIN_FOCUS_EMPTY",
      }}
      select={select as never}
      toBody={(d, row) => ({
        ...(row ? { id: row.id, modified: row.modified } : {}),
        name: d.name.trim(),
        order: d.order.trim() === "" ? 0 : Number(d.order),
        active: d.active,
      })}
      toDraft={(r) => ({
        name: r.name,
        order: String(r.order),
        active: r.active,
      })}
      validate={(d) => {
        const e: Record<string, string> = {};
        if (!d.name.trim() || d.name.trim().length > 30)
          e.name = t("ADMIN_FOCUS_NAME_ERROR");
        if (
          d.order.trim() !== "" &&
          !(/^\d+$/.test(d.order.trim()) && Number(d.order) <= 9999)
        )
          e.order = t("ADMIN_FOCUS_ORDER_ERROR");
        return Object.keys(e).length ? e : null;
      }}
    />
  );
}
