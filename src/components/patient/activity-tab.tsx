"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { PatientTrainer } from "@/lib/patient/trainer";
import { formatFullDay } from "@/lib/appointments";
import AssignTrainerDialog from "@/components/patient/assign-trainer-dialog";
import ActivityDay from "@/components/patient/activity-day";
import ActivitySummary from "@/components/patient/activity-summary";
import PlanPanel from "@/components/patient/plan-panel";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonBlock } from "@/components/ui/skeleton-variants";

type Props = {
  patientId: string;
  /** `trainer.assign`: shows Change / Assign trainer, which open the assignment dialog (ADM-082). */
  canAssign?: boolean;
  /** `workout_plan.end`: End plan. */
  canEndPlan?: boolean;
  /** `workout_plan.edit`: Extend plan. */
  canExtendPlan?: boolean;
  /** Endocrinologist: five read-only sub-tabs (Today, Week, Plan, Personal Plan, Progress), FRD 4.12. */
  sections?: boolean;
};

type Section = "today" | "week" | "plan" | "personal" | "progress";
const SECTIONS = [
  ["today", "ENDO_ACTIVITY_TAB_TODAY"],
  ["week", "ENDO_ACTIVITY_TAB_WEEK"],
  ["plan", "ENDO_ACTIVITY_TAB_PLAN"],
  ["personal", "ENDO_ACTIVITY_TAB_PERSONAL_PLAN"],
  ["progress", "ENDO_ACTIVITY_TAB_PROGRESS"],
] as const;

/**
 * Activity tab (ADM-080): the header's Personal trainer line from `portal.activity.trainer`.
 * Plan badge, last 7 days and the day views come with ADM-081, 083 and 084.
 */
export default function ActivityTab({
  canAssign = false,
  canEndPlan = false,
  canExtendPlan = false,
  patientId,
  sections = false,
}: Props) {
  const { getUiLabel: t } = useUiLabels();
  const [trainer, setTrainer] = useState<PatientTrainer | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("today");
  const planRef = useRef<HTMLDivElement>(null);
  const onAssign = canAssign ? () => setAssigning(true) : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiRequest<PatientTrainer>(
        `/api/patients/${encodeURIComponent(patientId)}/trainer`,
      );
      setTrainer(data);
    } catch (failure) {
      setTrainer(null);
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  if (error)
    return (
      <Card className="grid gap-2 p-4" role="alert">
        <p className="text-sm">{t(errorToLabelKey(error))}</p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      </Card>
    );
  if (loading || !trainer) return <SkeletonBlock lines={5} />;

  const { current, upcoming } = trainer;
  return (
    <div className="grid gap-4">
      <Card className="grid gap-1 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {t("ADMIN_ACTIVITY_TRAINER_LABEL")}
          </span>
          <span className="text-sm font-medium">
            {current ? current.name : t("ADMIN_ACTIVITY_TRAINER_NOT_ASSIGNED")}
          </span>
          {onAssign ? (
            current ? (
              <button
                className="text-sm text-primary underline"
                onClick={onAssign}
                type="button"
              >
                {t("ADMIN_ACTIVITY_TRAINER_CHANGE_LINK")}
              </button>
            ) : (
              <LabelButton
                labelKey="ADMIN_ACTIVITY_TRAINER_ASSIGN_BUTTON"
                onClick={onAssign}
                size="sm"
                variant="outline"
              />
            )
          ) : null}
        </div>
        {upcoming ? (
          <p className="text-xs text-muted-foreground">
            {t("ADMIN_ACTIVITY_TRAINER_UPCOMING", {
              date: upcoming.effectiveFrom
                ? formatFullDay(`${upcoming.effectiveFrom}T00:00:00+05:30`)
                : "",
              trainer: upcoming.name,
            })}
          </p>
        ) : null}
        {assigning ? (
          <AssignTrainerDialog
            change={Boolean(current)}
            onClose={() => setAssigning(false)}
            onDone={(result) => {
              setAssigning(false);
              setTrainer(result);
            }}
            patientId={patientId}
          />
        ) : null}
      </Card>
      <ActivitySummary
        onLoaded={setToday}
        onViewPlan={() =>
          sections
            ? setSection("plan")
            : planRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
        }
        patientId={patientId}
      />
      {sections ? (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            {t("ENDO_ACTIVITY_VIEW_ONLY_NOTE")}
          </p>
          <div
            aria-label={t("ENDO_ACTIVITY_TABS_ARIA")}
            className="flex flex-wrap gap-2"
            role="tablist"
          >
            {SECTIONS.map(([id, label]) => (
              <button
                aria-selected={section === id}
                className={`rounded-md border px-3 py-1.5 text-sm ${section === id ? "bg-primary text-primary-foreground" : ""}`}
                key={id}
                onClick={() => setSection(id)}
                role="tab"
                type="button"
              >
                {t(label)}
              </button>
            ))}
          </div>
          <div role="tabpanel">
            {section === "today" || section === "week" ? (
              today ? (
                <ActivityDay
                  fixedMode={section === "today" ? "day" : "week"}
                  key={section}
                  patientId={patientId}
                  today={today}
                />
              ) : (
                <SkeletonBlock lines={5} />
              )
            ) : section === "plan" || section === "personal" ? (
              <PlanPanel
                canEnd={canEndPlan}
                canExtend={canExtendPlan}
                fixedView={section === "plan" ? "trainer" : "personal"}
                key={section}
                patientId={patientId}
              />
            ) : (
              <Card className="p-4">
                <p className="text-sm text-muted-foreground">
                  {t("ENDO_ACTIVITY_PROGRESS_UNAVAILABLE")}
                </p>
              </Card>
            )}
          </div>
        </div>
      ) : (
        <>
          {today ? <ActivityDay patientId={patientId} today={today} /> : null}
          <div ref={planRef}>
            <PlanPanel
              canEnd={canEndPlan}
              canExtend={canExtendPlan}
              patientId={patientId}
            />
          </div>
        </>
      )}
    </div>
  );
}
