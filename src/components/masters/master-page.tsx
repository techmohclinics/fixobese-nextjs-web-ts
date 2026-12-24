"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError } from "@/lib/errors/app-error";
import { formatAgo } from "@/lib/patient";
import FormDialog from "@/components/ui/form-dialog";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";

export type MasterLabels = {
  title: PlainUiLabelKey;
  subtitle: PlainUiLabelKey;
  usedIn: PlainUiLabelKey;
  addButton: PlainUiLabelKey;
  addTitle: PlainUiLabelKey;
  editTitle: PlainUiLabelKey;
  empty: PlainUiLabelKey;
};

type Base = { id: string; modified: string; updated: string };

export type FieldsArgs<Row, Draft, Options> = {
  draft: Draft;
  setDraft: (patch: Partial<Draft>) => void;
  errors: Record<string, string>;
  busy: boolean;
  options: Options;
  editing: Row | null;
};

type Props<Row extends Base, Draft, Options> = {
  /** Same-origin path, for example `/api/masters/medications`. */
  base: string;
  labels: MasterLabels;
  /** Turns the GET answer into rows and the lists the dialog picks from. */
  select: (data: never) => { rows: Row[]; options: Options };
  emptyOptions: Options;
  columns: (options: Options) => ListColumn<Row>[];
  getName: (row: Row) => string;
  emptyDraft: Draft;
  toDraft: (row: Row) => Draft;
  validate: (draft: Draft, options: Options) => Record<string, string> | null;
  toBody: (draft: Draft, row: Row | null) => unknown;
  fields: (args: FieldsArgs<Row, Draft, Options>) => ReactNode;
  now?: () => Date;
  /** False for records that are never deleted, only made Inactive (packages). Default true. */
  canDelete?: boolean;
  /** Ask before discarding edits when the dialog is closed (opt-in). */
  confirmDiscard?: boolean;
  /** Replaces the generic delete confirmation text (opt-in). */
  deleteMessageKey?: PlainUiLabelKey;
  /** Drops the ID column when the name already is the ID (exercises, body parts, focus). */
  hideIdColumn?: boolean;
  /** Filters above the list; `filter` narrows the rows they describe (the ERP sends everything). */
  toolbar?: ReactNode;
  filter?: (row: Row) => boolean;
};

/**
 * The master page for records with more than a name (END-005 to END-007): header,
 * shared list, add/edit dialog. The ERP lists everything, so search, sort and paging
 * are done here. An edit sends the record's `modified`; the ERP's own messages for
 * rules it checks come back on the field or, with no field, at the top (`form`).
 */
export default function MasterPage<Row extends Base, Draft, Options>({
  base,
  columns,
  emptyDraft,
  emptyOptions,
  fields,
  getName,
  labels,
  now = () => new Date(),
  canDelete = true,
  confirmDiscard = false,
  deleteMessageKey,
  filter,
  hideIdColumn = false,
  select,
  toolbar,
  toBody,
  toDraft,
  validate,
}: Props<Row, Draft, Options>) {
  const { getUiLabel } = useUiLabels();
  const [rows, setRows] = useState<Row[]>([]);
  const [options, setOptions] = useState<Options>(emptyOptions);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraftState] = useState<Draft>(emptyDraft);
  const [opened, setOpened] = useState(() => JSON.stringify(emptyDraft));

  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<never>(base);
      const next = select(data);
      setRows(next.rows);
      setOptions(next.options);
      setError(null);
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [base, select]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const listColumns = useMemo<ListColumn<Row>[]>(
    () => [
      ...(hideIdColumn
        ? []
        : [
            {
              id: "id",
              header: "ENDO_MASTER_COLUMN_ID" as PlainUiLabelKey,
              cell: (row: Row) => row.id,
              sortValue: (row: Row) => row.id.toLowerCase(),
            },
          ]),
      ...columns(options),
      {
        id: "updated",
        header: "ENDO_MASTER_COLUMN_UPDATED",
        cell: (row) => formatAgo(row.updated, now(), getUiLabel),
        sortValue: (row) => row.updated,
      },
    ],
    [columns, options, getUiLabel, now, hideIdColumn],
  );

  const openDialog = (row: Row | null) => {
    setEditing(row);
    const start = row ? toDraft(row) : emptyDraft;
    setDraftState(start);
    setOpened(JSON.stringify(start));
    setOpen(true);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{getUiLabel(labels.title)}</h1>
          <p className="text-sm text-muted-foreground">
            {getUiLabel(labels.subtitle)}
          </p>
        </div>
        <LabelButton
          disabled={loading || Boolean(error)}
          labelKey={labels.addButton}
          onClick={() => openDialog(null)}
        />
      </header>
      {toolbar}
      <ListScreen
        columns={listColumns}
        emptyKey={labels.empty}
        error={error}
        footerContext={getUiLabel(labels.usedIn)}
        getId={getName}
        getName={getName}
        getRowId={(row) => row.id}
        loading={loading}
        onRetry={() => {
          setLoading(true);
          void load();
        }}
        onRowClick={(row) => openDialog(row)}
        rows={filter ? rows.filter(filter) : rows}
      />
      <FormDialog
        deleteMessageKey={deleteMessageKey}
        dirty={confirmDiscard && JSON.stringify(draft) !== opened}
        mode={editing ? "edit" : "add"}
        onDelete={
          editing && canDelete
            ? async () => {
                try {
                  await apiRequest(`${base}/delete`, {
                    method: "POST",
                    body: { id: editing.id, modified: editing.modified },
                  });
                } catch (failure) {
                  if ((failure as { code?: string }).code === "master_in_use") {
                    const message = (
                      failure as { details?: { message?: string | null } }
                    ).details?.message;
                    throw new AppError({
                      kind: "validation",
                      fieldErrors: {
                        form: [
                          message ?? getUiLabel("ENDO_MASTER_IN_USE_FALLBACK"),
                        ],
                      },
                    });
                  }
                  throw failure;
                }
              }
            : undefined
        }
        onDone={() => void load()}
        onOpenChange={setOpen}
        onSave={async () => {
          await apiRequest(base, {
            method: "POST",
            body: toBody(draft, editing),
          });
        }}
        open={open}
        titleKey={editing ? labels.editTitle : labels.addTitle}
        validate={() => validate(draft, options)}
      >
        {({ busy, errors }) => (
          <>
            {errors.form ? (
              <p className="text-sm text-destructive" role="alert">
                {errors.form}
              </p>
            ) : null}
            {fields({
              busy,
              draft,
              editing,
              errors,
              options,
              setDraft: (patch) => setDraftState((d) => ({ ...d, ...patch })),
            })}
          </>
        )}
      </FormDialog>
    </div>
  );
}
