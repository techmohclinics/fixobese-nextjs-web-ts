"use client";

import Link from "@/components/ui/app-link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import type { ListParams } from "@/lib/list-state";
import {
  PLAN_FILTERS,
  barState,
  formatSiteTime,
  shortDate,
  weekdayOf,
  type BarState,
  type PlanFilter,
  type TrainerPatientList,
  type TrainerPatientRow,
} from "@/lib/trainer/patients";
import type { PlanStatus } from "@/lib/trainer/today";
import { cn } from "@/lib/utils";
import Badge from "@/components/ui/badge";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import Select from "@/components/ui/select";

const STATUS = {
  ACTIVE: { key: "TRAINER_PLAN_STATUS_ACTIVE", variant: "success" },
  ENDING_SOON: { key: "TRAINER_PLAN_STATUS_ENDING_SOON", variant: "warning" },
  FINISHED: { key: "TRAINER_PLAN_STATUS_FINISHED", variant: "neutral" },
  NONE: { key: "TRAINER_PLAN_STATUS_NONE", variant: "destructive" },
} as const satisfies Record<PlanStatus, { key: string; variant: string }>;
const FILTER_LABEL = {
  all: "TRAINER_PATIENTS_FILTER_ALL",
  active: "TRAINER_PLAN_STATUS_ACTIVE",
  ending_soon: "TRAINER_PLAN_STATUS_ENDING_SOON",
  finished: "TRAINER_PLAN_STATUS_FINISHED",
  no_plan: "TRAINER_PLAN_STATUS_NONE",
} as const satisfies Record<PlanFilter, string>;
const BAR_LABEL = {
  DONE: "TRAINER_PATIENTS_BAR_DONE",
  PARTLY: "TRAINER_PATIENTS_BAR_PARTLY",
  NOT_DONE: "TRAINER_PATIENTS_BAR_NOT_DONE",
  REST: "TRAINER_PATIENTS_BAR_REST",
} as const satisfies Record<BarState, string>;
const BAR_STYLE: Record<BarState, string> = {
  DONE: "bg-success",
  PARTLY: "bg-warning",
  NOT_DONE: "bg-destructive",
  REST: "bg-border",
};
const link =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-8";

/**
 * My patients for the Personal trainer (TRN-006): the patients assigned to this trainer with
 * the running plan and week, seven bars for the last 7 days (rest days drawn as a neutral
 * placeholder and left out of the percentage), the last time an exercise was marked, and the
 * plan status. The ERP searches (name, mobile, patient ID), filters by plan status and pages;
 * the filter and the search are kept in the address. "Session this week" is not built in the ERP.
 */
export default function TrainerPatients() {
  const { getUiLabel } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const planParam = search.get("plan");
  const plan: PlanFilter = PLAN_FILTERS.includes(planParam as PlanFilter)
    ? (planParam as PlanFilter)
    : "all";
  const [data, setData] = useState<TrainerPatientList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const latest = useRef(0);
  const last = useRef<ListParams | null>(null);

  const load = useCallback(
    async (params: ListParams) => {
      last.current = params;
      const ticket = ++latest.current;
      setLoading(true);
      try {
        const { data: result } = await apiRequest<TrainerPatientList>(
          "/api/trainer/patients",
          {
            params: {
              planStatus: plan,
              ...(params.q ? { search: params.q } : {}),
              page: params.page,
              pageSize: params.size,
            },
          },
        );
        if (ticket !== latest.current) return;
        setData(result);
        setError(null);
      } catch (failure) {
        if (ticket !== latest.current) return;
        setData(null);
        setError(failure);
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [plan],
  );

  const selectPlan = (next: PlanFilter) => {
    const query = new URLSearchParams(search.toString());
    if (next === "all") query.delete("plan");
    else query.set("plan", next);
    query.delete("page");
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const filtered = plan !== "all" || search.get("q");

  const patientName = (r: TrainerPatientRow) =>
    r.name ?? getUiLabel("TRAINER_TODAY_NO_NAME");

  const columns: ListColumn<TrainerPatientRow>[] = [
    {
      id: "patient",
      header: "TRAINER_PATIENTS_COLUMN_PATIENT",
      cell: (r) => (
        <span className="grid gap-0.5">
          <span className="font-medium">{patientName(r)}</span>
          <span className="text-xs text-muted-foreground">
            {r.age !== null && r.sex
              ? getUiLabel("TRAINER_PATIENTS_PATIENT_META", {
                  age: r.age,
                  gender: r.sex,
                  patientId: r.patientId,
                })
              : getUiLabel("TRAINER_PATIENTS_PATIENT_META_ID_ONLY", {
                  patientId: r.patientId,
                })}
          </span>
        </span>
      ),
    },
    {
      id: "plan",
      header: "TRAINER_PATIENTS_COLUMN_CURRENT_PLAN",
      cell: (r) =>
        r.plan ? (
          <span className="flex flex-wrap items-center gap-1">
            {getUiLabel("TRAINER_PATIENTS_PLAN_CELL", {
              plan: r.plan.name ?? getUiLabel("TRAINER_PATIENTS_PLAN_UNNAMED"),
              start: shortDate(r.plan.startDate),
              end: shortDate(r.plan.endDate),
            })}
            {r.hasDraft ? (
              <Badge variant="outline">
                {getUiLabel("TRAINER_PATIENTS_DRAFT_CHIP")}
              </Badge>
            ) : null}
          </span>
        ) : r.hasDraft ? (
          getUiLabel("TRAINER_PATIENTS_DRAFT_PLAN_CELL")
        ) : (
          getUiLabel("TRAINER_PLAN_STATUS_NONE")
        ),
    },
    {
      id: "week",
      header: "TRAINER_PATIENTS_COLUMN_WEEK",
      cell: (r) =>
        r.plan
          ? getUiLabel("TRAINER_PATIENTS_WEEK_CELL", {
              week: r.plan.week,
              total: r.plan.weeks,
            })
          : getUiLabel("TRAINER_TODAY_NO_FOCUS"),
    },
    {
      id: "last7",
      header: "TRAINER_PATIENTS_COLUMN_LAST7",
      cell: (r) => (
        <span className="flex items-center gap-2">
          <span
            aria-label={
              r.last7.percent === null
                ? getUiLabel("TRAINER_PATIENTS_LAST7_NONE_ARIA")
                : getUiLabel("TRAINER_PATIENTS_LAST7_ARIA", {
                    percent: r.last7.percent,
                  })
            }
            className="flex h-6 items-end gap-0.5"
            role="img"
          >
            {r.last7.days.map((d) => {
              const state = barState(d);
              return (
                <span
                  aria-hidden="true"
                  className={cn("w-1.5 rounded-sm", BAR_STYLE[state])}
                  key={d.date}
                  style={{
                    height:
                      state === "REST"
                        ? "30%"
                        : `${Math.max(d.percent ?? 0, 8)}%`,
                  }}
                  title={getUiLabel("TRAINER_PATIENTS_DAY_BAR_ARIA", {
                    day: weekdayOf(d.date),
                    state: getUiLabel(BAR_LABEL[state]),
                  })}
                />
              );
            })}
          </span>
          <span className="text-sm">
            {r.last7.percent === null
              ? getUiLabel("TRAINER_TODAY_NO_FOCUS")
              : getUiLabel("TRAINER_PATIENTS_LAST7_TEXT", {
                  percent: r.last7.percent,
                })}
          </span>
        </span>
      ),
    },
    {
      id: "activity",
      header: "TRAINER_PATIENTS_COLUMN_LAST_ACTIVITY",
      cell: (r) => {
        const when = r.lastActivity ? formatSiteTime(r.lastActivity) : null;
        return when
          ? getUiLabel("TRAINER_PATIENTS_ACTIVITY_CELL", when)
          : getUiLabel("TRAINER_TODAY_NO_FOCUS");
      },
    },
    {
      id: "status",
      header: "TRAINER_PATIENTS_COLUMN_STATUS",
      cell: (r) => (
        <Badge variant={STATUS[r.status].variant}>
          {getUiLabel(STATUS[r.status].key)}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "TRAINER_PATIENTS_COLUMN_ACTIONS",
      cell: (r) => (
        <span
          className="flex flex-wrap gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <Link
            aria-label={getUiLabel("TRAINER_PATIENTS_ACTION_OPEN_ARIA", {
              patient: patientName(r),
            })}
            className={cn(link, "border-border hover:border-primary")}
            href={`/patients/${encodeURIComponent(r.patientId)}`}
          >
            {getUiLabel("TRAINER_PATIENTS_ACTION_OPEN")}
          </Link>
          {r.canCreatePlan ? (
            <Link
              aria-label={getUiLabel(
                "TRAINER_PATIENTS_ACTION_CREATE_PLAN_ARIA",
                { patient: patientName(r) },
              )}
              className={cn(
                link,
                "border-primary text-primary hover:border-primary-hover",
              )}
              href={`/patients/${encodeURIComponent(r.patientId)}/plan`}
            >
              {getUiLabel("TRAINER_PATIENTS_ACTION_CREATE_PLAN")}
            </Link>
          ) : null}
        </span>
      ),
    },
  ];

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("TRAINER_PATIENTS_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel("TRAINER_PATIENTS_SUBTITLE")}
        </p>
      </header>
      <ListScreen
        columns={columns}
        emptyKey={
          filtered ? "TRAINER_PATIENTS_NO_MATCH" : "TRAINER_PATIENTS_EMPTY"
        }
        error={error}
        getId={(r) => r.patientId}
        getName={(r) => r.name ?? r.patientId}
        getRowId={(r) => r.patientId}
        loading={loading}
        onParamsChange={(params) => void load(params)}
        onRetry={() => last.current && void load(last.current)}
        onRowClick={(r) =>
          router.push(`/patients/${encodeURIComponent(r.patientId)}`)
        }
        rows={data?.rows ?? []}
        toolbar={
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              {getUiLabel("TRAINER_PATIENTS_FILTER_PLAN_STATUS_LABEL")}
              <Select
                className="h-8 w-auto py-0"
                onChange={(e) => selectPlan(e.target.value as PlanFilter)}
                value={plan}
              >
                {PLAN_FILTERS.map((id) => (
                  <option key={id} value={id}>
                    {getUiLabel(FILTER_LABEL[id])}
                  </option>
                ))}
              </Select>
            </label>
            {filtered ? (
              <LabelButton
                labelKey="TRAINER_PATIENTS_CLEAR_FILTERS"
                onClick={() => router.push(pathname, { scroll: false })}
                variant="outline"
              />
            ) : null}
          </div>
        }
        total={data?.total ?? 0}
      />
    </div>
  );
}
