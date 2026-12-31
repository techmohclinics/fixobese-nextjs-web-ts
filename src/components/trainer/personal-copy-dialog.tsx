"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { clinicToday } from "@/lib/patient/datetime";
import type { PlanSummary } from "@/lib/patient/workout-plan";
import {
  MAX_DAY_EXERCISES,
  dateOfDay,
  shortDay,
  weekCaption,
  type BuilderPlan,
} from "@/lib/trainer/plan-builder";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";

const weekday = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  });

/**
 * "Copy into plan" (TRN-010): choose the plan, week and day for one of the patient's own
 * exercises. Rest days, past days and days that already hold 15 exercises cannot be chosen. The
 * exercise is then added in the plan builder, where the trainer reviews and saves it (so every
 * rule of saving a draft or editing a published plan applies as usual).
 */
export default function PersonalCopyDialog({
  exercise,
  exerciseId,
  onClose,
  patientId,
  plans,
}: {
  exercise: string;
  /** The patient's own exercise id, passed on to the builder. */
  exerciseId: string;
  patientId: string;
  plans: PlanSummary[];
  onClose: () => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const today = clinicToday();
  // An editable plan: a draft, or a published plan that has not ended.
  const open = useMemo(
    () =>
      plans
        .filter((p) => p.status === "Draft" || p.endDate >= today)
        .sort((a, b) =>
          a.status === b.status ? 0 : a.status === "Draft" ? 1 : -1,
        ),
    [plans, today],
  );
  const [planId, setPlanId] = useState(open[0]?.id ?? "");
  const [plan, setPlan] = useState<BuilderPlan | null>(null);
  const [failed, setFailed] = useState(false);
  const [week, setWeek] = useState(1);
  const [day, setDay] = useState(0);

  useEffect(() => {
    if (!planId) return;
    let live = true;
    const go = setTimeout(() => {
      setPlan(null);
      setFailed(false);
      apiRequest<BuilderPlan>(
        `/api/trainer/plans/${encodeURIComponent(planId)}`,
      )
        .then((r) => {
          if (!live) return;
          setPlan(r.data);
          setWeek(1);
          setDay(0);
        })
        .catch(() => live && setFailed(true));
    }, 0);
    return () => {
      live = false;
      clearTimeout(go);
    };
  }, [planId]);

  const reason = (w: number, d: number) => {
    if (!plan) return null;
    const date = dateOfDay(plan.startDate, w, d);
    const cell = plan.days.find((x) => x.week === w && x.day === d);
    const floor =
      plan.status === "Published" ? (plan.canEditFrom ?? "9999-12-31") : today;
    if (date < floor) return "TRAINER_PERSONAL_COPY_REASON_PAST" as const;
    if (cell?.rest) return "TRAINER_PERSONAL_COPY_REASON_REST" as const;
    if ((cell?.exercises.length ?? 0) >= MAX_DAY_EXERCISES)
      return "TRAINER_PERSONAL_COPY_REASON_FULL" as const;
    return null;
  };
  const firstFree = (w: number) =>
    [1, 2, 3, 4, 5, 6, 7].find((d) => reason(w, d) === null) ?? 0;
  const chosenDay = day || firstFree(week);
  const base = `/patients/${encodeURIComponent(patientId)}/plan`;
  const go = (q: string) => router.push(`${base}?${q}`);

  return (
    <Dialog
      footer={
        <div className="flex w-full justify-end gap-2">
          <LabelButton
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            variant="outline"
          />
          {open.length === 0 ? (
            <LabelButton
              labelKey="TRAINER_PERSONAL_COPY_NO_PLAN_CONFIRM"
              onClick={() => go(`copy=${encodeURIComponent(exerciseId)}`)}
            />
          ) : (
            <LabelButton
              disabled={!plan || chosenDay === 0}
              labelKey="TRAINER_PERSONAL_COPY_CONFIRM"
              onClick={() =>
                go(
                  `plan=${encodeURIComponent(planId)}&copy=${encodeURIComponent(exerciseId)}&week=${week}&day=${chosenDay}`,
                )
              }
            />
          )}
        </div>
      }
      onOpenChange={(o) => !o && onClose()}
      open
      title={t("TRAINER_PERSONAL_COPY_TITLE")}
    >
      <div className="grid gap-4 text-sm">
        {open.length === 0 ? (
          <p>{t("TRAINER_PERSONAL_COPY_NO_PLAN")}</p>
        ) : (
          <>
            <p className="text-muted-foreground">
              {t("TRAINER_PERSONAL_COPY_INTRO", { exercise })}
            </p>
            {open.length > 1 ? (
              <label className="grid gap-1">
                {t("TRAINER_PERSONAL_COPY_PLAN_LABEL")}
                <Select
                  className="h-11 md:h-10"
                  onChange={(e) => setPlanId(e.target.value)}
                  value={planId}
                >
                  {open.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t("TRAINER_PERSONAL_COPY_PLAN_OPTION", {
                        name: p.name,
                        status: t(
                          p.status === "Draft"
                            ? "TRAINER_PLAN_BUILDER_STATUS_DRAFT"
                            : "TRAINER_PLAN_BUILDER_STATUS_PUBLISHED",
                        ),
                      })}
                    </option>
                  ))}
                </Select>
              </label>
            ) : null}
            {failed ? (
              <p role="alert">{t("TRAINER_PERSONAL_COPY_LOAD_ERROR")}</p>
            ) : plan ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1">
                  {t("TRAINER_PERSONAL_COPY_WEEK_LABEL")}
                  <Select
                    className="h-11 md:h-10"
                    onChange={(e) => {
                      setWeek(Number(e.target.value));
                      setDay(0);
                    }}
                    value={week}
                  >
                    {Array.from({ length: plan.weeks }, (_, i) => i + 1).map(
                      (w) => (
                        <option key={w} value={w}>
                          {t("TRAINER_PLAN_BUILDER_WEEK_CAPTION", {
                            week: w,
                            dates: weekCaption(plan.startDate, w),
                          })}
                        </option>
                      ),
                    )}
                  </Select>
                </label>
                <label className="grid gap-1">
                  {t("TRAINER_PERSONAL_COPY_DAY_LABEL")}
                  <Select
                    className="h-11 md:h-10"
                    onChange={(e) => setDay(Number(e.target.value))}
                    value={chosenDay}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                      const why = reason(week, d);
                      const date = dateOfDay(plan.startDate, week, d);
                      return (
                        <option disabled={why !== null} key={d} value={d}>
                          {t("TRAINER_PLAN_BUILDER_DAY_HEADING", {
                            weekday: weekday(date),
                            date: shortDay(date),
                          })}
                          {why ? ` (${t(why)})` : ""}
                        </option>
                      );
                    })}
                  </Select>
                </label>
                {chosenDay === 0 ? (
                  <p className="text-muted-foreground sm:col-span-2">
                    {t("TRAINER_PERSONAL_COPY_NO_DAY")}
                  </p>
                ) : null}
              </div>
            ) : (
              <div aria-busy="true" className="min-h-16" />
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
