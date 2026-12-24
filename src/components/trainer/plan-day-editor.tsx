"use client";

import useUiLabels from "@/hooks/use-ui-label";
import {
  MAX_DAY_EXERCISES,
  MAX_NOTE,
  checkRow,
  shortDay,
  type DayState,
  type RowState,
} from "@/lib/trainer/plan-builder";
import {
  usesDuration,
  usesReps,
  usesWeight,
} from "@/lib/trainer/marking-rules";
import Badge from "@/components/ui/badge";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const field = "h-11 w-20 md:h-9";

/**
 * One day of the plan (TRN-015, TRN-017): a collapsed summary, the day type, the focus and the
 * exercise rows with the fields their tracking uses, a note, reorder buttons and remove. A day
 * before the first editable date of a published plan is shown locked.
 */
export default function PlanDayEditor({
  activeFocuses,
  date,
  day,
  expanded,
  locked,
  onAdd,
  onChange,
  onCopy,
  onMove,
  onRemove,
  onToggle,
  showErrors,
  weekday,
}: {
  weekday: string;
  date: string;
  day: DayState;
  activeFocuses: string[];
  expanded: boolean;
  locked: boolean;
  showErrors: boolean;
  onToggle: () => void;
  onChange: (next: DayState) => void;
  onAdd: () => void;
  onCopy: () => void;
  onMove: (index: number, delta: -1 | 1) => void;
  onRemove: (index: number) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const focusName = day.focus || t("TRAINER_PLAN_BUILDER_SUMMARY_NO_FOCUS");
  const count = day.rows.length;
  const summary = day.rest
    ? t("TRAINER_PLAN_BUILDER_SUMMARY_REST")
    : t(
        count === 1
          ? "TRAINER_PLAN_BUILDER_SUMMARY_ONE"
          : "TRAINER_PLAN_BUILDER_SUMMARY",
        { focus: focusName, count },
      );
  const panel = `day-${date}`;
  const setRow = (i: number, patch: Partial<RowState>) =>
    onChange({
      ...day,
      rows: day.rows.map((r, k) => (k === i ? { ...r, ...patch } : r)),
    });
  const focusMissing = showErrors && !day.rest && !day.focus;
  const none = showErrors && !day.rest && count === 0;

  return (
    <li
      className="rounded-lg border border-border bg-card"
      id={`plan-day-${date}`}
    >
      <button
        aria-controls={panel}
        aria-expanded={expanded}
        className="flex min-h-12 w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={onToggle}
        type="button"
      >
        <span className="font-medium">
          {t("TRAINER_PLAN_BUILDER_DAY_HEADING", {
            weekday,
            date: shortDay(date),
          })}
        </span>
        <span className="text-sm text-muted-foreground">{summary}</span>
        {locked ? (
          <Badge variant="neutral">{t("TRAINER_PLAN_BUILDER_LOCKED")}</Badge>
        ) : null}
      </button>
      {expanded ? (
        <div className="grid gap-3 border-t border-border p-3" id={panel}>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">
              {t("TRAINER_PLAN_BUILDER_DAY_TYPE")}
              <Select
                className="h-11 w-40 md:h-10"
                disabled={locked}
                onChange={(e) =>
                  onChange({ ...day, rest: e.target.value === "rest" })
                }
                value={day.rest ? "rest" : "workout"}
              >
                <option value="workout">
                  {t("TRAINER_PLAN_BUILDER_DAY_WORKOUT")}
                </option>
                <option value="rest">
                  {t("TRAINER_PLAN_BUILDER_DAY_REST")}
                </option>
              </Select>
            </label>
            {!day.rest ? (
              <label className="grid gap-1 text-sm">
                {t("TRAINER_PLAN_BUILDER_FOCUS")}
                <Select
                  aria-invalid={focusMissing ? true : undefined}
                  className="h-11 w-56 md:h-10"
                  disabled={locked}
                  onChange={(e) => onChange({ ...day, focus: e.target.value })}
                  value={day.focus}
                >
                  <option value="">
                    {t(
                      activeFocuses.length
                        ? "TRAINER_PLAN_BUILDER_FOCUS_PLACEHOLDER"
                        : "TRAINER_PLAN_BUILDER_FOCUS_NONE",
                    )}
                  </option>
                  {activeFocuses.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                  {day.focus && !activeFocuses.includes(day.focus) ? (
                    <option value={day.focus}>{day.focus}</option>
                  ) : null}
                </Select>
                {focusMissing ? (
                  <span className="text-xs text-destructive" role="alert">
                    {t("TRAINER_PLAN_BUILDER_ERROR_FOCUS")}
                  </span>
                ) : null}
              </label>
            ) : null}
          </div>
          {!day.rest ? (
            <>
              <ol className="grid gap-2">
                {day.rows.map((r, i) => {
                  const errors = showErrors
                    ? checkRow(r, true)
                    : checkRow(r, false);
                  return (
                    <li
                      aria-label={t("TRAINER_PLAN_BUILDER_ROW_ARIA", {
                        exercise: r.name,
                        position: i + 1,
                        total: count,
                      })}
                      className="grid gap-2 rounded-md border border-border p-2"
                      key={r.key}
                      onKeyDown={(e) => {
                        if (locked || !e.altKey) return;
                        if (e.key === "ArrowUp" && i > 0) {
                          e.preventDefault();
                          onMove(i, -1);
                        }
                        if (e.key === "ArrowDown" && i < count - 1) {
                          e.preventDefault();
                          onMove(i, 1);
                        }
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{r.name}</span>
                        {r.bodyPart ? (
                          <span className="text-xs text-muted-foreground">
                            {r.bodyPart}
                          </span>
                        ) : null}
                        <span className="ml-auto flex gap-1">
                          <button
                            aria-label={t("TRAINER_PLAN_BUILDER_MOVE_UP_ARIA", {
                              exercise: r.name,
                            })}
                            className="min-h-11 min-w-11 cursor-pointer rounded-md border border-border text-sm hover:border-primary disabled:cursor-not-allowed disabled:opacity-40 md:min-h-8 md:min-w-8"
                            disabled={locked || i === 0}
                            onClick={() => onMove(i, -1)}
                            type="button"
                          >
                            ↑
                          </button>
                          <button
                            aria-label={t(
                              "TRAINER_PLAN_BUILDER_MOVE_DOWN_ARIA",
                              { exercise: r.name },
                            )}
                            className="min-h-11 min-w-11 cursor-pointer rounded-md border border-border text-sm hover:border-primary disabled:cursor-not-allowed disabled:opacity-40 md:min-h-8 md:min-w-8"
                            disabled={locked || i === count - 1}
                            onClick={() => onMove(i, 1)}
                            type="button"
                          >
                            ↓
                          </button>
                          <button
                            aria-label={t("TRAINER_PLAN_BUILDER_REMOVE_ARIA", {
                              exercise: r.name,
                            })}
                            className="min-h-11 min-w-11 cursor-pointer rounded-md border border-border text-sm hover:border-destructive disabled:cursor-not-allowed disabled:opacity-40 md:min-h-8 md:min-w-8"
                            disabled={locked}
                            onClick={() => onRemove(i)}
                            type="button"
                          >
                            ×
                          </button>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-start gap-3">
                        {r.tracking === "SETS_REPS" ||
                        r.tracking === "SETS_REPS_WEIGHT" ? (
                          <label className="grid gap-1 text-xs">
                            {t("TRAINER_PLAN_BUILDER_FIELD_SETS")}
                            <Input
                              aria-invalid={errors.sets ? true : undefined}
                              className={field}
                              disabled={locked}
                              inputMode="numeric"
                              onChange={(e) =>
                                setRow(i, { sets: e.target.value })
                              }
                              placeholder={t(
                                "TRAINER_PLAN_BUILDER_SETS_PLACEHOLDER",
                              )}
                              value={r.sets}
                            />
                            {errors.sets ? (
                              <span className="text-destructive" role="alert">
                                {t("TRAINER_PLAN_BUILDER_ERROR_SETS")}
                              </span>
                            ) : null}
                          </label>
                        ) : null}
                        {usesReps(r.tracking) ? (
                          <label className="grid gap-1 text-xs">
                            {t("TRAINER_PLAN_BUILDER_FIELD_REPS")}
                            <Input
                              aria-invalid={errors.reps ? true : undefined}
                              className={field}
                              disabled={locked}
                              inputMode="numeric"
                              onChange={(e) =>
                                setRow(i, { reps: e.target.value })
                              }
                              placeholder={t(
                                "TRAINER_PLAN_BUILDER_REPS_PLACEHOLDER",
                              )}
                              value={r.reps}
                            />
                            {errors.reps ? (
                              <span className="text-destructive" role="alert">
                                {t("TRAINER_PLAN_BUILDER_ERROR_REPS")}
                              </span>
                            ) : null}
                          </label>
                        ) : null}
                        {usesWeight(r.tracking) ? (
                          <label className="grid gap-1 text-xs">
                            {t("TRAINER_PLAN_BUILDER_FIELD_WEIGHT")}
                            <Input
                              aria-invalid={errors.weight ? true : undefined}
                              className={field}
                              disabled={locked}
                              inputMode="decimal"
                              onChange={(e) =>
                                setRow(i, { weight: e.target.value })
                              }
                              placeholder={t(
                                "TRAINER_PLAN_BUILDER_WEIGHT_PLACEHOLDER",
                              )}
                              value={r.weight}
                            />
                            {errors.weight ? (
                              <span
                                className="max-w-48 text-destructive"
                                role="alert"
                              >
                                {t("TRAINER_PLAN_BUILDER_ERROR_WEIGHT")}
                              </span>
                            ) : null}
                          </label>
                        ) : null}
                        {usesDuration(r.tracking) ? (
                          <fieldset className="grid gap-1 text-xs">
                            <legend>
                              {t("TRAINER_PLAN_BUILDER_FIELD_DURATION")}
                            </legend>
                            <span className="flex items-center gap-1">
                              <Input
                                aria-invalid={
                                  errors.duration ? true : undefined
                                }
                                aria-label={`${t("TRAINER_PLAN_BUILDER_FIELD_DURATION")} ${t("TRAINER_PLAN_BUILDER_UNIT_HOURS")}`}
                                className="h-11 w-16 md:h-9"
                                disabled={locked}
                                inputMode="numeric"
                                onChange={(e) =>
                                  setRow(i, { hours: e.target.value })
                                }
                                placeholder={t(
                                  "TRAINER_PLAN_BUILDER_HOURS_PLACEHOLDER",
                                )}
                                value={r.hours}
                              />
                              {t("TRAINER_PLAN_BUILDER_UNIT_HOURS")}
                              <Input
                                aria-invalid={
                                  errors.duration ? true : undefined
                                }
                                aria-label={`${t("TRAINER_PLAN_BUILDER_FIELD_DURATION")} ${t("TRAINER_PLAN_BUILDER_UNIT_MINUTES")}`}
                                className="h-11 w-16 md:h-9"
                                disabled={locked}
                                inputMode="numeric"
                                onChange={(e) =>
                                  setRow(i, { minutes: e.target.value })
                                }
                                placeholder={t(
                                  "TRAINER_PLAN_BUILDER_MINUTES_PLACEHOLDER",
                                )}
                                value={r.minutes}
                              />
                              {t("TRAINER_PLAN_BUILDER_UNIT_MINUTES")}
                            </span>
                            {errors.duration ? (
                              <span
                                className="max-w-56 text-destructive"
                                role="alert"
                              >
                                {t("TRAINER_PLAN_BUILDER_ERROR_DURATION")}
                              </span>
                            ) : null}
                          </fieldset>
                        ) : null}
                        <label className="grid min-w-48 flex-1 gap-1 text-xs">
                          {t("TRAINER_PLAN_BUILDER_FIELD_NOTE")}
                          <Textarea
                            aria-invalid={errors.note ? true : undefined}
                            className="min-h-11"
                            disabled={locked}
                            maxLength={MAX_NOTE}
                            onChange={(e) =>
                              setRow(i, { note: e.target.value })
                            }
                            placeholder={t(
                              "TRAINER_PLAN_BUILDER_NOTE_PLACEHOLDER",
                            )}
                            rows={1}
                            value={r.note}
                          />
                          <span
                            className={cn(
                              "text-right",
                              errors.note && "text-destructive",
                            )}
                          >
                            {t("TRAINER_PLAN_BUILDER_NOTE_COUNT", {
                              count: r.note.length,
                            })}
                          </span>
                        </label>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {none ? (
                <p className="text-sm text-destructive" role="alert">
                  {t("TRAINER_PLAN_BUILDER_ERROR_NO_EXERCISES")}
                </p>
              ) : null}
              {!locked ? (
                <div className="flex flex-wrap items-center gap-2">
                  <LabelButton
                    disabled={count >= MAX_DAY_EXERCISES}
                    labelKey="TRAINER_PLAN_BUILDER_ADD_EXERCISE"
                    onClick={onAdd}
                    variant="outline"
                  />
                  {count >= MAX_DAY_EXERCISES ? (
                    <span className="text-xs text-muted-foreground">
                      {t("TRAINER_PLAN_BUILDER_MAX_EXERCISES")}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}
          {!locked ? (
            <div>
              <button
                className="min-h-11 cursor-pointer text-sm text-primary underline md:min-h-8"
                onClick={onCopy}
                type="button"
              >
                {t("TRAINER_PLAN_BUILDER_COPY_DAY")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
