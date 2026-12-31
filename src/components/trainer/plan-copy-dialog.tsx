"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { dateOfDay, shortDay } from "@/lib/trainer/plan-builder";
import Checkbox from "@/components/ui/checkbox";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";

export type CopyRequest = {
  kind: "day" | "week";
  toDays: { week: number; day: number }[];
  allWeeks: boolean;
  toWeeks: number[];
  increaseReps: number;
  increaseWeight: number;
};

/**
 * "Copy day to" and "Copy week to" (TRN-018) with the optional "Increase by". The copy itself is
 * made by the ERP (`copy_workout_days`, which also adds the reps and kg to the right exercises);
 * what is replaced is listed first. Days already past on a published plan are disabled.
 */
export default function PlanCopyDialog({
  busy,
  error,
  fromDay,
  fromWeek,
  kind,
  lockedBefore,
  onClose,
  onConfirm,
  startDate,
  weeks,
}: {
  busy: boolean;
  error: string | null;
  kind: "day" | "week";
  fromWeek: number;
  fromDay: number;
  lockedBefore: string | null;
  startDate: string;
  weeks: number;
  onClose: () => void;
  onConfirm: (request: CopyRequest) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [days, setDays] = useState<string[]>([]);
  const [wks, setWks] = useState<number[]>([]);
  const [all, setAll] = useState(false);
  const [reps, setReps] = useState("0");
  const [kg, setKg] = useState("0");
  const [message, setMessage] = useState<string | null>(null);

  const weekdays = Array.from({ length: 7 }, (_, i) => i + 1);
  const locked = (w: number, d: number) =>
    lockedBefore !== null && dateOfDay(startDate, w, d) < lockedBefore;
  const weekdayName = (w: number, d: number) =>
    new Date(`${dateOfDay(startDate, w, d)}T00:00:00Z`).toLocaleDateString(
      "en-GB",
      { weekday: "short", timeZone: "UTC" },
    );
  const label = (w: number, d: number) =>
    t("TRAINER_PLAN_BUILDER_COPY_DAY_OPTION", {
      weekday: weekdayName(w, d),
      date: shortDay(dateOfDay(startDate, w, d)),
    });
  const toggle = <T,>(list: T[], v: T) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const targets =
    kind === "day"
      ? [
          ...days.map((k) =>
            label(Number(k.split("-")[0]), Number(k.split("-")[1])),
          ),
          ...(all ? [t("TRAINER_PLAN_BUILDER_COPY_ALL_WEEKS")] : []),
        ]
      : wks.map((w) => t("TRAINER_PLAN_BUILDER_COPY_WEEK_OPTION", { week: w }));

  const confirm = () => {
    if (!targets.length) {
      setMessage(t("TRAINER_PLAN_BUILDER_COPY_NO_TARGET"));
      return;
    }
    onConfirm({
      kind,
      allWeeks: kind === "day" && all,
      toDays: days.map((k) => ({
        week: Number(k.split("-")[0]),
        day: Number(k.split("-")[1]),
      })),
      toWeeks: kind === "week" ? wks : [],
      increaseReps: Math.min(Math.max(Math.trunc(Number(reps) || 0), 0), 20),
      increaseWeight: Math.min(
        Math.max(Number(kg.replace(",", ".")) || 0, 0),
        20,
      ),
    });
  };

  return (
    <Dialog
      footer={
        <div className="flex w-full justify-end gap-2">
          <LabelButton
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            variant="outline"
          />
          <LabelButton
            disabled={busy}
            labelKey="TRAINER_PLAN_BUILDER_COPY_CONFIRM"
            onClick={confirm}
          />
        </div>
      }
      onOpenChange={(o) => !o && onClose()}
      open
      title={
        kind === "day"
          ? t("TRAINER_PLAN_BUILDER_COPY_TITLE_DAY", {
              day: label(fromWeek, fromDay),
            })
          : t("TRAINER_PLAN_BUILDER_COPY_TITLE_WEEK", { week: fromWeek })
      }
    >
      <div className="grid gap-4">
        {kind === "day" ? (
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">
              {t("TRAINER_PLAN_BUILDER_COPY_DAYS")}
            </legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {weekdays
                .filter((d) => d !== fromDay)
                .map((d) => (
                  <Checkbox
                    checked={days.includes(`${fromWeek}-${d}`)}
                    disabled={locked(fromWeek, d)}
                    key={d}
                    label={
                      label(fromWeek, d) +
                      (locked(fromWeek, d)
                        ? ` · ${t("TRAINER_PLAN_BUILDER_COPY_LOCKED")}`
                        : "")
                    }
                    onChange={() =>
                      setDays((c) => toggle(c, `${fromWeek}-${d}`))
                    }
                  />
                ))}
            </div>
            {weeks > 1 ? (
              <Checkbox
                checked={all}
                label={t("TRAINER_PLAN_BUILDER_COPY_ALL_WEEKS")}
                onChange={() => setAll((v) => !v)}
              />
            ) : null}
          </fieldset>
        ) : (
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">
              {t("TRAINER_PLAN_BUILDER_COPY_WEEKS")}
            </legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {Array.from({ length: weeks }, (_, i) => i + 1)
                .filter((w) => w !== fromWeek)
                .map((w) => {
                  const lockedWeek = weekdays.every((d) => locked(w, d));
                  return (
                    <Checkbox
                      checked={wks.includes(w)}
                      disabled={lockedWeek}
                      key={w}
                      label={t("TRAINER_PLAN_BUILDER_COPY_WEEK_OPTION", {
                        week: w,
                      })}
                      onChange={() => setWks((c) => toggle(c, w))}
                    />
                  );
                })}
            </div>
          </fieldset>
        )}
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">
            {t("TRAINER_PLAN_BUILDER_COPY_INCREASE")}
          </legend>
          <div className="flex flex-wrap gap-3">
            <label className="grid gap-1 text-sm">
              {t("TRAINER_PLAN_BUILDER_COPY_INCREASE_REPS")}
              <Input
                className="h-11 w-24 md:h-10"
                inputMode="numeric"
                onChange={(e) => setReps(e.target.value)}
                placeholder="0"
                value={reps}
              />
            </label>
            <label className="grid gap-1 text-sm">
              {t("TRAINER_PLAN_BUILDER_COPY_INCREASE_WEIGHT")}
              <Input
                className="h-11 w-24 md:h-10"
                inputMode="decimal"
                onChange={(e) => setKg(e.target.value)}
                placeholder="0"
                value={kg}
              />
            </label>
          </div>
        </fieldset>
        {targets.length ? (
          <p className="text-sm text-muted-foreground">
            {t("TRAINER_PLAN_BUILDER_COPY_REPLACES", {
              targets: targets.join(", "),
            })}
          </p>
        ) : null}
        {message || error ? (
          <p className="text-sm text-destructive" role="alert">
            {message ?? error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
