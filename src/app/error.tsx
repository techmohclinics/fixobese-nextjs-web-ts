"use client";

import { useEffect } from "react";
import { sendClientReport } from "@/lib/logging/client-report";
import useUiLabels from "@/hooks/use-ui-label";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { getUiLabel } = useUiLabels();
  useEffect(() => sendClientReport(error), [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-3xl font-semibold">{getUiLabel("ERR_PAGE_TITLE")}</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        {getUiLabel("ERR_PAGE_DESCRIPTION")}
      </p>
      <button
        className="mt-6 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
        onClick={reset}
        type="button"
      >
        {getUiLabel("COMMON_BUTTON_TRY_AGAIN")}
      </button>
    </main>
  );
}
