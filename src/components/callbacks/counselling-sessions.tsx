"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatWhen } from "@/lib/appointments";
import {
  CALLBACK_STATUSES,
  OPEN_STATUSES,
  type Callback,
  type CallbackList,
} from "@/lib/callbacks";
import type { ListParams } from "@/lib/list-state";
import type { PlainUiLabelKey } from "@/types";
import AfterCounsellingCard from "@/components/callbacks/after-counselling-card";
import AddCallbackDialog from "@/components/callbacks/add-callback-dialog";
import LogCallDialog from "@/components/callbacks/log-call-dialog";
import { useClinicContext } from "@/components/shell/clinic-context";
import Badge from "@/components/ui/badge";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import Select from "@/components/ui/select";

const STATUS_LABEL: Record<string, PlainUiLabelKey> = {
  New: "ADMIN_CALLBACKS_STATUS_NEW",
  Called: "ADMIN_CALLBACKS_STATUS_CALLED",
  "Call later": "ADMIN_CALLBACKS_STATUS_CALL_LATER",
  "Not reachable": "ADMIN_CALLBACKS_STATUS_NOT_REACHABLE",
  "Session booked": "ADMIN_CALLBACKS_STATUS_SESSION_BOOKED",
  Closed: "ADMIN_CALLBACKS_STATUS_CLOSED",
};
const STATUS_VARIANT: Record<
  string,
  "info" | "success" | "warning" | "neutral"
> = {
  New: "info",
  Called: "success",
  "Call later": "warning",
  "Not reachable": "warning",
  "Session booked": "success",
  Closed: "neutral",
};
const SOURCE_LABEL: Record<string, PlainUiLabelKey> = {
  "App call-back": "ADMIN_CALLBACKS_SOURCE_APP",
  WhatsApp: "ADMIN_CALLBACKS_SOURCE_WHATSAPP",
  "Phone call": "ADMIN_CALLBACKS_SOURCE_PHONE",
};
const HELP_LABEL: Record<string, PlainUiLabelKey> = {
  "Weight loss": "ADMIN_CALLBACK_HELP_WEIGHT",
  "Diabetes / metabolic": "ADMIN_CALLBACK_HELP_DIABETES",
  "PCOS / hormones": "ADMIN_CALLBACK_HELP_PCOS",
  "Not sure yet": "ADMIN_CALLBACK_HELP_NOT_SURE",
};
const TIME_LABEL: Record<string, PlainUiLabelKey> = {
  Morning: "ADMIN_CALLBACK_TIME_MORNING",
  Afternoon: "ADMIN_CALLBACK_TIME_AFTERNOON",
  Evening: "ADMIN_CALLBACK_TIME_EVENING",
};

type Clinic = { id: string; name: string };

/**
 * Counselling sessions (ADM-066 to ADM-068): the call-back requests of the user's clinics,
 * newest first, with a status filter, the count of new ones, Add request and Log call. The
 * ERP gives no total, so paging goes on while a page comes back full. Book session waits for
 * ADM-069 (the ERP has no practitioner or appointment-type lists yet).
 */
export default function CounsellingSessions({
  canBook = false,
}: {
  /** `appointment.book`: shows the After the counselling session card (ADM-070). */
  canBook?: boolean;
}) {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const { clinicId } = useClinicContext();
  const statusParam = search.get("status");
  const status = (CALLBACK_STATUSES as readonly string[]).includes(
    statusParam ?? "",
  )
    ? statusParam
    : "all";

  const [data, setData] = useState<CallbackList | null>(null);
  const [newCount, setNewCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [adding, setAdding] = useState(false);
  const [logging, setLogging] = useState<Callback | null>(null);
  const latest = useRef(0);
  const last = useRef<ListParams | null>(null);

  useEffect(() => {
    let live = true;
    apiRequest<{ clinics: Clinic[] }>("/api/patients/clinics")
      .then(({ data: r }) => live && setClinics(r.clinics))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  const clinicName = (id: string) =>
    clinics.find((c) => c.id === id)?.name ?? id;

  const load = useCallback(
    async (params: ListParams) => {
      last.current = params;
      const ticket = ++latest.current;
      setLoading(true);
      try {
        const { data: result } = await apiRequest<CallbackList>(
          "/api/callbacks",
          {
            params: {
              status: status === "all" ? undefined : status,
              clinic: clinicId ?? undefined,
              page: params.page,
              pageSize: params.size,
            },
          },
        );
        if (ticket !== latest.current) return;
        setData(result);
        setNewCount(result.newCount);
        setError(null);
      } catch (failure) {
        if (ticket !== latest.current) return;
        setData(null);
        setError(failure);
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [status, clinicId],
  );
  const onParamsChange = useCallback(
    (params: ListParams) => void load(params),
    [load],
  );
  const reload = () => last.current && void load(last.current);

  const setStatus = (value: string) => {
    const query = new URLSearchParams(search.toString());
    if (value === "all") query.delete("status");
    else query.set("status", value);
    query.delete("page");
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const columns: ListColumn<Callback>[] = [
    {
      id: "patient",
      header: "ADMIN_CALLBACKS_COLUMN_PATIENT",
      cell: (r) => (
        <span className="grid">
          <span className="font-medium">{r.name}</span>
          <span className="text-xs text-muted-foreground">{r.mobile}</span>
          <span className="text-xs text-muted-foreground">
            {formatWhen(r.receivedAt)}
          </span>
          {r.note ? <span className="text-xs">{r.note}</span> : null}
        </span>
      ),
    },
    {
      id: "clinic",
      header: "ADMIN_CALLBACKS_COLUMN_CLINIC",
      cell: (r) => clinicName(r.clinic),
    },
    {
      id: "help",
      header: "ADMIN_CALLBACKS_COLUMN_HELP_WITH",
      cell: (r) =>
        r.helpWith
          ? HELP_LABEL[r.helpWith]
            ? t(HELP_LABEL[r.helpWith])
            : r.helpWith
          : t("PATIENT_VALUE_NONE_LABEL"),
    },
    {
      id: "time",
      header: "ADMIN_CALLBACKS_COLUMN_BEST_TIME",
      cell: (r) =>
        r.bestTime
          ? TIME_LABEL[r.bestTime]
            ? t(TIME_LABEL[r.bestTime])
            : r.bestTime
          : t("PATIENT_VALUE_NONE_LABEL"),
    },
    {
      id: "source",
      header: "ADMIN_CALLBACKS_COLUMN_SOURCE",
      cell: (r) =>
        SOURCE_LABEL[r.source] ? t(SOURCE_LABEL[r.source]) : r.source,
    },
    {
      id: "status",
      header: "ADMIN_CALLBACKS_COLUMN_STATUS",
      cell: (r) => (
        <span className="grid justify-items-start gap-1">
          <Badge variant={STATUS_VARIANT[r.status] ?? "neutral"}>
            {STATUS_LABEL[r.status] ? t(STATUS_LABEL[r.status]) : r.status}
          </Badge>
          {r.calls > 0 ? (
            <span className="text-xs text-muted-foreground">
              {t("ADMIN_CALLBACKS_CALLS_COUNT", { count: r.calls })}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "actions",
      header: "ADMIN_CALLBACKS_COLUMN_ACTIONS",
      cell: (r) =>
        OPEN_STATUSES.includes(r.status) ? (
          <LabelButton
            aria-label={`${t("ADMIN_CALLBACKS_LOG_CALL_BUTTON")} ${r.name}`}
            labelKey="ADMIN_CALLBACKS_LOG_CALL_BUTTON"
            onClick={() => setLogging(r)}
            type="button"
            variant="outline"
          />
        ) : null,
    },
  ];

  // No total from the ERP: a full page means there may be a next one.
  const size = data?.pageSize ?? 20;
  const page = data?.page ?? 1;
  const rows = data?.items ?? [];
  const total = (page - 1) * size + rows.length + (rows.length >= size ? 1 : 0);

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {t("ADMIN_CALLBACKS_TITLE")}
          </h1>
          <h2 className="text-base font-medium text-muted-foreground">
            {t("ADMIN_CALLBACKS_TABLE_TITLE")}
            {newCount !== null && newCount > 0
              ? ` · ${t("ADMIN_CALLBACKS_NEW_COUNT", { count: newCount })}`
              : ""}
          </h2>
        </div>
        <LabelButton
          labelKey="ADMIN_CALLBACK_ADD_BUTTON"
          onClick={() => setAdding(true)}
          type="button"
        />
      </header>
      <ListScreen
        columns={columns}
        defaultSort={{ id: "received", dir: "desc" }}
        emptyKey="ADMIN_CALLBACKS_EMPTY"
        error={error}
        getId={(r) => r.id}
        getName={(r) => r.name}
        getRowId={(r) => r.id}
        hideSearch
        loading={loading}
        onParamsChange={onParamsChange}
        onRetry={reload}
        rows={rows}
        toolbar={
          <label className="flex items-center gap-2 text-sm">
            {t("ADMIN_CALLBACKS_STATUS_FILTER_LABEL")}
            <Select
              className="w-52"
              onChange={(e) => setStatus(e.target.value)}
              value={status ?? "all"}
            >
              <option value="all">{t("ADMIN_CALLBACKS_STATUS_ALL")}</option>
              {CALLBACK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(STATUS_LABEL[s])}
                </option>
              ))}
            </Select>
          </label>
        }
        total={total}
      />
      {adding ? (
        <AddCallbackDialog
          clinics={clinics}
          defaultClinic={clinicId}
          onClose={() => setAdding(false)}
          onDone={() => {
            setAdding(false);
            reload();
          }}
        />
      ) : null}
      {canBook ? <AfterCounsellingCard /> : null}
      {logging ? (
        <LogCallDialog
          callback={logging}
          onClose={() => setLogging(null)}
          onDone={() => {
            setLogging(null);
            reload();
          }}
          onRefused={reload}
        />
      ) : null}
    </div>
  );
}
