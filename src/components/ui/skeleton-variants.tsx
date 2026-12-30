"use client";

import useUiLabels from "@/hooks/use-ui-label";
import Skeleton from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function Frame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <div
      aria-busy="true"
      aria-label={getUiLabel("COMMON_LOADING_ARIA")}
      className={className}
      role="status"
    >
      {children}
    </div>
  );
}

/** Table placeholder: header plus `rows` rows of `columns` cells. */
export function SkeletonTable({
  columns = 4,
  rows = 5,
  className,
}: {
  columns?: number;
  rows?: number;
  className?: string;
}) {
  return (
    <Frame className={cn("grid gap-3", className)}>
      {Array.from({ length: rows + 1 }, (_, row) => (
        <div
          className="grid gap-4"
          key={row}
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton
              className={row === 0 ? "h-4 w-2/3" : "h-5"}
              key={column}
            />
          ))}
        </div>
      ))}
    </Frame>
  );
}

/** Card placeholder: title line and body lines. */
export function SkeletonCard({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <Frame
      className={cn("grid gap-3 rounded-xl border bg-card p-5", className)}
    >
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          className={index === lines - 1 ? "h-4 w-2/3" : "h-4"}
          key={index}
        />
      ))}
    </Frame>
  );
}

/** Lines placeholder for a section that sits inside something else (no border): `lines` rows of text. */
export function SkeletonBlock({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <Frame className={cn("grid gap-3", className)}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          className={index === lines - 1 ? "h-4 w-2/3" : "h-4"}
          key={index}
        />
      ))}
    </Frame>
  );
}

/**
 * Placeholder with the footprint of the Patient details page (avatar and name, subtitle, tab bar,
 * two columns of cards), so the page does not jump when the patient arrives.
 */
export function SkeletonDetailsPage({ className }: { className?: string }) {
  return (
    <Frame className={cn("grid gap-4", className)}>
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 shrink-0 rounded-full" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-7 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="grid gap-3 rounded-xl border bg-card p-4" key={index}>
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4" />
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** Chart placeholder with the same footprint as a chart. */
export function SkeletonChart({ className }: { className?: string }) {
  return (
    <Frame className={className}>
      <Skeleton className="h-48 w-full" />
    </Frame>
  );
}
