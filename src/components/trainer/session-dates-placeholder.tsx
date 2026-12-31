"use client";

import useUiLabels from "@/hooks/use-ui-label";

/** Session dates (TRN-028 AC-4): no fake data until the screen is specified and built. */
export default function SessionDatesPlaceholder() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold">
        {t("TRAINER_SESSION_DATES_TITLE")}
      </h1>
      <p className="text-sm text-muted-foreground" role="status">
        {t("TRAINER_SESSION_DATES_UNAVAILABLE")}
      </p>
    </div>
  );
}
