"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { clinicToday } from "@/lib/patient/datetime";
import {
  MAX_ITEMS_PER_MEAL,
  MAX_NAME,
  WEEKDAYS,
  dayTotals,
  daysDiffer,
  fromPlan,
  joinDays,
  newId,
  problems,
  splitDays,
  sumCalories,
  toSaveBody,
  type EditItem,
  type EditPlan,
  type Slot,
} from "@/lib/diet-plans/edit";
import {
  dayWarning,
  type Builder,
  type DietValues,
  type Plan,
} from "@/lib/diet-plans/types";
import { useToast } from "@/providers/toast-provider";
import { Card } from "@/components/ui/card";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import SegmentedControl from "@/components/ui/segmented-control";
import Switch from "@/components/ui/switch";
import TextField from "@/components/ui/text-field";
import AddFoodDialog from "./add-food-dialog";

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

type Target = { meal: string } | { meal: string; item: EditItem };

type Props = {
  patientId: string;
  /** The plan to build on: the draft, else the published version, else none. */
  plan: Plan | null;
  slots: Slot[];
  targets: DietValues | null;
  onSaved: (builder: Builder) => void;
  onCancel: () => void;
  /** Tells the page whether there is unsaved work (for its leave prompt). */
  onDirty: (dirty: boolean) => void;
};

/**
 * The plan builder (DIE-019 to DIE-022, DIE-024 draft part): plan name, start date, Same
 * every day, a section per meal slot with its time and foods, and Save draft. Totals and the
 * over/under warning update as foods change. Saving sends the whole plan; the ERP replaces
 * the draft and answers with the new builder. Nothing is shown to the patient until a
 * version is published.
 */
export default function PlanEditor({
  patientId,
  plan,
  slots: given,
  targets,
  onSaved,
  onCancel,
  onDirty,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const today = useMemo(() => clinicToday(), []);
  const initial = useMemo(
    () => fromPlan(plan, given, today),
    [plan, given, today],
  );
  const [edit, setEdit] = useState<EditPlan>(initial.edit);
  const slots = initial.slots;
  const [day, setDay] = useState<string>(
    initial.edit.sameEveryDay ? "all" : "mon",
  );
  const [adding, setAdding] = useState<Target | null>(null);
  const [joining, setJoining] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = useRef<{ key: string; body: string } | null>(null);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial.edit));
  const dirty = JSON.stringify(edit) !== baseline;

  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);

  const found = problems(edit, today);
  const shownDay = edit.days[day] ? day : Object.keys(edit.days)[0];
  const meals = edit.days[shownDay] ?? {};
  const totals = dayTotals(meals);
  const warning = dayWarning(totals.calories, targets?.calories);

  const setItems = (meal: string, update: (items: EditItem[]) => EditItem[]) =>
    setEdit((cur) => ({
      ...cur,
      days: {
        ...cur.days,
        [shownDay]: {
          ...cur.days[shownDay],
          [meal]: update(cur.days[shownDay]?.[meal] ?? []),
        },
      },
    }));

  const toggleSame = (on: boolean) => {
    if (on) {
      if (daysDiffer(edit.days)) setJoining(true);
      else join();
    } else {
      setEdit((cur) => ({
        ...cur,
        sameEveryDay: false,
        days: splitDays(cur.days),
      }));
      setDay("mon");
    }
  };
  const join = () => {
    setEdit((cur) => ({
      ...cur,
      sameEveryDay: true,
      days: joinDays(cur.days),
    }));
    setDay("all");
    setJoining(false);
  };

  const errorText = (key: string) => {
    const p = found[key];
    if (!tried || !p) return undefined;
    return getUiLabel(
      p === "NAME_LONG"
        ? "DIET_PLAN_NAME_LONG_ERROR"
        : p === "START_REQUIRED"
          ? "DIET_PLAN_START_REQUIRED_ERROR"
          : p === "START_PAST"
            ? "DIET_PLAN_START_PAST_ERROR"
            : "DIET_PLAN_TIME_ERROR",
    );
  };

  const save = async () => {
    setTried(true);
    setError(null);
    if (Object.keys(found).length) {
      setError(getUiLabel("DIET_PLAN_SAVE_BLOCKED"));
      return;
    }
    if (busy) return;
    setBusy(true);
    const body = JSON.stringify(toSaveBody(edit, slots));
    // One key per distinct save: a retry of the same save after a timeout gets the first answer.
    if (attempt.current?.body !== body)
      attempt.current = { key: crypto.randomUUID(), body };
    try {
      const { data } = await apiRequest<Builder>(
        `/api/diet-plans/${encodeURIComponent(patientId)}/draft`,
        {
          method: "POST",
          headers: { "Idempotency-Key": attempt.current.key },
          body: JSON.parse(body),
        },
      );
      attempt.current = null;
      setBaseline(JSON.stringify(edit));
      onDirty(false);
      toast({ message: getUiLabel("DIET_PLAN_SAVED_TOAST"), tone: "success" });
      onSaved(data);
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      // The ERP refused it, so nothing was saved: the next try needs a fresh key.
      if (code && code !== "network_error") attempt.current = null;
      setError(getUiLabel(errorToLabelKey(failure) ?? "DIET_PLAN_SAVE_ERROR"));
    } finally {
      setBusy(false);
    }
  };

  const add = (meal: string, item: Omit<EditItem, "id">) =>
    setItems(meal, (items) => [...items, { ...item, id: newId() }]);
  const change = (meal: string, id: string, item: Omit<EditItem, "id">) =>
    setItems(meal, (items) =>
      items.map((i) => (i.id === id ? { ...item, id } : i)),
    );

  return (
    <div className="grid gap-4">
      <Card className="grid gap-3 p-4">
        <TextField
          errorMessage={errorText("name")}
          labelKey="DIET_PLAN_NAME_LABEL"
          maxLength={MAX_NAME + 20}
          onChange={(e) => setEdit({ ...edit, name: e.target.value })}
          placeholderKey="DIET_PLAN_NAME_PLACEHOLDER"
          value={edit.name}
        />
        <TextField
          errorMessage={errorText("startDate")}
          labelKey="DIET_PLAN_START_LABEL"
          min={today}
          onChange={(e) => setEdit({ ...edit, startDate: e.target.value })}
          placeholderKey="DIET_PLAN_START_PLACEHOLDER"
          required
          type="date"
          value={edit.startDate}
        />
        <Switch
          checked={edit.sameEveryDay}
          label={getUiLabel("DIET_PLAN_SAME_EVERY_DAY")}
          onChange={(e) => toggleSame(e.target.checked)}
        />
      </Card>
      {!edit.sameEveryDay ? (
        <SegmentedControl
          ariaLabel={getUiLabel("DIET_PLAN_DAY_ARIA")}
          onChange={setDay}
          options={WEEKDAYS.map((d) => ({
            value: d as string,
            label: getUiLabel(DAY_LABEL[d]),
          }))}
          value={shownDay}
        />
      ) : null}
      {slots.map((slot) => {
        const items = meals[slot.key] ?? [];
        const planned = sumCalories(items);
        return (
          <Card className="grid gap-2 p-4" key={slot.key}>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h3 className="font-semibold">{slot.name}</h3>
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">
                  {slot.target === null
                    ? getUiLabel("DIET_PLAN_MEAL_SUMMARY_NO_TARGET", {
                        planned,
                      })
                    : getUiLabel("DIET_PLAN_MEAL_SUMMARY", {
                        planned,
                        target: slot.target,
                      })}
                </span>
                <Input
                  aria-invalid={tried && !!found[`time:${slot.key}`]}
                  aria-label={getUiLabel("DIET_PLAN_TIME_LABEL", {
                    meal: slot.name,
                  })}
                  className="w-28"
                  onChange={(e) =>
                    setEdit({
                      ...edit,
                      times: { ...edit.times, [slot.key]: e.target.value },
                    })
                  }
                  type="time"
                  value={edit.times[slot.key] ?? ""}
                />
              </div>
            </div>
            {tried && found[`time:${slot.key}`] ? (
              <p className="text-sm text-destructive">
                {getUiLabel("DIET_PLAN_TIME_ERROR")}
              </p>
            ) : null}
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {getUiLabel("DIET_PLAN_MEAL_EMPTY")}
              </p>
            ) : (
              <ul className="grid gap-2 text-sm">
                {items.map((item) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-2"
                    key={item.id}
                  >
                    <div>
                      <div>
                        {getUiLabel("DIET_PLAN_ITEM", {
                          food: item.name,
                          quantity: item.quantity,
                          measure: item.measure,
                        })}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {getUiLabel("DIET_PLAN_ITEM_MACROS", {
                          calories: item.calories,
                          protein: item.protein,
                          carbs: item.carbs,
                          fat: item.fat,
                        })}
                        {item.note ? ` · ${item.note}` : ""}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <LabelButton
                        aria-label={getUiLabel("DIET_PLAN_CHANGE_ARIA", {
                          food: item.name,
                        })}
                        labelKey="DIET_PLAN_CHANGE"
                        onClick={() => setAdding({ meal: slot.key, item })}
                        type="button"
                        variant="outline"
                      />
                      <LabelButton
                        aria-label={getUiLabel("DIET_PLAN_REMOVE_ARIA", {
                          food: item.name,
                        })}
                        labelKey="DIET_PLAN_REMOVE"
                        onClick={() =>
                          setItems(slot.key, (list) =>
                            list.filter((i) => i.id !== item.id),
                          )
                        }
                        type="button"
                        variant="outline"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center gap-3">
              <LabelButton
                aria-label={getUiLabel("DIET_PLAN_ADD_FOOD_ARIA", {
                  meal: slot.name,
                })}
                disabled={items.length >= MAX_ITEMS_PER_MEAL}
                labelKey="DIET_PLAN_ADD_FOOD"
                onClick={() => setAdding({ meal: slot.key })}
                type="button"
                variant="outline"
              />
              {items.length >= MAX_ITEMS_PER_MEAL ? (
                <span className="text-sm text-muted-foreground">
                  {getUiLabel("DIET_PLAN_MEAL_FULL")}
                </span>
              ) : null}
            </div>
          </Card>
        );
      })}
      <p className="text-sm font-medium">
        {getUiLabel("DIET_PLAN_DAY_TOTALS", {
          calories: totals.calories,
          protein: totals.protein,
          carbs: totals.carbs,
          fat: totals.fat,
          fibre: totals.fibre,
        })}
      </p>
      {warning ? (
        <p className="text-sm text-warning" role="status">
          {getUiLabel(
            warning.way === "OVER"
              ? "DIET_PLAN_WARNING_OVER"
              : "DIET_PLAN_WARNING_UNDER",
            { kcal: warning.kcal.toLocaleString("en-US") },
          )}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <LabelButton
          disabled={busy}
          isLoading={busy}
          labelKey="DIET_PLAN_SAVE_DRAFT"
          onClick={() => void save()}
          type="button"
        />
        <LabelButton
          disabled={busy}
          labelKey="DIET_PLAN_CANCEL_EDIT"
          onClick={onCancel}
          type="button"
          variant="outline"
        />
        {dirty ? (
          <span className="text-sm text-muted-foreground">
            {getUiLabel("DIET_PLAN_UNSAVED")}
          </span>
        ) : null}
      </div>
      <AddFoodDialog
        item={adding && "item" in adding ? adding.item : null}
        onClose={() => setAdding(null)}
        onDone={(item) => {
          if (!adding) return;
          if ("item" in adding) change(adding.meal, adding.item.id, item);
          else add(adding.meal, item);
          setAdding(null);
        }}
        open={adding !== null}
        title={
          adding && "item" in adding
            ? getUiLabel("DIET_FOOD_TITLE_CHANGE", { food: adding.item.name })
            : getUiLabel("DIET_FOOD_TITLE_ADD", {
                meal: slots.find((s) => s.key === adding?.meal)?.name ?? "",
              })
        }
      />
      <Dialog
        footer={
          <div className="flex gap-2">
            <LabelButton
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={() => setJoining(false)}
              variant="outline"
            />
            <LabelButton labelKey="DIET_PLAN_JOIN_CONFIRM" onClick={join} />
          </div>
        }
        onOpenChange={(open) => {
          if (!open) setJoining(false);
        }}
        open={joining}
        title={getUiLabel("DIET_PLAN_JOIN_TITLE")}
      >
        <p className="text-sm">{getUiLabel("DIET_PLAN_JOIN_BODY")}</p>
      </Dialog>
    </div>
  );
}
