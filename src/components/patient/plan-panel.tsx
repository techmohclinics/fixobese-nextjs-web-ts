"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { localToday } from "@/lib/patient/new-patient";
import {
  planDay,
  planPhase,
  weekRange,
  type PersonalItem,
  type PastPlanCompletion,
  type PersonalPlan,
  type PlanDay,
  type PlanDetail,
  type PlanExercise,
  type PlanSummary,
} from "@/lib/patient/workout-plan";
import type { LabelTranslator, PlainUiLabelKey } from "@/types";
import {
  EndPlanDialog,
  ExtendPlanDialog,
} from "@/components/patient/plan-actions";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonBlock } from "@/components/ui/skeleton-variants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type T = LabelTranslator;

/** `3 sets × 10 reps · 5 kg`, `60 reps`, `1 h 30 min`: only what the exercise has. */
export function targetText(e: PlanExercise, t: T) {
  const bits: string[] = [];
  if (e.sets && e.reps)
    bits.push(
      t("ADMIN_EXERCISES_TARGET_SETS_REPS", { sets: e.sets, reps: e.reps }),
    );
  else if (e.reps)
    bits.push(t("ADMIN_EXERCISES_TARGET_REPS", { reps: e.reps }));
  if (e.weight) bits.push(t("ADMIN_EXERCISES_TARGET_KG", { kg: e.weight }));
  if (e.duration) {
    const h = Math.floor(e.duration / 60);
    bits.push(
      h
        ? t("ADMIN_EXERCISES_DURATION_HM", { h, m: e.duration % 60 })
        : t("ADMIN_EXERCISES_DURATION_M", { m: e.duration }),
    );
  }
  return bits.join(" · ") || "–";
}

function Failure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { getUiLabel: t } = useUiLabels();
  return (
    <Card className="grid gap-2 p-4" role="alert">
      <p className="text-sm">{t(errorToLabelKey(error))}</p>
      <div>
        <LabelButton
          labelKey="COMMON_BUTTON_TRY_AGAIN"
          onClick={onRetry}
          variant="outline"
        />
      </div>
    </Card>
  );
}

function ExerciseLine({ e, t }: { e: PlanExercise; t: T }) {
  return (
    <li className="grid gap-0.5 text-sm">
      <span>
        <span className="font-medium">{e.name}</span>
        {e.bodyPart ? ` · ${e.bodyPart}` : ""} · {targetText(e, t)}
      </span>
      {e.note ? (
        <span className="text-xs text-muted-foreground">{e.note}</span>
      ) : null}
    </li>
  );
}

function Day({ day, t }: { day: PlanDay; t: T }) {
  const label = day.rest
    ? t("ADMIN_PLAN_DAY_REST")
    : t("ADMIN_PLAN_DAY_EXERCISES", {
        focus: day.focus ?? t("ADMIN_PLAN_NO_FOCUS"),
        count: day.exercises.length,
      });
  return (
    <details className="rounded-md border p-2">
      <summary className="cursor-pointer text-sm">
        <span className="font-medium">{day.weekday}</span> · {label}
      </summary>
      {day.exercises.length ? (
        <ul className="mt-2 grid gap-2">
          {day.exercises.map((e, i) => (
            <ExerciseLine e={e} key={`${e.name}-${i}`} t={t} />
          ))}
        </ul>
      ) : null}
    </details>
  );
}

function PlanView({
  canEnd,
  canExtend,
  id,
  onChanged,
}: {
  id: string;
  canEnd: boolean;
  canExtend: boolean;
  /** After an end or extend was confirmed: the list and the plan reload. */
  onChanged: () => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [plan, setPlan] = useState<PlanDetail | null>(null);
  const [dialog, setDialog] = useState<"end" | "extend" | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [week, setWeek] = useState(1);
  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<PlanDetail>(
        `/api/workout-plans/${encodeURIComponent(id)}`,
      );
      setPlan(data);
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, [id]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);
  if (error) return <Failure error={error} onRetry={() => void load()} />;
  if (!plan) return <SkeletonBlock lines={6} />;
  const current =
    plan.weekList.find((w) => w.week === week) ?? plan.weekList[0];
  // Only a plan in force (Active or Ending soon) can be ended or extended.
  const inForce =
    plan.status === "Published" && planPhase(plan, localToday()) === "running";
  const mayEnd = canEnd && (plan.canEnd ?? inForce);
  const mayExtend = canExtend && (plan.canExtend ?? inForce);
  const done = () => {
    setDialog(null);
    onChanged();
  };
  return (
    <Card className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-medium">{plan.name}</h3>
        <Badge variant="neutral">
          {t(
            plan.status === "Draft"
              ? "ADMIN_PLAN_STATUS_DRAFT"
              : "ADMIN_PLAN_STATUS_PUBLISHED",
          )}
        </Badge>
        {mayEnd || mayExtend ? (
          <span className="ml-auto flex flex-wrap gap-2">
            {mayExtend ? (
              <LabelButton
                labelKey="ADMIN_PLAN_EXTEND_BUTTON"
                onClick={() => setDialog("extend")}
                size="sm"
                type="button"
                variant="outline"
              />
            ) : null}
            {mayEnd ? (
              <LabelButton
                labelKey="ADMIN_PLAN_END_BUTTON"
                onClick={() => setDialog("end")}
                size="sm"
                type="button"
                variant="outline"
              />
            ) : null}
          </span>
        ) : null}
      </div>
      {dialog === "end" ? (
        <EndPlanDialog
          modified={plan.modified}
          onClose={() => setDialog(null)}
          onDone={done}
          planId={plan.id}
          planName={plan.name}
        />
      ) : null}
      {dialog === "extend" ? (
        <ExtendPlanDialog
          modified={plan.modified}
          onClose={() => setDialog(null)}
          onDone={done}
          planId={plan.id}
          planName={plan.name}
        />
      ) : null}
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="inline text-muted-foreground">
            {t("ADMIN_PLAN_DETAILS_START")}:{" "}
          </dt>
          <dd className="inline">{planDay(plan.startDate)}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">
            {t("ADMIN_PLAN_DETAILS_END")}:{" "}
          </dt>
          <dd className="inline">{planDay(plan.endDate)}</dd>
        </div>
        <div>
          <dd className="inline">
            {t("ADMIN_PLAN_DETAILS_WEEKS", { weeks: plan.weeks })}
          </dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">
            {t("ADMIN_PLAN_DETAILS_TRAINER")}:{" "}
          </dt>
          <dd className="inline">{plan.trainer ?? "–"}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">
            {t("ADMIN_PLAN_DETAILS_CREATED_BY")}:{" "}
          </dt>
          <dd className="inline">{plan.createdBy ?? "–"}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">
            {t("ADMIN_PLAN_DETAILS_PUBLISHED_ON")}:{" "}
          </dt>
          <dd className="inline">
            {plan.publishedOn ? planDay(plan.publishedOn) : "–"}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2" role="tablist">
        {plan.weekList.map((w) => (
          <button
            aria-selected={w.week === current?.week}
            className={`rounded-md border px-2.5 py-1 text-sm ${w.week === current?.week ? "bg-primary text-primary-foreground" : ""}`}
            key={w.week}
            onClick={() => setWeek(w.week)}
            role="tab"
            type="button"
          >
            {t("ADMIN_PLAN_WEEK_TAB", { number: w.week })}
          </button>
        ))}
      </div>
      {current ? (
        <div className="grid gap-2" role="tabpanel">
          <p className="text-sm font-medium">
            {t("ADMIN_PLAN_WEEK_RANGE", {
              number: current.week,
              range: weekRange(current.start, current.end),
            })}
          </p>
          {current.days.map((d) => (
            <Day day={d} key={d.day} t={t} />
          ))}
        </div>
      ) : null}
    </Card>
  );
}

/** FRD 4.12 "Past plans": one row per ended plan with its dates, trainer and how much was done. */
function PastPlansTable({
  plans,
  completion,
  onOpen,
}: {
  plans: PlanSummary[];
  completion: Record<string, number | null>;
  onOpen: (id: string) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const dash = t("PATIENT_VALUE_NONE_LABEL");
  return (
    <section className="grid gap-2">
      <h3 className="font-medium">{t("ENDO_PAST_PLANS_TITLE")}</h3>
      {plans.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("ENDO_PAST_PLANS_EMPTY")}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("ENDO_PAST_PLANS_COL_PLAN")}</TableHead>
              <TableHead>{t("ENDO_PAST_PLANS_COL_DATES")}</TableHead>
              <TableHead>{t("ENDO_PAST_PLANS_COL_TRAINER")}</TableHead>
              <TableHead>{t("ENDO_PAST_PLANS_COL_COMPLETION")}</TableHead>
              <TableHead>
                <span className="sr-only">
                  {t("ENDO_PAST_PLANS_COL_ACTION")}
                </span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell>
                  {planDay(p.startDate)} – {planDay(p.endDate)}
                </TableCell>
                <TableCell>{p.trainer ?? dash}</TableCell>
                <TableCell>
                  {typeof completion[p.id] === "number"
                    ? `${completion[p.id]}%`
                    : dash}
                </TableCell>
                <TableCell>
                  <LabelButton
                    aria-label={`${t("ADMIN_PLAN_OPEN_BUTTON")} ${p.name}`}
                    labelKey="ADMIN_PLAN_OPEN_BUTTON"
                    onClick={() => onOpen(p.id)}
                    size="sm"
                    type="button"
                    variant="outline"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

const PHASE: Record<string, PlainUiLabelKey> = {
  queued: "ADMIN_PLAN_PHASE_QUEUED",
  running: "ADMIN_PLAN_PHASE_RUNNING",
  finished: "ADMIN_PLAN_PHASE_FINISHED",
  ended_early: "ADMIN_PLAN_PHASE_ENDED_EARLY",
};

/** Trainer plan, read only (ADM-084): the current plan in full and the other plans to open. */
function TrainerPlan({
  canEnd,
  canExtend,
  pastTable = false,
  patientId,
}: {
  patientId: string;
  canEnd: boolean;
  canExtend: boolean;
  /** Endocrinologist (FRD 4.12): ended plans in a "Past plans" table (plan, dates, trainer, completion). */
  pastTable?: boolean;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [plans, setPlans] = useState<PlanSummary[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [completion, setCompletion] = useState<Record<string, number | null>>(
    {},
  );
  const today = localToday();
  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<{ plans: PlanSummary[] }>(
        `/api/patients/${encodeURIComponent(patientId)}/workout-plans`,
      );
      setPlans(data.plans);
      setError(null);
    } catch (failure) {
      setError(failure);
      return;
    }
    // How much of each ended plan was done. Without it the list simply shows no percent.
    try {
      const { data } = await apiRequest<{ plans: PastPlanCompletion[] }>(
        `/api/patients/${encodeURIComponent(patientId)}/past-plans`,
      );
      setCompletion(
        Object.fromEntries(data.plans.map((p) => [p.id, p.percent])),
      );
    } catch {
      setCompletion({});
    }
  }, [patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);
  if (error) return <Failure error={error} onRetry={() => void load()} />;
  if (!plans) return <SkeletonBlock lines={6} />;
  if (!plans.length)
    return (
      <p className="text-sm text-muted-foreground">{t("ADMIN_PLAN_NONE")}</p>
    );
  // The plan in force; failing that the newest published one.
  const inForce =
    plans.find(
      (p) => p.status === "Published" && planPhase(p, today) === "running",
    ) ??
    plans.find((p) => p.status === "Published") ??
    plans[0];
  const shown = chosen ?? inForce.id;
  const others = plans.filter((p) => p.id !== shown);
  return (
    <div className="grid gap-4">
      <PlanView
        canEnd={canEnd}
        canExtend={canExtend}
        id={shown}
        key={`${shown}-${version}`}
        onChanged={() => {
          setVersion((v) => v + 1);
          void load();
        }}
      />
      {pastTable ? (
        <PastPlansTable
          completion={completion}
          onOpen={setChosen}
          plans={others.filter(
            (p) =>
              p.status === "Published" &&
              ["finished", "ended_early"].includes(planPhase(p, today)),
          )}
        />
      ) : others.length ? (
        <section className="grid gap-2">
          <h3 className="font-medium">{t("ADMIN_PLAN_PAST_TITLE")}</h3>
          <ul className="grid gap-2">
            {others.map((p) => (
              <li
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm"
                key={p.id}
              >
                <span>
                  <span className="font-medium">{p.name}</span> ·{" "}
                  {planDay(p.startDate)} – {planDay(p.endDate)}
                  {p.trainer ? ` · ${p.trainer}` : ""} ·{" "}
                  {p.status === "Draft"
                    ? t("ADMIN_PLAN_STATUS_DRAFT")
                    : t(PHASE[planPhase(p, today)])}
                  {typeof completion[p.id] === "number"
                    ? ` · ${t("ADMIN_PLAN_PAST_COMPLETION", { percent: completion[p.id] as number })}`
                    : ""}
                </span>
                <LabelButton
                  aria-label={`${t("ADMIN_PLAN_OPEN_BUTTON")} ${p.name}`}
                  labelKey="ADMIN_PLAN_OPEN_BUTTON"
                  onClick={() => setChosen(p.id)}
                  size="sm"
                  type="button"
                  variant="outline"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

const ALL = 0;
function PersonalList({
  items,
  onCopy,
  removed,
  t,
}: {
  items: PersonalItem[];
  /** The trainer's "Copy into plan"; never offered for what the patient removed. */
  onCopy?: (e: PersonalItem) => void;
  removed?: boolean;
  t: T;
}) {
  return (
    <ul className="grid gap-2">
      {items.map((e) => (
        <li
          className="grid gap-0.5 rounded-md border p-2 text-sm"
          key={`${e.id}-${e.removedOn ?? ""}`}
        >
          <span>
            <span className="font-medium">{e.name}</span>
            {e.bodyPart ? ` · ${e.bodyPart}` : ""} · {e.dayNames.join(", ")} ·{" "}
            {targetText(e, t)}
          </span>
          {e.note ? (
            <span className="text-xs text-muted-foreground">{e.note}</span>
          ) : null}
          <span className="text-xs text-muted-foreground">
            {removed && e.removedOn
              ? t("ADMIN_PERSONAL_REMOVED_ON", { date: planDay(e.removedOn) })
              : `${t("ADMIN_PERSONAL_ADDED_ON", { date: planDay(e.addedOn) })} · ${t("ADMIN_PERSONAL_CHANGED_ON", { date: planDay(e.changedOn) })}`}
          </span>
          {onCopy && !removed ? (
            <button
              aria-label={t("TRAINER_PERSONAL_COPY_ARIA", { exercise: e.name })}
              className="min-h-11 w-fit cursor-pointer text-left text-primary underline md:min-h-8"
              onClick={() => onCopy(e)}
              type="button"
            >
              {t("TRAINER_PERSONAL_COPY_BUTTON")}
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Personal plan, read only (ADM-084): staff cannot add, change or remove the patient's own exercises. */
function PersonalPlanView({
  onCopy,
  patientId,
}: {
  onCopy?: (e: PersonalItem) => void;
  patientId: string;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [plan, setPlan] = useState<PersonalPlan | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [day, setDay] = useState(ALL);
  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<PersonalPlan>(
        `/api/patients/${encodeURIComponent(patientId)}/personal-plan`,
      );
      setPlan(data);
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, [patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);
  if (error) return <Failure error={error} onRetry={() => void load()} />;
  if (!plan) return <SkeletonBlock lines={6} />;
  const WEEKDAYS: [number, string][] = [
    [1, "Mon"],
    [2, "Tue"],
    [3, "Wed"],
    [4, "Thu"],
    [5, "Fri"],
    [6, "Sat"],
    [7, "Sun"],
  ];
  const items =
    day === ALL
      ? plan.exercises
      : plan.exercises.filter((e) => e.days.includes(day));
  return (
    <div className="grid gap-4">
      {!plan.enabled ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("ADMIN_PERSONAL_OFF_NOTE")}
        </p>
      ) : null}
      {!plan.exercises.length && !plan.removed.length ? (
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_PERSONAL_EMPTY")}
        </p>
      ) : (
        <>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={t("ADMIN_PERSONAL_TAB")}
          >
            {[
              [ALL, t("ADMIN_PERSONAL_ALL_DAYS")] as [number, string],
              ...WEEKDAYS,
            ].map(([value, label]) => (
              <button
                aria-pressed={day === value}
                className={`rounded-full border px-3 py-1 text-sm ${day === value ? "bg-primary text-primary-foreground" : ""}`}
                key={value}
                onClick={() => setDay(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
          <PersonalList items={items} onCopy={onCopy} t={t} />
        </>
      )}
      {plan.removed.length ? (
        <section className="grid gap-2">
          <h3 className="font-medium">{t("ADMIN_PERSONAL_REMOVED_TITLE")}</h3>
          <PersonalList items={plan.removed} removed t={t} />
        </section>
      ) : null}
    </div>
  );
}

/** The Activity tab's plan area: Trainer plan and Personal plan, both read only. */
export default function PlanPanel({
  canEnd = false,
  canExtend = false,
  fixedView,
  onCopyIntoPlan,
  patientId,
}: {
  patientId: string;
  /** The trainer's "Copy into plan" on the Personal plan; absent for everyone else. */
  onCopyIntoPlan?: (e: PersonalItem) => void;
  canEnd?: boolean;
  canExtend?: boolean;
  /** The Endocrinologist's Plan and Personal Plan sub-tabs choose the view; the inner tabs are then hidden. */
  fixedView?: "trainer" | "personal";
}) {
  const { getUiLabel: t } = useUiLabels();
  const [chosen, setTab] = useState<"trainer" | "personal">("trainer");
  const tab = fixedView ?? chosen;
  return (
    <div className="grid gap-3">
      {fixedView ? null : (
        <div className="flex gap-2" role="tablist">
          {(
            [
              ["trainer", "ADMIN_PLAN_VIEW_TITLE"],
              ["personal", "ADMIN_PERSONAL_TAB"],
            ] as const
          ).map(([id, label]) => (
            <button
              aria-selected={tab === id}
              className={`rounded-md border px-3 py-1.5 text-sm ${tab === id ? "bg-primary text-primary-foreground" : ""}`}
              key={id}
              onClick={() => setTab(id)}
              role="tab"
              type="button"
            >
              {t(label)}
            </button>
          ))}
        </div>
      )}
      <div role="tabpanel">
        {tab === "trainer" ? (
          <TrainerPlan
            canEnd={canEnd}
            canExtend={canExtend}
            pastTable={Boolean(fixedView)}
            patientId={patientId}
          />
        ) : (
          <PersonalPlanView onCopy={onCopyIntoPlan} patientId={patientId} />
        )}
      </div>
    </div>
  );
}
