"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "@/components/ui/app-link";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type {
  PackageTile,
  PackageTiles,
  TileReason,
  TileService,
} from "@/lib/package-tiles";
import LabelButton from "@/components/ui/label-button";
import type { PlainUiLabelKey } from "@/types";

const NAME: Record<TileService, PlainUiLabelKey> = {
  endocrinologist: "ADMIN_BOOK_TILE_ENDOCRINOLOGIST",
  dietitian: "ADMIN_BOOK_TILE_NUTRITIONIST",
  gym_trainer: "ADMIN_BOOK_TILE_TRAINER",
  endocrinologist_nutritionist: "ADMIN_BOOK_TILE_COMBINED",
};
const REASON: Record<TileReason, PlainUiLabelKey> = {
  ended: "ADMIN_BOOK_PACKAGE_ENDED_HELPER",
  completed: "ADMIN_BOOK_PACKAGE_COMPLETED_HELPER",
  not_included: "ADMIN_BOOK_TILE_NOT_INCLUDED",
  no_visits: "ADMIN_BOOK_TILE_NO_VISITS",
};

export type ServiceChoice = {
  service: TileService;
  /** The visit is booked with the dietitian right after the doctor (`dietitian_type` in step 3). */
  withDietitian: boolean;
};

/**
 * Step 2 "What would you like to book?" (ADM-058). The four tiles and their counts come
 * from the ERP (`package_tiles`); nothing is worked out here. A tile the ERP disables shows
 * its reason. The personal trainer tile replaces Continue with "Open Personal trainers".
 * It is a forecast: the booking itself can still be refused (see `refusalText`).
 */
export default function BookStepService({
  onChange,
  onLoaded,
  patientId,
  preselect,
  value,
}: {
  patientId: string;
  value: ServiceChoice | null;
  onChange: (choice: ServiceChoice | null) => void;
  /** The package name for the step header, once known. */
  onLoaded: (tiles: PackageTiles) => void;
  /** Coming from the after-counselling card: this tile is chosen first. */
  preselect?: TileService;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [tiles, setTiles] = useState<PackageTiles | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data } = await apiRequest<PackageTiles>(
        `/api/appointments/package-tiles?patient=${encodeURIComponent(patientId)}`,
      );
      setTiles(data);
      onLoaded(data);
      const first = preselect
        ? data.tiles.find((x) => x.service === preselect && x.enabled)
        : undefined;
      if (first && !value)
        onChange({
          service: first.service,
          withDietitian: first.withDietitian,
        });
    } catch (failure) {
      setError(t(errorToLabelKey(failure)));
    }
    // The tiles are loaded once per patient; choices made later must not reload them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  const subtitle = (x: PackageTile) => {
    if (x.service === "endocrinologist_nutritionist")
      return t("ADMIN_BOOK_TILE_COMBINED_HELPER");
    if (x.left === null || x.total === null) return null;
    if (x.trial)
      return x.total === 1
        ? t("ADMIN_BOOK_TILE_TRIAL")
        : t("ADMIN_BOOK_TILE_TRIAL_LEFT", { left: x.left, total: x.total });
    return t(
      x.service === "gym_trainer"
        ? "ADMIN_BOOK_TILE_SESSIONS_LEFT"
        : "ADMIN_BOOK_TILE_VISITS_LEFT",
      { left: x.left, total: x.total },
    );
  };

  if (error)
    return (
      <div className="grid gap-2">
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      </div>
    );
  if (!tiles) return <div aria-busy="true" className="min-h-24" />;

  const chosen = tiles.tiles.find((x) => x.service === value?.service);
  return (
    <div className="grid gap-3">
      <h3 className="text-base font-semibold">{t("ADMIN_BOOK_STEP2_TITLE")}</h3>
      <div
        aria-label={t("ADMIN_BOOK_STEP2_TITLE")}
        className="grid gap-2"
        role="radiogroup"
      >
        {tiles.tiles.map((x) => {
          const on = value?.service === x.service;
          const sub = subtitle(x);
          const why = !x.enabled
            ? t(
                x.reason === "completed"
                  ? REASON.completed
                  : tiles.ended
                    ? REASON.ended
                    : REASON[x.reason ?? "no_visits"],
              )
            : null;
          return (
            <button
              aria-checked={on}
              className={`grid gap-0.5 rounded-md border p-3 text-left disabled:cursor-not-allowed disabled:opacity-60 ${
                on ? "border-primary bg-primary/5" : ""
              }`}
              disabled={!x.enabled}
              key={x.service}
              onClick={() =>
                onChange({
                  service: x.service,
                  withDietitian: x.withDietitian,
                })
              }
              role="radio"
              type="button"
            >
              <span className="font-medium">{t(NAME[x.service])}</span>
              {why ? (
                <span className="text-xs text-muted-foreground">{why}</span>
              ) : sub ? (
                <span className="text-xs text-muted-foreground">{sub}</span>
              ) : null}
            </button>
          );
        })}
      </div>
      {chosen?.opensTrainers ? (
        <p className="text-sm">{t("ADMIN_BOOK_TRAINER_NOTE")}</p>
      ) : null}
    </div>
  );
}

/** "Open Personal trainers" (replaces Continue for the trainer tile). */
export function OpenTrainersLink() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <Link
      className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
      href="/personal-trainers"
    >
      {t("ADMIN_BOOK_OPEN_GYM_COACHES_BUTTON")}
    </Link>
  );
}
