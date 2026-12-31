"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/ui/app-link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  ACTIVITY_PLAN_FILTERS,
  BAND_TONE,
  PATIENT_CHIPS,
  formatNextVisit,
  formatScore,
  onboardingBadgeText,
  type ActivityPlanFilter,
  type PatientChip,
  type PatientList as PatientListData,
  type PatientRow,
} from "@/lib/patient";
import { daysSince } from "@/lib/patient/datetime";
import type { ListParams } from "@/lib/list-state";
import { cn } from "@/lib/utils";
import Badge from "@/components/ui/badge";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";

const CHIP_LABEL = {
  all: "PATIENT_LIST_FILTER_ALL_CHIP",
  pending: "PATIENT_LIST_FILTER_ONBOARDING_PENDING_CHIP",
  complete: "PATIENT_LIST_FILTER_ONBOARDING_COMPLETE_CHIP",
  active: "PATIENT_LIST_FILTER_ACTIVE_CHIP",
  inactive: "PATIENT_LIST_FILTER_INACTIVE_CHIP",
  flagged: "PATIENT_LIST_FILTER_FLAGGED_CHIP",
} as const;

const PATIENT_ORDERS = ["updated", "name", "next_visit"] as const;
type PatientOrder = (typeof PATIENT_ORDERS)[number];
const ORDER_LABEL = {
  updated: "PATIENT_LIST_SORT_UPDATED",
  name: "PATIENT_LIST_SORT_NAME",
  next_visit: "PATIENT_LIST_SORT_NEXT_VISIT",
} as const;

const PLAN_FILTER_LABEL = {
  all: "ADMIN_PATIENTS_ACTIVITY_FILTER_ALL",
  active: "ADMIN_PATIENTS_ACTIVITY_FILTER_ACTIVE",
  ending_soon: "ADMIN_PATIENTS_ACTIVITY_FILTER_ENDING",
  finished: "ADMIN_PATIENTS_ACTIVITY_FILTER_FINISHED",
  no_plan: "ADMIN_PATIENTS_ACTIVITY_FILTER_NONE",
  no_trainer: "ADMIN_PATIENTS_ACTIVITY_FILTER_NO_TRAINER",
} as const;
const PLAN_BADGE = {
  active: "success",
  ending_soon: "warning",
  finished: "neutral",
  no_plan: "neutral",
} as const;

const BAND_VARIANT = {
  success: "success",
  info: "info",
  warning: "warning",
  danger: "destructive",
} as const;

const ONBOARDING_TONE = {
  neutral: "neutral",
  warning: "warning",
  success: "success",
} as const;

type PatientListProps = {
  /** Portal route prefix for one patient (the portal decides the URL, SHR-001 AC-15); a string because pages are server components. */
  detailsBase: string;
  /** Clinic name(s) for the subtitle and footer. */
  clinicLabel: string;
  /** Where "+ Add patient" goes; the button is drawn only when this is given (ADM-009 AC-1). */
  addHref?: string;
  /**
   * Route prefix for a patient whose onboarding is not complete (steps 6-7 are done by the
   * clinic); without it every row opens Patient details (ADM-009 AC-2, AC-3).
   */
  pendingBase?: string;
  /** `workout_plan.view`: the Activity plan column and filter (ADM-087). */
  showActivityPlan?: boolean;
};

/** A tab hidden at least this long refetches when it is shown again (ADM-009 AC-5). */
export const REFETCH_AFTER_HIDDEN_MS = 30_000;

/**
 * Scoped patient list (SHR-001): chips, search, paging and the seven columns.
 * Scope is the server's; this component sends no clinic or care-team parameter.
 */
export default function PatientList({
  addHref,
  clinicLabel,
  detailsBase,
  pendingBase,
  showActivityPlan = false,
}: PatientListProps) {
  const { getUiLabel } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const chipParam = search.get("chip");
  const chip: PatientChip = PATIENT_CHIPS.includes(chipParam as PatientChip)
    ? (chipParam as PatientChip)
    : "all";

  const planParam = search.get("activity");
  const activityPlan: ActivityPlanFilter =
    showActivityPlan &&
    ACTIVITY_PLAN_FILTERS.includes(planParam as ActivityPlanFilter)
      ? (planParam as ActivityPlanFilter)
      : "all";

  const orderParam = search.get("order");
  const order: PatientOrder = PATIENT_ORDERS.includes(
    orderParam as PatientOrder,
  )
    ? (orderParam as PatientOrder)
    : "updated";

  const [data, setData] = useState<PatientListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState<number | null>(null);
  const latest = useRef(0);
  const last = useRef<ListParams | null>(null);

  const load = useCallback(
    async (params: ListParams) => {
      last.current = params;
      const ticket = ++latest.current;
      setLoading(true);
      try {
        const { data: result } = await apiRequest<PatientListData>(
          "/api/patients",
          {
            params: {
              chip,
              ...(activityPlan === "all" ? {} : { activityPlan }),
              ...(order === "updated" ? {} : { sort: order }),
              search: params.q || undefined,
              page: params.page,
              pageSize: params.size,
            },
          },
        );
        // An earlier, slower response never overwrites a later one (AC-13).
        if (ticket !== latest.current) return;
        setData(result);
        setPending(result.pending);
        setError(null);
      } catch (failure) {
        if (ticket !== latest.current) return;
        setData(null);
        setError(failure);
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [chip, activityPlan, order],
  );

  // Patients who sign up in the app show up without a manual refresh.
  useEffect(() => {
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
      hiddenAt = null;
      if (away >= REFETCH_AFTER_HIDDEN_MS && last.current)
        void load(last.current);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [load]);

  const onParamsChange = useCallback(
    (params: ListParams) => void load(params),
    [load],
  );

  const selectChip = (next: PatientChip) => {
    const query = new URLSearchParams(search.toString());
    if (next === "all") query.delete("chip");
    else query.set("chip", next);
    query.delete("page");
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const selectOrder = (next: PatientOrder) => {
    const query = new URLSearchParams(search.toString());
    if (next === "updated") query.delete("order");
    else query.set("order", next);
    query.delete("page");
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const selectPlan = (next: ActivityPlanFilter) => {
    const query = new URLSearchParams(search.toString());
    if (next === "all") query.delete("activity");
    else query.set("activity", next);
    query.delete("page");
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const planColumn: ListColumn<PatientRow>[] = showActivityPlan
    ? [
        {
          id: "activity",
          header: "ADMIN_PATIENTS_ACTIVITY_COLUMN",
          cell: (row) =>
            row.activityPlan ? (
              <span className="grid justify-items-start gap-0.5">
                <Badge variant={PLAN_BADGE[row.activityPlan.status]}>
                  {getUiLabel(PLAN_FILTER_LABEL[row.activityPlan.status])}
                </Badge>
                {row.activityPlan.daysLeft !== null ? (
                  <span className="text-xs text-muted-foreground">
                    {row.activityPlan.daysLeft === 1
                      ? getUiLabel("ADMIN_PATIENTS_ACTIVITY_DAYS_LEFT_ONE")
                      : getUiLabel("ADMIN_PATIENTS_ACTIVITY_DAYS_LEFT", {
                          days: row.activityPlan.daysLeft,
                        })}
                  </span>
                ) : null}
              </span>
            ) : (
              getUiLabel("PATIENT_VALUE_NONE_LABEL")
            ),
        },
      ]
    : [];

  /** "Persistent nausea · 3 days": the days are counted from the day the flag opened. */
  const flagText = (flag: NonNullable<PatientRow["flag"]>) => {
    const dayText = (days: number) =>
      days === 1
        ? getUiLabel("ENDO_FLAGS_DURATION_ONE_DAY")
        : getUiLabel("ENDO_FLAGS_DURATION_DAYS", { n: days });
    // The ERP counts the days of each reason (guide v5, W4).
    if (flag.entries?.length)
      return flag.entries
        .map((entry) =>
          entry.days > 0
            ? getUiLabel("ENDO_FLAGS_ENTRY_TEXT", {
                effect: entry.reason,
                duration: dayText(entry.days),
              })
            : entry.reason,
        )
        .join(", ");
    const reasons = flag.reasons.join(", ");
    const days = daysSince(flag.since, new Date());
    if (!days) return reasons;
    return getUiLabel("ENDO_FLAGS_ENTRY_TEXT", {
      effect: reasons,
      duration: dayText(days),
    });
  };

  const rowHref = (row: PatientRow) =>
    `${
      pendingBase && row.onboarding.status !== "COMPLETE"
        ? pendingBase
        : detailsBase
    }/${encodeURIComponent(row.id)}`;

  const columns: ListColumn<PatientRow>[] = [
    {
      id: "name",
      header: "PATIENT_LIST_COLUMN_NAME",
      cell: (row) => (
        <Link
          aria-label={getUiLabel("PATIENT_LIST_ROW_OPEN_ARIA", {
            name: row.name,
          })}
          className="grid font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          href={rowHref(row)}
        >
          {row.name}
          <span className="text-xs font-normal text-muted-foreground">
            {row.id}
          </span>
        </Link>
      ),
    },
    {
      id: "onboarding",
      header: "PATIENT_LIST_COLUMN_ONBOARDING",
      cell: (row) => {
        const result = {
          status: row.onboarding.status,
          done: row.onboarding.done,
          tone:
            row.onboarding.status === "COMPLETE"
              ? ("success" as const)
              : row.onboarding.status === "PENDING_CLINIC"
                ? ("warning" as const)
                : ("neutral" as const),
        };
        return (
          <Badge variant={ONBOARDING_TONE[result.tone]}>
            {onboardingBadgeText(result, getUiLabel)}
          </Badge>
        );
      },
    },
    {
      id: "score",
      header: "PATIENT_LIST_COLUMN_SCORE",
      cell: (row) =>
        // Shown once the patient has finished their steps (pending clinic or complete). The ERP's
        // `sections_done` can read 4 for a complete record, so the status decides, not the count.
        row.score && row.onboarding.status !== "AWAITING_PATIENT" ? (
          <Badge variant={BAND_VARIANT[BAND_TONE[row.score.band]]}>
            {formatScore(row.score.percent, true, getUiLabel)}
          </Badge>
        ) : (
          getUiLabel("PATIENT_VALUE_NONE_LABEL")
        ),
    },
    {
      id: "status",
      header: "PATIENT_LIST_COLUMN_STATUS",
      cell: (row) => (
        <Badge variant={row.active ? "success" : "neutral"}>
          {getUiLabel(
            row.active
              ? "PATIENT_STATUS_ACTIVE_BADGE"
              : "PATIENT_STATUS_INACTIVE_BADGE",
          )}
        </Badge>
      ),
    },
    {
      id: "next",
      header: "PATIENT_LIST_COLUMN_NEXT_VISIT",
      cell: (row) =>
        formatNextVisit(
          row.nextVisit && {
            at: row.nextVisit.startsAt,
            mode: /^online$/i.test(row.nextVisit.mode ?? "")
              ? "online"
              : "in_person",
          },
          getUiLabel,
        ),
    },
    {
      // The open wellbeing flag (reasons), or a dash when there is none.
      id: "flag",
      header: "PATIENT_LIST_COLUMN_FLAG",
      cell: (row) =>
        row.flag ? (
          <Badge
            title={getUiLabel("PATIENT_LIST_FLAG_SINCE_LABEL", {
              date: row.flag.since,
            })}
            variant="destructive"
          >
            {flagText(row.flag)}
          </Badge>
        ) : (
          getUiLabel("PATIENT_VALUE_NONE_LABEL")
        ),
    },
    ...planColumn,
  ];

  const pendingText =
    pending === null
      ? ""
      : pending === 1
        ? getUiLabel("PATIENT_LIST_PENDING_COUNT_ONE_LABEL")
        : getUiLabel("PATIENT_LIST_PENDING_COUNT_LABEL", { count: pending });

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">
            {getUiLabel("PATIENT_LIST_TITLE")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {getUiLabel("PATIENT_LIST_SUBTITLE", {
              clinic: clinicLabel,
              pending: pendingText,
            })}
          </p>
        </div>
        {addHref ? (
          <LabelButton
            labelKey="ADMIN_PATIENTS_ADD_BUTTON"
            onClick={() => router.push(addHref)}
          />
        ) : null}
      </header>
      <ListScreen
        columns={columns}
        emptyKey="PATIENT_LIST_EMPTY"
        error={error}
        footerContext={clinicLabel}
        getId={(row) => row.id}
        getName={(row) => row.name}
        getRowId={(row) => row.id}
        loading={loading}
        onParamsChange={onParamsChange}
        onRowClick={(row) => router.push(rowHref(row))}
        onRetry={() => last.current && void load(last.current)}
        rows={data?.rows ?? []}
        toolbar={
          <div className="flex flex-wrap items-center gap-3">
            <div
              aria-label={getUiLabel("PATIENT_LIST_FILTERS_ARIA")}
              className="flex flex-wrap gap-2"
              role="radiogroup"
            >
              {PATIENT_CHIPS.map((id) => (
                <button
                  aria-checked={chip === id}
                  className={cn(
                    "min-h-8 rounded-full border px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    chip === id
                      ? "border-transparent bg-primary text-primary-foreground"
                      : "bg-card hover:bg-muted",
                  )}
                  key={id}
                  onClick={() => selectChip(id)}
                  role="radio"
                  type="button"
                >
                  {getUiLabel(CHIP_LABEL[id])}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              {getUiLabel("PATIENT_LIST_SORT_LABEL")}
              <Select
                className="h-8 w-auto py-0"
                onChange={(e) => selectOrder(e.target.value as PatientOrder)}
                value={order}
              >
                {PATIENT_ORDERS.map((id) => (
                  <option key={id} value={id}>
                    {getUiLabel(ORDER_LABEL[id])}
                  </option>
                ))}
              </Select>
            </label>
            {showActivityPlan ? (
              <label className="flex items-center gap-2 text-sm">
                {getUiLabel("ADMIN_PATIENTS_ACTIVITY_FILTER_LABEL")}
                <Select
                  className="h-8 w-auto py-0"
                  onChange={(e) =>
                    selectPlan(e.target.value as ActivityPlanFilter)
                  }
                  value={activityPlan}
                >
                  {ACTIVITY_PLAN_FILTERS.map((id) => (
                    <option key={id} value={id}>
                      {getUiLabel(PLAN_FILTER_LABEL[id])}
                    </option>
                  ))}
                </Select>
              </label>
            ) : null}
          </div>
        }
        total={data?.total ?? 0}
      />
    </div>
  );
}
