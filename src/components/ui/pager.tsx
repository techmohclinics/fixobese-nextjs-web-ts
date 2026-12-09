"use client";

import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";

export const PAGE_SIZES = [20, 100, 500, 2500] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 20;

type PagerProps = {
  /** Active page size. */
  value: PageSize;
  onChange: (size: PageSize) => void;
  /** Rows currently shown (N). */
  count: number;
  /** Rows matching in total (M). */
  total: number;
  /** Optional footer suffix, for example the clinic name. */
  context?: string;
  /** 1-based page; with `pages` > 1 Previous / Next are shown. */
  page?: number;
  pages?: number;
  onPageChange?: (page: number) => void;
  className?: string;
};

/**
 * List footer: page-size buttons (aria-pressed), "N of M" and optional paging.
 * URL state and wiring belong to FND-013.
 */
export default function Pager({
  className,
  context,
  count,
  onChange,
  onPageChange,
  page = 1,
  pages = 1,
  total,
  value,
}: PagerProps) {
  const { getUiLabel } = useUiLabels();
  const sizeLabel: PlainUiLabelKey = "COMMON_PAGER_SIZE_LABEL";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t p-3 text-sm",
        className,
      )}
    >
      <div
        aria-label={getUiLabel(sizeLabel)}
        className="flex items-center gap-1"
        role="group"
      >
        {PAGE_SIZES.map((size) => (
          <button
            aria-label={getUiLabel("COMMON_PAGER_SIZE_OPTION_ARIA", {
              count: size,
            })}
            aria-pressed={size === value}
            className={cn(
              "min-h-9 min-w-11 rounded-md border px-3 font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              size === value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground hover:bg-accent",
            )}
            key={size}
            onClick={() => onChange(size)}
            type="button"
          >
            {size}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-muted-foreground">
        {context
          ? getUiLabel("COMMON_PAGER_FOOTER_WITH_CONTEXT", {
              count,
              total,
              context,
            })
          : getUiLabel("COMMON_PAGER_FOOTER", { count, total })}
      </p>
      {pages > 1 && onPageChange ? (
        <nav
          aria-label={getUiLabel("COMMON_PAGER_PAGE_ARIA", { page, pages })}
          className="flex items-center gap-2"
        >
          <button
            className="min-h-9 rounded-md border border-input bg-card px-3 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            type="button"
          >
            {getUiLabel("COMMON_PAGER_PREVIOUS")}
          </button>
          <button
            className="min-h-9 rounded-md border border-input bg-card px-3 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
            disabled={page >= pages}
            onClick={() => onPageChange(page + 1)}
            type="button"
          >
            {getUiLabel("COMMON_PAGER_NEXT")}
          </button>
        </nav>
      ) : null}
    </div>
  );
}
