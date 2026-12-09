"use client";

import type {
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  TableHTMLAttributes,
} from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";

export function Table({
  className,
  ...props
}: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="relative w-full overflow-auto">
      <table
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}
export function TableHeader({
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn("[&_tr]:border-b", className)} {...props} />;
}
export function TableBody({
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={cn("[&_tr:last-child]:border-0", className)} {...props} />
  );
}
export function TableFooter({
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tfoot
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}
const INTERACTIVE =
  "a,button,input,select,textarea,label,summary,[data-row-ignore]";

type TableRowProps = HTMLAttributes<HTMLTableRowElement> & {
  /**
   * Makes the row focusable and activatable with click, Enter or Space. Clicks on
   * inner controls (links, buttons, inputs, `data-row-ignore`) do not trigger it.
   */
  onRowClick?: () => void;
};

export function TableRow({
  className,
  onClick,
  onKeyDown,
  onRowClick,
  ...props
}: TableRowProps) {
  function handleClick(event: MouseEvent<HTMLTableRowElement>) {
    onClick?.(event);
    if (!onRowClick || event.defaultPrevented) return;
    if ((event.target as HTMLElement).closest(INTERACTIVE)) return;
    onRowClick();
  }
  function handleKeyDown(event: KeyboardEvent<HTMLTableRowElement>) {
    onKeyDown?.(event);
    if (!onRowClick || event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onRowClick();
    }
  }
  return (
    <tr
      className={cn(
        "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
        onRowClick &&
          "cursor-pointer focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
        className,
      )}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={onRowClick ? 0 : undefined}
      {...props}
    />
  );
}
export type SortDirection = "asc" | "desc" | "none";
type SortableTableHeadProps = Omit<
  HTMLAttributes<HTMLTableCellElement>,
  "onClick"
> & {
  children: ReactNode;
  direction: SortDirection;
  onSort: () => void;
};

/** Column header button exposing `aria-sort`; the status is also spoken via hidden text. */
export function SortableTableHead({
  children,
  className,
  direction,
  onSort,
  ...props
}: SortableTableHeadProps) {
  const { getUiLabel } = useUiLabels();
  const Icon =
    direction === "asc"
      ? ArrowUp
      : direction === "desc"
        ? ArrowDown
        : ChevronsUpDown;
  const status = getUiLabel(
    direction === "asc"
      ? "COMMON_SORT_ASC_ARIA"
      : direction === "desc"
        ? "COMMON_SORT_DESC_ARIA"
        : "COMMON_SORT_NONE_ARIA",
  );
  return (
    <TableHead
      aria-sort={
        direction === "asc"
          ? "ascending"
          : direction === "desc"
            ? "descending"
            : "none"
      }
      className={className}
      {...props}
    >
      <button
        className="-ml-2 inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 font-medium hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={onSort}
        type="button"
      >
        {children}
        <Icon aria-hidden="true" className="size-3.5" />
        <span className="sr-only">{status}</span>
      </button>
    </TableHead>
  );
}
export function TableHead({
  className,
  ...props
}: HTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "h-11 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}
export function TableCell({
  className,
  ...props
}: HTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "p-4 align-middle [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}
export function TableCaption({
  className,
  ...props
}: HTMLAttributes<HTMLTableCaptionElement>) {
  return (
    <caption
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
