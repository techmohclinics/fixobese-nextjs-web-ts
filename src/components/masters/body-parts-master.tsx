"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type { BodyPartRow } from "@/lib/masters/activity";
import Badge from "@/components/ui/badge";
import TextField from "@/components/ui/text-field";
import MasterPage from "@/components/masters/master-page";
import { StatusRow } from "@/components/masters/master-fields";

type Draft = { name: string; active: boolean };
const EMPTY: Draft = { name: "", active: true };
const select = (data: { rows: BodyPartRow[] }) => ({
  rows: data.rows,
  options: {},
});

/** Body parts master (ADM-094): labels for exercises; never deleted, only made inactive. */
export default function BodyPartsMaster() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <MasterPage<BodyPartRow, Draft, Record<string, never>>
      base="/api/masters/body-parts"
      canDelete={false}
      columns={() => [
        {
          id: "name",
          header: "ADMIN_BODYPARTS_NAME_LABEL",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        {
          id: "used",
          header: "ADMIN_BODYPARTS_USED_COLUMN",
          cell: (r) =>
            r.usedByActiveCount !== undefined
              ? r.usedByActiveCount === 0
                ? t("ADMIN_BODYPARTS_USED_NO")
                : r.usedByActiveCount === 1
                  ? t("ADMIN_BODYPARTS_USED_COUNT_ONE")
                  : t("ADMIN_BODYPARTS_USED_COUNT", {
                      count: r.usedByActiveCount,
                    })
              : t(
                  r.usedByActive
                    ? "ADMIN_BODYPARTS_USED_YES"
                    : "ADMIN_BODYPARTS_USED_NO",
                ),
        },
        {
          id: "status",
          header: "ADMIN_BODYPARTS_STATUS_LABEL",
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
      fields={({ busy, draft, editing, errors, setDraft }) => (
        <>
          <TextField
            aria-required="true"
            disabled={busy}
            errorMessage={errors.name}
            labelKey="ADMIN_BODYPARTS_NAME_LABEL"
            maxLength={30}
            name="name"
            onChange={(e) => setDraft({ name: e.target.value })}
            placeholderKey="ADMIN_BODYPARTS_NAME_PLACEHOLDER"
            required
            value={draft.name}
          />
          <StatusRow
            active={draft.active}
            disabled={busy || (editing?.usedByActive ?? false)}
            onChange={(active) => setDraft({ active })}
          />
          {editing?.usedByActive ? (
            <p className="text-xs text-muted-foreground">
              {t("ADMIN_BODYPARTS_IN_USE_HINT")}
            </p>
          ) : null}
          {errors.active ? (
            <p className="text-xs text-destructive" role="alert">
              {errors.active}
            </p>
          ) : null}
        </>
      )}
      getName={(r) => r.name}
      hideIdColumn
      labels={{
        title: "ADMIN_BODYPARTS_TITLE",
        subtitle: "ADMIN_BODYPARTS_SUBTITLE",
        usedIn: "ADMIN_BODYPARTS_USED_IN",
        addButton: "ADMIN_BODYPARTS_NEW_BUTTON",
        addTitle: "ADMIN_BODYPARTS_FORM_TITLE_NEW",
        editTitle: "ADMIN_BODYPARTS_FORM_TITLE_EDIT",
        empty: "ADMIN_BODYPARTS_EMPTY",
      }}
      select={select as never}
      toBody={(d, row) => ({
        ...(row ? { id: row.id, modified: row.modified } : {}),
        name: d.name.trim(),
        active: d.active,
      })}
      toDraft={(r) => ({ name: r.name, active: r.active })}
      validate={(d) =>
        !d.name.trim() || d.name.trim().length > 30
          ? { name: t("ADMIN_BODYPARTS_NAME_ERROR") }
          : null
      }
    />
  );
}
