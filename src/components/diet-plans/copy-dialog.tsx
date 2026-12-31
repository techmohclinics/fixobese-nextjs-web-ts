"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { Builder, Plan } from "@/lib/diet-plans/types";
import { useToast } from "@/providers/toast-provider";
import Checkbox from "@/components/ui/checkbox";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import SelectField from "@/components/ui/select-field";

const DAY_LABEL = {
  all: "ADMIN_DIETPLAN_DAY_ALL",
  mon: "ADMIN_DIETPLAN_DAY_MON",
  tue: "ADMIN_DIETPLAN_DAY_TUE",
  wed: "ADMIN_DIETPLAN_DAY_WED",
  thu: "ADMIN_DIETPLAN_DAY_THU",
  fri: "ADMIN_DIETPLAN_DAY_FRI",
  sat: "ADMIN_DIETPLAN_DAY_SAT",
  sun: "ADMIN_DIETPLAN_DAY_SUN",
} as const;
type DayKey = keyof typeof DAY_LABEL;

type Props = {
  patientId: string;
  /** The saved draft: copying works on it, not on unsaved edits. */
  draft: Plan;
  mode: "day" | "meal";
  onClose: () => void;
  onDone: (builder: Builder) => void;
};

/**
 * Copy day to… and Copy meal to… (DIE-023). Both act on the saved draft. A day copy replaces
 * the ticked days; a meal copy adds its foods after the foods already in the ticked meals.
 * A copy is one ERP call with its own Idempotency-Key, so a retry never copies twice.
 */
export default function CopyDialog({
  patientId,
  draft,
  mode,
  onClose,
  onDone,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const days = draft.days.map((d) => d.day as DayKey);
  const meals = draft.days[0]?.meals ?? [];
  const [fromDay, setFromDay] = useState<string>(days[0] ?? "mon");
  const [meal, setMeal] = useState<string>(meals[0]?.key ?? "");
  const [ticked, setTicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [key] = useState(() => crypto.randomUUID());

  const toggle = (id: string) =>
    setTicked((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );
  const places =
    mode === "day"
      ? days
          .filter((d) => d !== fromDay)
          .map((d) => ({ id: d, day: d, meal: "" }))
      : days.flatMap((d) =>
          meals
            .filter((m) => !(d === fromDay && m.key === meal))
            .map((m) => ({ id: `${d}|${m.key}`, day: d, meal: m.key })),
        );
  const valid = ticked.filter((t) => places.some((p) => p.id === t));

  const submit = async () => {
    if (!valid.length || busy) return;
    setBusy(true);
    setError(null);
    const body =
      mode === "day"
        ? { from_day: fromDay, to_days: valid }
        : {
            day: fromDay,
            meal,
            to: places
              .filter((p) => valid.includes(p.id))
              .map((p) => ({ day: p.day, meal: p.meal })),
          };
    try {
      const { data } = await apiRequest<Builder>(
        `/api/diet-plans/${encodeURIComponent(patientId)}/${mode === "day" ? "copy-day" : "copy-meal"}`,
        { method: "POST", headers: { "Idempotency-Key": key }, body },
      );
      toast({ message: getUiLabel("DIET_PLAN_COPIED_TOAST"), tone: "success" });
      onDone(data);
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      setError(
        getUiLabel(
          code === "validation_error" || code === "VALIDATION_ERROR"
            ? "DIET_PLAN_COPY_ERROR"
            : errorToLabelKey(failure),
        ),
      );
      setBusy(false);
    }
  };

  const dayName = (d: string) =>
    getUiLabel(DAY_LABEL[d as DayKey] ?? DAY_LABEL.all);
  const mealName = (k: string) => meals.find((m) => m.key === k)?.name ?? k;

  return (
    <Dialog
      footer={
        <div className="flex gap-2">
          <LabelButton
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            variant="outline"
          />
          <LabelButton
            disabled={!valid.length || busy}
            isLoading={busy}
            labelKey="DIET_PLAN_COPY_CONFIRM"
            onClick={() => void submit()}
          />
        </div>
      }
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      open
      title={getUiLabel(
        mode === "day"
          ? "DIET_PLAN_COPY_DAY_TITLE"
          : "DIET_PLAN_COPY_MEAL_TITLE",
      )}
    >
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground">
          {getUiLabel(
            mode === "day"
              ? "DIET_PLAN_COPY_DAY_HINT"
              : "DIET_PLAN_COPY_MEAL_HINT",
          )}
        </p>
        {days.length > 1 || mode === "meal" ? (
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              labelKey={
                mode === "day"
                  ? "DIET_PLAN_COPY_FROM_DAY"
                  : "DIET_PLAN_COPY_FROM_DAY"
              }
              onChange={(e) => {
                setFromDay(e.target.value);
                setTicked([]);
              }}
              value={fromDay}
            >
              {days.map((d) => (
                <option key={d} value={d}>
                  {dayName(d)}
                </option>
              ))}
            </SelectField>
            {mode === "meal" ? (
              <SelectField
                labelKey="DIET_PLAN_COPY_FROM_MEAL"
                onChange={(e) => {
                  setMeal(e.target.value);
                  setTicked([]);
                }}
                value={meal}
              >
                {meals.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.name}
                  </option>
                ))}
              </SelectField>
            ) : null}
          </div>
        ) : null}
        <fieldset className="grid max-h-64 gap-2 overflow-y-auto">
          <legend className="mb-1 text-sm font-medium">
            {getUiLabel("DIET_PLAN_COPY_TO_DAYS")}
          </legend>
          {places.map((p) => (
            <Checkbox
              checked={ticked.includes(p.id)}
              key={p.id}
              label={
                mode === "day"
                  ? dayName(p.day)
                  : getUiLabel("DIET_PLAN_COPY_PLACE", {
                      day: dayName(p.day),
                      meal: mealName(p.meal),
                    })
              }
              onChange={() => toggle(p.id)}
            />
          ))}
        </fieldset>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
