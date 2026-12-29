"use client";

import Link from "@/components/ui/app-link";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatWhen } from "@/lib/appointments";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { ListParams } from "@/lib/list-state";
import {
  isOpen,
  type PlanStatus,
  type RequestFilter,
  type RequestStatus,
  type SessionRequest,
  type SessionRequestList,
} from "@/lib/session-requests";
import { refusalText } from "@/components/appointments/refusal";
import TrainerRequestActions from "@/components/callbacks/trainer-request-actions";
import { useClinicContext } from "@/components/shell/clinic-context";
import Badge from "@/components/ui/badge";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import Select from "@/components/ui/select";
import type { PlainUiLabelKey } from "@/types";

const STATUS_LABEL: Record<RequestStatus, PlainUiLabelKey> = {
  New: "ADMIN_TRAINER_REQUESTS_STATUS_NEW",
  Contacted: "ADMIN_TRAINER_REQUESTS_STATUS_CONTACTED",
  "Session booked": "ADMIN_TRAINER_REQUESTS_STATUS_BOOKED",
  Closed: "ADMIN_TRAINER_REQUESTS_STATUS_CLOSED",
};
const PLAN_LABEL: Record<PlanStatus, PlainUiLabelKey> = {
  Active: "ADMIN_TRAINER_REQUESTS_PLAN_ACTIVE",
  "Ending soon": "ADMIN_TRAINER_REQUESTS_PLAN_ENDING",
  Finished: "ADMIN_TRAINER_REQUESTS_PLAN_FINISHED",
  "No plan": "ADMIN_TRAINER_REQUESTS_PLAN_NONE",
};
const FILTERS: [RequestFilter, PlainUiLabelKey][] = [
  ["pending", "ADMIN_TRAINER_REQUESTS_FILTER_OPEN"],
  ["New", "ADMIN_TRAINER_REQUESTS_STATUS_NEW"],
  ["Contacted", "ADMIN_TRAINER_REQUESTS_STATUS_CONTACTED"],
  ["Session booked", "ADMIN_TRAINER_REQUESTS_STATUS_BOOKED"],
  ["Closed", "ADMIN_TRAINER_REQUESTS_STATUS_CLOSED"],
];

/**
 * Personal trainer session requests (ADM-088, ADM-089): what patients asked for with "Book a
 * personal trainer session" in the app. The ERP lists them (newest first, the user's clinics)
 * and owns every status change; a row is replaced only by the ERP's answer.
 */
export default function TrainerRequests() {
  const { getUiLabel: t } = useUiLabels();
  const { clinicId } = useClinicContext();
  const [filter, setFilter] = useState<RequestFilter>("pending");
  const [data, setData] = useState<SessionRequestList | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const latest = useRef(0);
  const last = useRef<ListParams>({
    q: "",
    sort: "requested",
    dir: "desc",
    size: 20,
    page: 1,
  });

  const load = useCallback(
    async (params: ListParams, status: RequestFilter) => {
      last.current = params;
      const ticket = ++latest.current;
      setLoading(true);
      try {
        const { data: result } = await apiRequest<SessionRequestList>(
          "/api/session-requests",
          {
            params: {
              status,
              clinic: clinicId ?? undefined,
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
    [clinicId],
  );
  const reload = () => void load(last.current, filter);
  // Stable, so the list only asks again when its own page or size changes.
  const filterNow = useRef(filter);
  useEffect(() => {
    filterNow.current = filter;
  }, [filter]);
  const onParams = useCallback(
    (params: ListParams) => void load(params, filterNow.current),
    [load],
  );

  const columns: ListColumn<SessionRequest>[] = [
    {
      id: "patient",
      header: "ADMIN_TRAINER_REQUESTS_COLUMN_PATIENT",
      cell: (r) => (
        <span className="grid">
          <Link
            className="font-medium underline-offset-2 hover:underline"
            href={`/patients/${encodeURIComponent(r.patientId)}?tab=activity`}
          >
            {r.patientName}
          </Link>
          <span className="text-xs text-muted-foreground">{r.patientId}</span>
        </span>
      ),
    },
    {
      id: "clinic",
      header: "ADMIN_TRAINER_REQUESTS_COLUMN_CLINIC",
      cell: (r) => r.clinicName ?? r.clinic,
    },
    {
      id: "trainer",
      header: "ADMIN_TRAINER_REQUESTS_COLUMN_TRAINER",
      cell: (r) => r.trainer ?? t("PATIENT_VALUE_NONE_LABEL"),
    },
    {
      id: "plan",
      header: "ADMIN_TRAINER_REQUESTS_COLUMN_PLAN",
      cell: (r) => t(PLAN_LABEL[r.planStatus]),
    },
    {
      id: "requested",
      header: "ADMIN_TRAINER_REQUESTS_COLUMN_REQUESTED",
      cell: (r) => formatWhen(r.requestedAt),
    },
    {
      id: "status",
      header: "ADMIN_TRAINER_REQUESTS_COLUMN_STATUS",
      cell: (r) => (
        <Badge variant={r.status === "New" ? "info" : "neutral"}>
          {t(STATUS_LABEL[r.status])}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "ADMIN_TRAINER_REQUESTS_COLUMN_ACTIONS",
      cell: (r) =>
        isOpen(r) ? (
          <TrainerRequestActions
            onChanged={(next) => {
              setNotice(null);
              setData((d) =>
                d
                  ? {
                      ...d,
                      rows:
                        filter === "pending" && !isOpen(next)
                          ? d.rows.filter((x) => x.id !== next.id)
                          : d.rows.map((x) => (x.id === next.id ? next : x)),
                    }
                  : d,
              );
            }}
            onRefused={(failure) => {
              setNotice(refusalText(failure, t) ?? t(errorToLabelKey(failure)));
              reload();
            }}
            request={r}
          />
        ) : null,
    },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">
          {t("ADMIN_TRAINER_REQUESTS_TITLE")}
          {data ? ` (${data.newCount})` : ""}
        </h1>
        <label className="flex items-center gap-2 text-sm">
          {t("ADMIN_TRAINER_REQUESTS_FILTER_LABEL")}
          <Select
            onChange={(e) => {
              const next = e.target.value as RequestFilter;
              setFilter(next);
              void load({ ...last.current, page: 1 }, next);
            }}
            value={filter}
          >
            {FILTERS.map(([value, label]) => (
              <option key={value} value={value}>
                {t(label)}
              </option>
            ))}
          </Select>
        </label>
      </div>
      {notice ? (
        <p className="text-sm text-destructive" role="alert">
          {notice}
        </p>
      ) : null}
      <ListScreen
        columns={columns}
        emptyKey="ADMIN_TRAINER_REQUESTS_EMPTY"
        error={error}
        getId={(r) => r.id}
        getName={(r) => r.patientName}
        getRowId={(r) => r.id}
        hideSearch
        loading={loading}
        onParamsChange={onParams}
        onRetry={reload}
        rows={data?.rows ?? []}
        total={data?.total ?? 0}
      />
    </div>
  );
}
