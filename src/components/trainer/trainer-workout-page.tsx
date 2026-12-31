"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "@/components/ui/app-link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { formatIdentityLine, type PatientOverview } from "@/lib/patient";
import type { PersonalItem, PlanSummary } from "@/lib/patient/workout-plan";
import PersonalCopyDialog from "@/components/trainer/personal-copy-dialog";
import { clinicToday } from "@/lib/patient/datetime";
import TrainerProgress from "@/components/trainer/trainer-progress";
import ActivityDay from "@/components/patient/activity-day";
import ActivitySummary from "@/components/patient/activity-summary";
import CareTeamCard from "@/components/patient/care-team-card";
import PlanPanel from "@/components/patient/plan-panel";
import PrescriptionsCard from "@/components/patient/prescriptions-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonTable } from "@/components/ui/skeleton-variants";
import Tabs from "@/components/ui/tabs";

const TABS = ["today", "plan", "personal", "progress"] as const;
type TrainerTab = (typeof TABS)[number];
const TAB_LABEL = {
  today: "TRAINER_WORKOUT_TAB_TODAY",
  plan: "TRAINER_WORKOUT_TAB_PLAN",
  personal: "TRAINER_WORKOUT_TAB_PERSONAL",
  progress: "TRAINER_WORKOUT_TAB_PROGRESS",
} as const satisfies Record<TrainerTab, string>;

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

/**
 * The Personal trainer's patient page (TRN-007 to TRN-009): who the patient is, the care team
 * (names only), the current prescriptions (view only, so the trainer knows which medicines
 * affect training), the current plan with the last 7 days, and the Today, Plan and Personal
 * Plan tabs, all read only. The same pieces the Admin and the Endocrinologist see are used.
 * Create plan, Edit plan and Mark exercises come with the plan builder (TRN-014) and the
 * marking screen (TRN-023); the Progress tab with TRN-011.
 */
export default function TrainerWorkoutPage({
  canEndPlan = false,
  canExtendPlan = false,
  patientId,
  listHref = "/patients",
}: {
  patientId: string;
  listHref?: string;
  /** `workout_plan.end`: End plan on the Plan tab (the ERP says when a plan can be ended). */
  canEndPlan?: boolean;
  /** `workout_plan.edit`: Extend plan. */
  canExtendPlan?: boolean;
}) {
  const { getUiLabel } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [overview, setOverview] = useState<PatientOverview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState<string | null>(null);
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [copying, setCopying] = useState<PersonalItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiRequest<PatientOverview>(
        `/api/patients/${encodeURIComponent(patientId)}`,
      );
      setOverview(data);
      setError(null);
    } catch (failure) {
      // No stale patient data stays on screen after a refusal.
      setOverview(null);
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    const start = setTimeout(() => {
      void load();
      // The plan buttons need the plans; a failure only hides them.
      apiRequest<{ plans: PlanSummary[] }>(
        `/api/patients/${encodeURIComponent(patientId)}/workout-plans`,
      )
        .then((r) => setPlans(Array.isArray(r.data?.plans) ? r.data.plans : []))
        .catch(() => setPlans([]));
    }, 0);
    return () => clearTimeout(start);
  }, [load, patientId]);

  const tabParam = search.get("tab");
  const active: TrainerTab = TABS.includes(tabParam as TrainerTab)
    ? (tabParam as TrainerTab)
    : "today";
  const selectTab = (value: string) => {
    const next = new URLSearchParams(search.toString());
    if (value === "today") next.delete("tab");
    else next.set("tab", value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const back = (
    <button
      aria-label={getUiLabel("PATIENT_DETAIL_BACK_ARIA")}
      className="w-fit text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={() =>
        window.history.length > 1 ? router.back() : router.push(listHref)
      }
      type="button"
    >
      {getUiLabel("PATIENT_DETAIL_BACK_BUTTON")}
    </button>
  );

  if (loading)
    return (
      <div className="grid gap-4">
        {back}
        <SkeletonTable columns={3} />
      </div>
    );

  if (error || !overview) {
    const kind = (error as { kind?: string } | null)?.kind;
    const gone = kind === "not_found" || kind === "forbidden";
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        {back}
        <p className="text-sm">
          {getUiLabel(gone ? "ERR_NOT_FOUND" : errorToLabelKey(error))}
        </p>
        {gone ? null : (
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        )}
      </div>
    );
  }

  const { header } = overview;
  const todayDate = clinicToday();
  const running = plans.find(
    (p) => p.status === "Published" && p.endDate >= todayDate,
  );
  const draft = plans.find((p) => p.status === "Draft");
  const secondaryButton =
    "inline-flex min-h-12 items-center rounded-md border border-border px-4 text-sm font-medium hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-10";
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      {back}
      <header className="flex min-w-0 flex-wrap items-center gap-4">
        <Avatar className="size-14">
          <AvatarFallback
            aria-label={getUiLabel("PATIENT_DETAIL_AVATAR_ARIA", {
              name: header.name,
            })}
          >
            {initialsOf(header.name)}
          </AvatarFallback>
        </Avatar>
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{header.name}</h1>
          <p className="text-sm text-muted-foreground">
            {formatIdentityLine(
              {
                id: header.id,
                sex: header.sex,
                age: header.age,
                clinic: header.clinic ?? "",
              },
              getUiLabel,
            )}
          </p>
        </div>
        <span className="flex flex-wrap gap-2 sm:ml-auto">
          {running ? (
            <Link
              className={secondaryButton}
              href={`/patients/${encodeURIComponent(patientId)}/plan?plan=${encodeURIComponent(running.id)}`}
            >
              {getUiLabel("TRAINER_WORKOUT_EDIT_PLAN_BUTTON")}
            </Link>
          ) : (
            <Link
              className={secondaryButton}
              href={`/patients/${encodeURIComponent(patientId)}/plan`}
            >
              {getUiLabel("TRAINER_WORKOUT_CREATE_PLAN_BUTTON")}
            </Link>
          )}
          {draft ? (
            <Link
              className={secondaryButton}
              href={`/patients/${encodeURIComponent(patientId)}/plan?plan=${encodeURIComponent(draft.id)}`}
            >
              {getUiLabel("TRAINER_WORKOUT_CONTINUE_DRAFT")}
            </Link>
          ) : null}
          <Link
            className="inline-flex min-h-12 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-10"
            href={`/patients/${encodeURIComponent(patientId)}/mark`}
          >
            {getUiLabel("TRAINER_TODAY_MARK_BUTTON")}
          </Link>
        </span>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {overview.careTeam ? (
          <CareTeamCard team={overview.careTeam} variant="trainer" />
        ) : null}
        <div className="grid gap-1">
          <p className="text-xs text-muted-foreground">
            {getUiLabel("TRAINER_WORKOUT_HEALTH_NOTES_HELPER")}
          </p>
          <PrescriptionsCard patientId={patientId} viewOnly />
        </div>
      </div>
      <ActivitySummary onLoaded={setToday} patientId={patientId} />
      <Tabs
        ariaLabel={getUiLabel("TRAINER_WORKOUT_TABS_ARIA")}
        onValueChange={selectTab}
        tabs={TABS.map((tab) => ({
          value: tab,
          label: getUiLabel(TAB_LABEL[tab]),
          content:
            tab === "today" ? (
              today ? (
                <ActivityDay
                  fixedMode="day"
                  patientId={patientId}
                  today={today}
                />
              ) : (
                <Card className="min-h-24" aria-busy="true" />
              )
            ) : tab === "progress" ? (
              <TrainerProgress patientId={patientId} />
            ) : (
              <PlanPanel
                canEnd={canEndPlan}
                canExtend={canExtendPlan}
                fixedView={tab === "plan" ? "trainer" : "personal"}
                onCopyIntoPlan={canExtendPlan ? setCopying : undefined}
                patientId={patientId}
              />
            ),
        }))}
        value={active}
      />
      {copying ? (
        <PersonalCopyDialog
          exercise={copying.name}
          exerciseId={copying.id}
          onClose={() => setCopying(null)}
          patientId={patientId}
          plans={plans}
        />
      ) : null}
    </div>
  );
}
