"use client";

import { useEffect } from "react";
import { sendClientReport } from "@/lib/logging/client-report";
import { getStaticUiLabel } from "@/lib/ui-label-static";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => sendClientReport(error), [error]);
  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <h1 className="text-3xl font-semibold">
            {getStaticUiLabel("ERR_GLOBAL_TITLE")}
          </h1>
          <p className="mt-3 max-w-md text-muted-foreground">
            {getStaticUiLabel("ERR_GLOBAL_DESCRIPTION")}
          </p>
          <button
            className="mt-6 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
            onClick={reset}
            type="button"
          >
            {getStaticUiLabel("COMMON_BUTTON_TRY_AGAIN")}
          </button>
        </main>
      </body>
    </html>
  );
}
