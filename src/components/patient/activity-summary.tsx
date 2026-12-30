"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  clinicDateTime,
  type ActivitySummary as Summary,
  type PlanBadge,
} from "@/lib/patient/activity";
import { planDay } from "@/lib/patient/workout-plan";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonBlock } from "@/components/ui/skeleton-variants";

const BADGE = {
  Active: ["ADMIN_ACTIVITY_PLAN_BADGE_ACTIVE", "success"],
  "Ending soon": ["ADMIN_ACTIVITY_PLAN_BADGE_ENDING", "warning"],
  Finished: ["ADMIN_ACTIVITY_PLAN_BADGE_FINISHED", "neutral"],
  "No plan": ["ADMIN_ACTIVITY_PLAN_BADGE_NONE", "destructive"],
} as const satisfies Record<PlanBadge, readonly [string, string]>;

/**
 * Activity tab header, plan part (ADM-081): the current plan line, the status badge, the last
 * 7 days and the last activity from `portal.activity.patient_summary`. Its own loading and
 * error state, so a failure here never blanks the rest of the tab.
 */
export default function ActivitySummary({
  onLoaded,
  onViewPlan,
  patientId,
}: {
  patientId: string;
  onViewPlan?: () => void;
  /** The clinic's day, once known: the day view starts there. */
  onLoaded?: (today: string) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(async () => {
    try {
      const { data: result } = await apiRequest<Summary>(
        `/api/patients/${encodeURIComponent(patientId)}/activity-summary`,
      );
      setData(result);
      setError(null);
      onLoaded?.(result.today);
    } catch (failure) {
      setData(null);
      setError(failure);
    }
  }, [patientId, onLoaded]);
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
  if (!data) return <SkeletonBlock lines={2} />;
  const [badgeKey, tone] = BADGE[data.status];
  const dash = t("PATIENT_VALUE_NONE_LABEL");
  return (
    <Card className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        {data.plan ? (
          <p className="font-medium">
            {data.plan.week
              ? t("ADMIN_ACTIVITY_PLAN_LINE", {
                  name: data.plan.name,
                  start: planDay(data.plan.start),
                  end: planDay(data.plan.end),
                  week: data.plan.week,
                  weeks: data.plan.weeks,
                })
              : t("ADMIN_ACTIVITY_PLAN_LINE_ENDED", {
                  name: data.plan.name,
                  start: planDay(data.plan.start),
                  end: planDay(data.plan.end),
                })}
          </p>
        ) : null}
        <Badge variant={tone}>{t(badgeKey)}</Badge>
        {data.daysLeft !== null ? (
          <span className="text-sm text-muted-foreground">
            {data.daysLeft === 1
              ? t("ADMIN_PATIENTS_ACTIVITY_DAYS_LEFT_ONE")
              : t("ADMIN_PATIENTS_ACTIVITY_DAYS_LEFT", { days: data.daysLeft })}
          </span>
        ) : null}
        {data.plan && onViewPlan ? (
          <span className="ml-auto">
            <LabelButton
              labelKey="ADMIN_ACTIVITY_VIEW_PLAN_BUTTON"
              onClick={onViewPlan}
              size="sm"
              type="button"
              variant="outline"
            />
          </span>
        ) : null}
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="inline text-muted-foreground">
            {t("ADMIN_ACTIVITY_LAST7_LABEL")}:{" "}
          </dt>
          <dd className="inline">
            {data.last7.percent === null ? dash : `${data.last7.percent}%`}
          </dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">
            {t("ADMIN_ACTIVITY_LAST_ACTIVITY_LABEL")}:{" "}
          </dt>
          <dd className="inline">
            {data.lastActivity ? clinicDateTime(data.lastActivity) : dash}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
