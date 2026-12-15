"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError } from "@/lib/errors/app-error";
import type { MasterRow } from "@/lib/masters/erp-masters";
import { formatAgo } from "@/lib/patient";
import FormDialog from "@/components/ui/form-dialog";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import TextField from "@/components/ui/text-field";

/** What a master supplies to the framework (END-002). Labels only; data comes from the slug. */
export type MasterDescriptor = {
  slug: string;
  titleKey: PlainUiLabelKey;
  subtitleKey: PlainUiLabelKey;
  usedInKey: PlainUiLabelKey;
  addButtonKey: PlainUiLabelKey;
  addTitleKey: PlainUiLabelKey;
  editTitleKey: PlainUiLabelKey;
  nameColumnKey: PlainUiLabelKey;
  nameLabelKey: PlainUiLabelKey;
  nameRequiredKey: PlainUiLabelKey;
  emptyKey: PlainUiLabelKey;
};

type Dialog = { mode: "add" } | { mode: "edit"; row: MasterRow };

/**
 * One master list with its add/edit dialog. The ERP returns every record, so
 * search, sort and paging run here; edits send the record's `modified` back so a
 * stale edit is refused. A record other records use cannot be deleted: rename it.
 */
export default function MasterListScreen({
  descriptor,
  now = () => new Date(),
}: {
  descriptor: MasterDescriptor;
  now?: () => Date;
}) {
  const { getUiLabel } = useUiLabels();
  const base = `/api/masters/${descriptor.slug}`;
  const [rows, setRows] = useState<MasterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<MasterRow[]>(base);
      setRows(data);
      setError(null);
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const columns = useMemo<ListColumn<MasterRow>[]>(
    () => [
      {
        id: "id",
        header: "ENDO_MASTER_COLUMN_ID",
        cell: (row) => row.id,
        sortValue: (row) => row.id.toLowerCase(),
      },
      {
        id: "name",
        header: descriptor.nameColumnKey,
        cell: (row) => row.name,
        sortValue: (row) => row.name.toLowerCase(),
      },
      {
        id: "updated",
        header: "ENDO_MASTER_COLUMN_UPDATED",
        cell: (row) => formatAgo(row.updated, now(), getUiLabel),
        sortValue: (row) => row.updated,
      },
    ],
    [descriptor.nameColumnKey, getUiLabel, now],
  );

  const open = (next: Dialog) => {
    setName(next.mode === "edit" ? next.row.name : "");
    setDialog(next);
  };
  const editing = dialog?.mode === "edit" ? dialog.row : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">
            {getUiLabel(descriptor.titleKey)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {getUiLabel(descriptor.subtitleKey)}
          </p>
        </div>
        <LabelButton
          labelKey={descriptor.addButtonKey}
          onClick={() => open({ mode: "add" })}
        />
      </header>
      <ListScreen
        columns={columns}
        emptyKey={descriptor.emptyKey}
        error={error}
        footerContext={getUiLabel(descriptor.usedInKey)}
        getId={(row) => row.id}
        getName={(row) => row.name}
        getRowId={(row) => row.id}
        loading={loading}
        onRetry={() => {
          setLoading(true);
          void load();
        }}
        onRowClick={(row) => open({ mode: "edit", row })}
        rows={rows}
      />
      <FormDialog
        mode={editing ? "edit" : "add"}
        onDelete={
          editing
            ? async () => {
                try {
                  await apiRequest(`${base}/delete`, {
                    method: "POST",
                    body: { id: editing.id, modified: editing.modified },
                  });
                } catch (failure) {
                  if ((failure as { code?: string }).code === "master_in_use")
                    throw new AppError({
                      kind: "validation",
                      fieldErrors: {
                        name: [
                          getUiLabel("ENDO_MASTER_IN_USE_ERROR", {
                            name: editing.name,
                          }),
                        ],
                      },
                    });
                  throw failure;
                }
              }
            : undefined
        }
        onDone={() => void load()}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        onSave={async () => {
          await apiRequest(base, {
            method: "POST",
            body: {
              id: editing?.id ?? null,
              modified: editing?.modified ?? null,
              name: name.trim(),
            },
          });
        }}
        open={dialog !== null}
        titleKey={editing ? descriptor.editTitleKey : descriptor.addTitleKey}
        validate={() =>
          name.trim() ? null : { name: getUiLabel(descriptor.nameRequiredKey) }
        }
      >
        {({ busy, errors }) => (
          <TextField
            aria-required="true"
            disabled={busy}
            errorMessage={errors.name}
            labelKey={descriptor.nameLabelKey}
            placeholderKey="ENDO_MASTER_NAME_PLACEHOLDER"
            maxLength={140}
            name="name"
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        )}
      </FormDialog>
    </div>
  );
}
