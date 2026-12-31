"use client";

import { Suspense, useEffect, useMemo, type ReactNode } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import useListState from "@/hooks/use-list-state";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  filterAndSort,
  paginateRows,
  type ListParams,
  type SortDir,
  type SortValue,
} from "@/lib/list-state";
import EmptyState from "@/components/ui/empty-state";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Pager from "@/components/ui/pager";
import { SkeletonTable } from "@/components/ui/skeleton-variants";
import {
  SortableTableHead,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type ListColumn<T> = {
  id: string;
  /** Header label key. */
  header: PlainUiLabelKey;
  cell: (row: T) => ReactNode;
  /** Sortable columns give the value to compare. */
  sortValue?: (row: T) => SortValue;
};

export type ListScreenProps<T> = {
  columns: ListColumn<T>[];
  /** Client mode: every row. Server mode (`total` given): the current page only. */
  rows: T[];
  getRowId: (row: T) => string;
  /** Searchable text (client mode). */
  getId: (row: T) => string;
  getName: (row: T) => string;
  /** Server mode: total matching rows; filtering/sorting/paging are the server's job. */
  total?: number;
  /** Default sort is "Last updated on" descending (column id `updated`). */
  defaultSort?: { id: string; dir: SortDir };
  /** Called whenever URL state changes (use it to fetch in server mode). */
  onParamsChange?: (params: ListParams) => void;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  /** Thrown value from the loader; shown with a retry. */
  error?: unknown;
  onRetry?: () => void;
  /** Screen-specific empty message; defaults to COMMON_EMPTY_NO_RESULTS. */
  emptyKey?: PlainUiLabelKey;
  /** Suffix for the footer, for example the clinic. */
  footerContext?: string;
  /** Hides the search box when the data has nothing to search (for example appointments). */
  hideSearch?: boolean;
  /** Extra filters rendered next to the search box. */
  toolbar?: ReactNode;
};

const DEFAULT_SORT = { id: "updated", dir: "desc" } as const;

function ListScreenInner<T>(props: ListScreenProps<T>) {
  const { getUiLabel } = useUiLabels();
  const defaults = useMemo(
    () => ({
      sort: props.defaultSort?.id ?? DEFAULT_SORT.id,
      dir: props.defaultSort?.dir ?? DEFAULT_SORT.dir,
    }),
    [props.defaultSort?.id, props.defaultSort?.dir],
  );
  const state = useListState(defaults);
  const { params } = state;
  const serverMode = props.total !== undefined;
  const { onParamsChange } = props;

  useEffect(() => {
    onParamsChange?.(params);
  }, [params, onParamsChange]);

  const view = useMemo(() => {
    if (serverMode) {
      const total = props.total ?? 0;
      return {
        items: props.rows,
        total,
        pages: Math.max(1, Math.ceil(total / params.size)),
        page: params.page,
      };
    }
    const column = props.columns.find((c) => c.id === params.sort);
    const matched = filterAndSort(
      props.rows,
      params.q,
      props.getId,
      props.getName,
      column?.sortValue,
      params.dir,
    );
    const paged = paginateRows(matched, params.page, params.size);
    return {
      items: paged.items,
      total: matched.length,
      pages: paged.pages,
      page: paged.page,
    };
  }, [serverMode, props, params]);

  // A reload (next page, a search) keeps the rows on screen, dimmed, instead of swapping them for
  // a short skeleton and back: only the first load has nothing to show.
  const refreshing = Boolean(
    props.loading && !props.error && view.items.length,
  );
  let body: ReactNode;
  if (props.loading && !refreshing) {
    body = (
      <SkeletonTable
        className="p-4"
        columns={props.columns.length}
        rows={Math.min(params.size, 10)}
      />
    );
  } else if (props.error) {
    body = (
      <div
        className="grid justify-items-center gap-3 p-8 text-center"
        role="alert"
      >
        <p className="text-sm text-destructive">
          {getUiLabel(errorToLabelKey(props.error))}
        </p>
        {props.onRetry ? (
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={props.onRetry}
            variant="outline"
          />
        ) : null}
      </div>
    );
  } else if (view.items.length === 0) {
    body = (
      <EmptyState
        className="m-4"
        title={getUiLabel(props.emptyKey ?? "COMMON_EMPTY_NO_RESULTS")}
      />
    );
  } else {
    body = (
      <Table>
        <TableHeader>
          <TableRow>
            {props.columns.map((column) =>
              column.sortValue ? (
                <SortableTableHead
                  direction={params.sort === column.id ? params.dir : "none"}
                  key={column.id}
                  onSort={() => state.toggleSort(column.id)}
                >
                  {getUiLabel(column.header)}
                </SortableTableHead>
              ) : (
                <TableHead key={column.id}>
                  {getUiLabel(column.header)}
                </TableHead>
              ),
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {view.items.map((row) => (
            <TableRow
              key={props.getRowId(row)}
              onRowClick={
                props.onRowClick ? () => props.onRowClick?.(row) : undefined
              }
            >
              {props.columns.map((column) => (
                <TableCell key={column.id}>{column.cell(row)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {props.hideSearch ? null : (
          <Input
            aria-label={getUiLabel("COMMON_SEARCH_ARIA")}
            className="max-w-sm"
            onChange={(event) => state.setQuery(event.target.value)}
            placeholder={getUiLabel("COMMON_SEARCH_PLACEHOLDER")}
            type="search"
            value={state.query}
          />
        )}
        {props.toolbar}
      </div>
      <div className="rounded-xl border bg-card">
        <div
          aria-busy={refreshing || undefined}
          className={refreshing ? "opacity-60 transition-opacity" : undefined}
        >
          {body}
        </div>
        <Pager
          context={props.footerContext}
          count={
            props.error || (props.loading && !refreshing)
              ? 0
              : view.items.length
          }
          onChange={state.setSize}
          onPageChange={state.setPage}
          page={view.page}
          pages={view.pages}
          total={props.error || (props.loading && !refreshing) ? 0 : view.total}
          value={params.size}
        />
      </div>
    </section>
  );
}

/**
 * Standard list screen (FND-013): ID/name filter, default sort by "Last updated
 * on" descending, 20/100/500/2500 page sizes, "N of M" footer, empty, loading
 * and error states, keyboard-activatable rows. State lives in the URL.
 */
export default function ListScreen<T>(props: ListScreenProps<T>) {
  return (
    <Suspense fallback={<SkeletonTable columns={props.columns.length} />}>
      <ListScreenInner {...props} />
    </Suspense>
  );
}
