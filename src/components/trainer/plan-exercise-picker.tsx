"use client";

import { useEffect, useMemo, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import type { ExerciseRow } from "@/lib/masters/activity";
import { TRACKING } from "@/lib/trainer/marking";
import { MAX_DAY_EXERCISES } from "@/lib/trainer/plan-builder";
import Checkbox from "@/components/ui/checkbox";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";

/** An exercise's own tracking, read from the library's label. */
export const libraryTracking = (e: Pick<ExerciseRow, "tracking">) =>
  e.tracking ? (TRACKING[e.tracking] ?? null) : null;

/**
 * "+ Add exercise" (TRN-016): the active exercises of the library, searched by name, body part
 * or type, several at once. Exercises already on the day are marked and cannot be picked twice,
 * and the day's limit of 15 is kept. "+ New exercise" comes with the library (TRN-013).
 */
export default function PlanExercisePicker({
  alreadyIn,
  library,
  loadFailed,
  onAdd,
  onClose,
  onNew,
}: {
  /** Library ids already on this day. */
  alreadyIn: string[];
  library: ExerciseRow[];
  loadFailed: boolean;
  onAdd: (picked: ExerciseRow[]) => void;
  onClose: () => void;
  /** "+ New exercise" (TRN-013); absent without `exercise.add`. */
  onNew?: () => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  // 300 ms after the last key.
  useEffect(() => {
    const wait = setTimeout(() => setQuery(typed.trim().toLowerCase()), 300);
    return () => clearTimeout(wait);
  }, [typed]);

  const remaining = Math.max(
    MAX_DAY_EXERCISES - alreadyIn.length - picked.length,
    0,
  );
  const shown = useMemo(
    () =>
      library
        .filter((e) => e.active)
        .filter(
          (e) =>
            !query ||
            [e.name, e.bodyPart ?? "", e.type ?? ""].some((v) =>
              v.toLowerCase().includes(query),
            ),
        ),
    [library, query],
  );
  const toggle = (id: string) =>
    setPicked((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );

  return (
    <Dialog
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-xs text-muted-foreground">
            {remaining === 0
              ? t("TRAINER_PLAN_BUILDER_MAX_EXERCISES")
              : t("TRAINER_PLAN_BUILDER_PICKER_REMAINING", { remaining })}
          </span>
          <LabelButton
            labelKey="TRAINER_PLAN_BUILDER_PICKER_CLOSE"
            onClick={onClose}
            variant="outline"
          />
          <button
            className="inline-flex min-h-12 cursor-pointer items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 md:min-h-10"
            disabled={picked.length === 0}
            onClick={() =>
              onAdd(picked.flatMap((id) => library.filter((e) => e.id === id)))
            }
            type="button"
          >
            {picked.length === 1
              ? t("TRAINER_PLAN_BUILDER_PICKER_ADD_ONE")
              : t("TRAINER_PLAN_BUILDER_PICKER_ADD_MANY", {
                  count: picked.length,
                })}
          </button>
        </div>
      }
      onOpenChange={(o) => !o && onClose()}
      open
      title={t("TRAINER_PLAN_BUILDER_PICKER_TITLE")}
    >
      <div className="grid gap-3">
        {onNew ? (
          <div>
            <LabelButton
              labelKey="TRAINER_LIBRARY_NEW_BUTTON"
              onClick={onNew}
              variant="outline"
            />
          </div>
        ) : null}
        <Input
          aria-label={t("TRAINER_PLAN_BUILDER_PICKER_SEARCH_ARIA")}
          className="h-11 md:h-10"
          onChange={(e) => setTyped(e.target.value)}
          placeholder={t("TRAINER_PLAN_BUILDER_PICKER_SEARCH")}
          value={typed}
        />
        {loadFailed ? (
          <p className="text-sm" role="alert">
            {t("TRAINER_PLAN_BUILDER_PICKER_LOAD_ERROR")}
          </p>
        ) : shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t(
              library.length
                ? "TRAINER_PLAN_BUILDER_PICKER_NO_MATCH"
                : "TRAINER_PLAN_BUILDER_PICKER_EMPTY_LIBRARY",
            )}
          </p>
        ) : (
          <ul className="grid max-h-[50vh] gap-1 overflow-y-auto">
            {shown.map((e) => {
              const already = alreadyIn.includes(e.id);
              const selected = picked.includes(e.id);
              const noTracking = libraryTracking(e) === null;
              const full = remaining === 0 && !selected;
              return (
                <li key={e.id}>
                  <label
                    className={`flex min-h-12 items-center gap-3 rounded-md border border-border px-3 py-2 ${already || full || noTracking ? "opacity-60" : "cursor-pointer hover:border-primary"}`}
                  >
                    <Checkbox
                      aria-label={t("TRAINER_PLAN_BUILDER_PICKER_ROW_ARIA", {
                        exercise: e.name,
                        bodyPart: e.bodyPart ?? "",
                      })}
                      checked={selected || already}
                      disabled={already || full || noTracking}
                      onChange={() => toggle(e.id)}
                    />
                    <span className="grid">
                      <span className="text-sm font-medium">{e.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {[e.bodyPart, e.type].filter(Boolean).join(" · ")}
                        {already
                          ? ` · ${t("TRAINER_PLAN_BUILDER_PICKER_ALREADY")}`
                          : ""}
                        {noTracking
                          ? ` · ${t("TRAINER_PLAN_BUILDER_PICKER_NO_TRACKING")}`
                          : ""}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
