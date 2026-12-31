"use client";

import useUiLabels from "@/hooks/use-ui-label";
import { SkeletonCard, SkeletonTable } from "@/components/ui/skeleton-variants";
import LabelButton from "@/components/ui/label-button";

/** Content-area loading state for `loading.tsx` (the shell stays in place). */
export function RouteLoading() {
  const { getUiLabel } = useUiLabels();
  return (
    <div
      aria-label={getUiLabel("SHELL_ROUTE_LOADING_ARIA")}
      className="grid gap-4"
      role="status"
    >
      <SkeletonCard lines={2} />
      <SkeletonTable />
    </div>
  );
}

/** Content-area error state for `error.tsx`: ERR_SERVER with Try again. */
export function RouteError({ reset }: { reset: () => void }) {
  const { getUiLabel } = useUiLabels();
  return (
    <div
      className="grid justify-items-center gap-3 rounded-xl border bg-card p-10 text-center"
      role="alert"
    >
      <h1 className="text-sm font-normal text-destructive">
        {getUiLabel("ERR_SERVER")}
      </h1>
      <LabelButton
        labelKey="COMMON_BUTTON_TRY_AGAIN"
        onClick={reset}
        variant="outline"
      />
    </div>
  );
}

/** Content-area state for a route the person has no capability for (ERR_FORBIDDEN). */
export function RouteForbidden() {
  const { getUiLabel } = useUiLabels();
  return (
    <div
      className="grid justify-items-center gap-3 rounded-xl border bg-card p-10 text-center"
      role="alert"
    >
      <h1 className="text-sm font-normal text-destructive">
        {getUiLabel("ERR_FORBIDDEN")}
      </h1>
    </div>
  );
}
