"use client";

import useUiLabels from "@/hooks/use-ui-label";
import { activityTimeParts, DEFAULT_CLINIC_TIME_ZONE } from "@/lib/audit/time";
import { mergeActivity, type ActivityEvent } from "@/lib/audit/activity";
import EmptyState from "@/components/ui/empty-state";
import LabelButton from "@/components/ui/label-button";
import { SkeletonCard } from "@/components/ui/skeleton-variants";
import Timeline from "@/components/ui/timeline";

type ActivityTimelineProps = {
  events: ActivityEvent[];
  loading?: boolean;
  /** Thrown value from the loader; shows an inline error with retry. */
  error?: unknown;
  onRetry?: () => void;
  hasMore?: boolean;
  onLoadMore?: () => void;
  /** Clinic timezone (OD-6 pending; defaults to Asia/Kolkata). */
  timeZone?: string;
};

/**
 * "Comments / Activity" list (FND-015 AC-5..8): newest first, duplicates merged,
 * actor with role, action text and the clinic-local time; the raw UTC string is
 * kept in `dateTime` and `title`.
 */
export default function ActivityTimeline({
  error,
  events,
  hasMore,
  loading,
  onLoadMore,
  onRetry,
  timeZone = DEFAULT_CLINIC_TIME_ZONE,
}: ActivityTimelineProps) {
  const { getUiLabel } = useUiLabels();

  if (loading) return <SkeletonCard lines={3} />;
  if (error) {
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        <p className="text-sm text-destructive">
          {getUiLabel("COMMON_ACTIVITY_LOAD_ERROR")}
        </p>
        {onRetry ? (
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={onRetry}
            variant="outline"
          />
        ) : null}
      </div>
    );
  }
  const merged = mergeActivity(events);
  if (merged.length === 0) {
    return <EmptyState title={getUiLabel("COMMON_ACTIVITY_EMPTY")} />;
  }

  return (
    <div className="grid gap-4">
      <Timeline
        ariaLabel={getUiLabel("COMMON_ACTIVITY_TITLE")}
        items={merged.map((event) => {
          const { date, time } = activityTimeParts(event.timestamp, timeZone);
          return {
            title: event.text,
            actor: getUiLabel("COMMON_ACTIVITY_ACTOR_ROLE", {
              actor: event.actor,
              role: event.role,
            }),
            dateTime: event.timestamp,
            timestamp: (
              <span title={event.timestamp}>
                {getUiLabel("COMMON_ACTIVITY_TIME_FORMAT", { date, time })}
              </span>
            ),
          };
        })}
      />
      {hasMore && onLoadMore ? (
        <LabelButton
          className="w-fit"
          labelKey="COMMON_ACTIVITY_LOAD_MORE"
          onClick={onLoadMore}
          variant="outline"
        />
      ) : null}
    </div>
  );
}
