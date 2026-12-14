"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  BAND_TONE,
  PATIENT_CHIPS,
  formatNextVisit,
  formatScore,
  onboardingBadgeText,
  type PatientChip,
  type PatientList as PatientListData,
  type PatientRow,
} from "@/lib/patient";
import type { ListParams } from "@/lib/list-state";
import { cn } from "@/lib/utils";
import Badge from "@/components/ui/badge";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";

const CHIP_LABEL = {
  all: "PATIENT_LIST_FILTER_ALL_CHIP",
  pending: "PATIENT_LIST_FILTER_ONBOARDING_PENDING_CHIP",
  complete: "PATIENT_LIST_FILTER_ONBOARDING_COMPLETE_CHIP",
  active: "PATIENT_LIST_FILTER_ACTIVE_CHIP",
  inactive: "PATIENT_LIST_FILTER_INACTIVE_CHIP",
  flagged: "PATIENT_LIST_FILTER_FLAGGED_CHIP",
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
};

/**
 * Scoped patient list (SHR-001): chips, search, paging and the seven columns.
 * Scope is the server's; this component sends no clinic or care-team parameter.
 */
export default function PatientList({
  clinicLabel,
  detailsBase,
}: PatientListProps) {
  const { getUiLabel } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const chipParam = search.get("chip");
  const chip: PatientChip = PATIENT_CHIPS.includes(chipParam as PatientChip)
    ? (chipParam as PatientChip)
    : "all";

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
    [chip],
  );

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
          href={`${detailsBase}/${encodeURIComponent(row.id)}`}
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
        row.score && row.onboarding.done === 5 ? (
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
            mode: row.nextVisit.mode === "Online" ? "online" : "in_person",
          },
          getUiLabel,
        ),
    },
    {
      // The ERP sends no flag text yet (always null): shown as "—" until it does.
      id: "flag",
      header: "PATIENT_LIST_COLUMN_FLAG",
      cell: () => getUiLabel("PATIENT_VALUE_NONE_LABEL"),
    },
  ];

  const pendingText =
    pending === null
      ? ""
      : pending === 1
        ? getUiLabel("PATIENT_LIST_PENDING_COUNT_ONE_LABEL")
        : getUiLabel("PATIENT_LIST_PENDING_COUNT_LABEL", { count: pending });

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("PATIENT_LIST_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel("PATIENT_LIST_SUBTITLE", {
            clinic: clinicLabel,
            pending: pendingText,
          })}
        </p>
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
        onRetry={() => last.current && void load(last.current)}
        rows={data?.rows ?? []}
        toolbar={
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
        }
        total={data?.total ?? 0}
      />
    </div>
  );
}
