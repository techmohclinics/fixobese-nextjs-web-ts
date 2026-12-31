"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  clock,
  longDay,
  type DietPlanView,
  type DietValues,
} from "@/lib/patient/diet-plan";
import type { PlainUiLabelKey } from "@/types";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

const DAY_LABEL: Record<string, PlainUiLabelKey> = {
  all: "ADMIN_DIETPLAN_DAY_ALL",
  mon: "ADMIN_DIETPLAN_DAY_MON",
  tue: "ADMIN_DIETPLAN_DAY_TUE",
  wed: "ADMIN_DIETPLAN_DAY_WED",
  thu: "ADMIN_DIETPLAN_DAY_THU",
  fri: "ADMIN_DIETPLAN_DAY_FRI",
  sat: "ADMIN_DIETPLAN_DAY_SAT",
  sun: "ADMIN_DIETPLAN_DAY_SUN",
};
const TARGETS: {
  id: keyof DietValues;
  label: PlainUiLabelKey;
  unit: "kcal" | "g";
}[] = [
  { id: "calories", label: "ADMIN_FOODLOG_CALORIES_LABEL", unit: "kcal" },
  { id: "protein", label: "ADMIN_FOODLOG_PROTEIN_LABEL", unit: "g" },
  { id: "carbs", label: "ADMIN_FOODLOG_CARBS_LABEL", unit: "g" },
  { id: "fat", label: "ADMIN_FOODLOG_FAT_LABEL", unit: "g" },
  { id: "fibre", label: "ADMIN_FOODLOG_FIBRE_LABEL", unit: "g" },
];

/**
 * Diet plan (ADM-131): the dietitian's published plan and targets, read only. It shows a
 * link line ('Diet plan · set by … on …') that opens the panel, or 'No diet plan yet'.
 */
export default function DietPlanPanel({ patientId }: { patientId: string }) {
  const { getUiLabel: t } = useUiLabels();
  const [view, setView] = useState<DietPlanView | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<DietPlanView>(
        `/api/patients/${encodeURIComponent(patientId)}/diet-plan`,
      );
      setView(data);
    } catch {
      setFailed(true);
    }
  }, [patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_DIETPLAN_LOAD_ERROR")}
        </p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      </Card>
    );
  if (!view) return <SkeletonCard lines={2} />;

  const plan = view.published;
  if (!plan)
    return (
      <Card className="p-4">
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_FOODLOG_NO_PLAN_LABEL")}
        </p>
      </Card>
    );

  const when = longDay(plan.publishedAt ?? plan.startDate);
  const by = plan.publishedBy ?? t("PATIENT_VALUE_NONE_LABEL");
  const current = plan.days.find((d) => d.day === day) ?? plan.days[0];
  return (
    <Card className="grid gap-3 p-4">
      <button
        aria-expanded={open}
        className="w-fit text-left text-sm font-medium underline-offset-2 hover:underline"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        {t("ADMIN_FOODLOG_PLAN_LINK", { dietitian: by, date: when })}
      </button>
      {open ? (
        <div className="grid gap-4">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="grid gap-0.5">
              <dt className="text-xs text-muted-foreground">
                {t("ADMIN_DIETPLAN_SET_BY_LABEL")}
              </dt>
              <dd className="text-sm font-medium">
                {by} · {when}
              </dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="text-xs text-muted-foreground">
                {t("ADMIN_DIETPLAN_STATUS_LABEL")}
              </dt>
              <dd className="text-sm font-medium">
                {t("ADMIN_DIETPLAN_STATUS_PUBLISHED", {
                  version: plan.version ?? 1,
                })}
              </dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="text-xs text-muted-foreground">
                {t("ADMIN_DIETPLAN_START_LABEL")}
              </dt>
              <dd className="text-sm font-medium">{longDay(plan.startDate)}</dd>
            </div>
          </dl>

          {view.targets ? (
            <section
              aria-label={t("ADMIN_DIETPLAN_TARGETS_TITLE")}
              className="grid gap-1"
            >
              <h3 className="text-sm font-semibold">
                {t("ADMIN_DIETPLAN_TARGETS_TITLE")}
              </h3>
              <p className="text-sm">
                {TARGETS.map(
                  (x) => `${t(x.label)} ${view.targets![x.id]} ${x.unit}`,
                ).join(" · ")}
              </p>
            </section>
          ) : null}

          {view.versions.length > 0 ? (
            <section className="grid gap-1">
              <h3 className="text-sm font-semibold">
                {t("ADMIN_DIETPLAN_VERSIONS_TITLE")}
              </h3>
              <ul className="grid gap-0.5 text-sm">
                {view.versions.map((v) => (
                  <li key={v.id}>
                    {t("ADMIN_DIETPLAN_VERSION_LINE", {
                      version: v.version,
                      date: longDay(v.publishedAt),
                      dietitian: v.publishedBy ?? t("PATIENT_VALUE_NONE_LABEL"),
                    })}{" "}
                    {v.live ? (
                      <Badge variant="success">
                        {t("ADMIN_DIETPLAN_LIVE_BADGE")}
                      </Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {plan.days.length > 1 ? (
            <div
              aria-label={t("ADMIN_DIETPLAN_DAYS_ARIA")}
              className="flex flex-wrap gap-1"
              role="group"
            >
              {plan.days.map((d) => (
                <button
                  aria-pressed={d.day === current.day}
                  className={`rounded-md border px-3 py-1 text-sm ${d.day === current.day ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                  key={d.day}
                  onClick={() => setDay(d.day)}
                  type="button"
                >
                  {t(DAY_LABEL[d.day] ?? "ADMIN_DIETPLAN_DAY_ALL")}
                </button>
              ))}
            </div>
          ) : null}

          {current.meals.map((m) => (
            <section className="grid gap-1" key={m.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  {m.name}
                  {m.time ? (
                    <span className="font-normal text-muted-foreground">
                      {" · "}
                      {clock(m.time)}
                    </span>
                  ) : null}
                </h3>
                {m.target !== null ? (
                  <span className="text-xs text-muted-foreground">
                    {t("ADMIN_DIETPLAN_MEAL_TARGET", { target: m.target })}
                  </span>
                ) : null}
              </div>
              {m.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("ADMIN_DIETPLAN_MEAL_EMPTY")}
                </p>
              ) : (
                <ul className="grid gap-0.5 text-sm">
                  {m.items.map((i) => (
                    <li className="break-words" key={i.row}>
                      {t("ADMIN_DIETPLAN_ITEM", {
                        food: i.name,
                        quantity: i.quantity,
                        measure: i.measure,
                        cal: i.calories,
                      })}
                      {i.note ? (
                        <span className="text-muted-foreground">
                          {" "}
                          · {i.note}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
