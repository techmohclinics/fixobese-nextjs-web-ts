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

/** Chart placeholder with the same footprint as a chart. */
export function SkeletonChart({ className }: { className?: string }) {
  return (
    <Frame className={className}>
      <Skeleton className="h-48 w-full" />
    </Frame>
  );
}
