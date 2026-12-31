"use client";

import { serviceKey } from "@/lib/service-key";
import { useCallback, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  APPT_SERVICES,
  APPT_TABS,
  clockTime,
  formatWhen,
  untilStart,
  type ApptList,
  type ApptRow,
  type ApptService,
  type ApptTab,
} from "@/lib/appointments";
import type { ListParams } from "@/lib/list-state";
import type { PlainUiLabelKey } from "@/types";
import { cn } from "@/lib/utils";
import { useBookingFollowUp } from "@/components/appointments/booking-follow-up";
import AppointmentDetailsDialog from "@/components/appointments/appointment-details-dialog";
import DayView from "@/components/appointments/day-view";
import BookAppointmentDialog from "@/components/appointments/book-appointment-dialog";
import { useClinicContext } from "@/components/shell/clinic-context";
import Badge from "@/components/ui/badge";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import Select from "@/components/ui/select";

const TAB_LABEL: Record<ApptTab, PlainUiLabelKey> = {
  upcoming: "ADMIN_APPOINTMENTS_TAB_UPCOMING",
  today: "ADMIN_APPOINTMENTS_TAB_TODAY",
  past: "ADMIN_APPOINTMENTS_TAB_PAST",
  cancelled: "ADMIN_APPOINTMENTS_TAB_CANCELLED",
};
const SERVICE_LABEL: Record<ApptService, PlainUiLabelKey> = {
  all: "ADMIN_APPOINTMENTS_SERVICE_ALL",
  endocrinologist: "COMMON_ROLE_ENDOCRINOLOGIST",
  dietitian: "ADMIN_APPOINTMENTS_SERVICE_NUTRITIONIST",
  gym_trainer: "ADMIN_APPOINTMENTS_SERVICE_TRAINER",
  counselling: "ADMIN_APPOINTMENTS_SERVICE_COUNSELLING",
};
const STATUS_LABEL: Record<string, PlainUiLabelKey> = {
  Booked: "ADMIN_APPOINTMENTS_STATUS_BOOKED",
  Moved: "ADMIN_APPOINTMENTS_STATUS_MOVED",
  "Awaiting Outcome": "ADMIN_APPOINTMENTS_STATUS_AWAITING",
  Completed: "ADMIN_APPOINTMENTS_STATUS_COMPLETED",
  "Didn't Attend": "ADMIN_APPOINTMENTS_STATUS_DID_NOT_ATTEND",
  Cancelled: "ADMIN_APPOINTMENTS_STATUS_CANCELLED",
};
const STATUS_VARIANT: Record<
  string,
  "info" | "success" | "warning" | "destructive" | "neutral"
> = {
  Booked: "info",
  Moved: "info",
  "Awaiting Outcome": "warning",
  Completed: "success",
  "Didn't Attend": "destructive",
  Cancelled: "neutral",
};
const PROVIDER_NAME = {
  google_meet: "Google Meet",
  zoom: "Zoom",
  other: "Online",
};

/**
 * Appointments (ADM-051, ADM-052): tabs with counts, a service filter, server paging and
 * the row cells. The clinic is the one chosen in the sidebar (all clinics when none), and
 * the ERP limits the visits to what this user may see.
 */
export default function AppointmentsList({ canBook }: { canBook: boolean }) {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const context = useClinicContext();
  const tabParam = search.get("tab") as ApptTab | null;
  const tab: ApptTab =
    tabParam && APPT_TABS.includes(tabParam) ? tabParam : "upcoming";
  // A saved link may still say "nutritionist".
  const serviceParam = serviceKey(search.get("service")) as ApptService | null;
  const service: ApptService =
    serviceParam && APPT_SERVICES.includes(serviceParam) ? serviceParam : "all";

  const [data, setData] = useState<ApptList | null>(null);
  // The tab counts keep their last values when a load fails (AC-8).
  const [counts, setCounts] = useState<ApptList["counts"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const latest = useRef(0);
  const last = useRef<ListParams | null>(null);
  const clinic = context.clinicId;
  // The open visit lives in the URL (`?appointment=<id>`) so a link opens it.
  const openId = search.get("appointment");

  const load = useCallback(
    async (params: ListParams) => {
      last.current = params;
      const ticket = ++latest.current;
      setLoading(true);
      try {
        const { data: result } = await apiRequest<ApptList>(
          "/api/appointments",
          {
            params: {
              tab,
              service,
              clinic: clinic ?? undefined,
              page: params.page,
              pageSize: params.size,
            },
          },
        );
        if (ticket !== latest.current) return;
        setData(result);
        setCounts(result.counts);
        setError(null);
      } catch (failure) {
        if (ticket !== latest.current) return;
        setData(null);
        setError(failure);
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [tab, service, clinic],
  );
  const onParamsChange = useCallback(
    (params: ListParams) => void load(params),
    [load],
  );

  const setParam = (key: string, value: string | null) => {
    const query = new URLSearchParams(search.toString());
    if (value === null) query.delete(key);
    else query.set(key, value);
    query.delete("page");
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const follow = useBookingFollowUp({
    canBook,
    onChanged: () => void reload(),
  });
  const openDetails = (id: string | null) => {
    const query = new URLSearchParams(search.toString());
    if (id) query.set("appointment", id);
    else query.delete("appointment");
    const qs = query.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const reload = () => last.current && void load(last.current);

  const now = new Date();
  const serviceName = (s: string | null) =>
    s && (APPT_SERVICES as readonly string[]).includes(s)
      ? t(SERVICE_LABEL[s as ApptService])
      : "";

  const columns: ListColumn<ApptRow>[] = [
    {
      id: "patient",
      header: "ADMIN_APPOINTMENTS_COLUMN_PATIENT",
      cell: (r) =>
        r.patient.name ? (
          <span className="grid">
            <span className="font-medium">{r.patient.name}</span>
            <span className="text-xs text-muted-foreground">
              {r.patient.id}
            </span>
          </span>
        ) : (
          <Badge variant="neutral">
            {t("ADMIN_APPOINTMENTS_NEW_PATIENT_BADGE")}
          </Badge>
        ),
    },
    {
      id: "appointment",
      header: "ADMIN_APPOINTMENTS_COLUMN_APPOINTMENT",
      cell: (r) => (
        <span className="grid">
          <span>
            {serviceName(r.service)}
            {serviceName(r.service) ? " · " : ""}
            {r.practitionerName}
          </span>
          {r.uses ? (
            <span className="text-xs text-muted-foreground">{r.uses}</span>
          ) : null}
          {r.sameVisit ? (
            <span className="text-xs text-muted-foreground">
              {t("ADMIN_APPOINTMENTS_SAME_VISIT", {
                service: serviceName(r.sameVisit.service),
                time: clockTime(r.sameVisit.startsAt),
              })}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "when",
      header: "ADMIN_APPOINTMENTS_COLUMN_DATE_TIME",
      cell: (r) => {
        const left = untilStart(r.startsAt, now);
        return (
          <span className="grid">
            <span>{formatWhen(r.startsAt)}</span>
            <span className="text-xs text-muted-foreground">
              {left
                ? t(
                    left.unit === "h"
                      ? "ADMIN_APPOINTMENTS_IN_HOURS"
                      : "ADMIN_APPOINTMENTS_IN_DAYS",
                    { n: left.n },
                  )
                : t("ADMIN_APPOINTMENTS_PAST")}
            </span>
          </span>
        );
      },
    },
    {
      id: "attend",
      header: "ADMIN_APPOINTMENTS_COLUMN_ATTEND",
      cell: (r) =>
        r.online ? (
          <span className="grid">
            <span>{t("ADMIN_APPOINTMENTS_ONLINE_CHIP")}</span>
            <span className="text-xs text-muted-foreground">
              {r.provider
                ? t("ADMIN_APPOINTMENTS_LINK_SENT_CHIP", {
                    provider: PROVIDER_NAME[r.provider],
                  })
                : t("ADMIN_APPOINTMENTS_LINK_PENDING_CHIP")}
            </span>
          </span>
        ) : (
          <span className="grid">
            <span>{t("ADMIN_APPOINTMENTS_IN_PERSON_CHIP")}</span>
            <span className="text-xs text-muted-foreground">{r.clinic}</span>
          </span>
        ),
    },
    {
      id: "booked",
      header: "ADMIN_APPOINTMENTS_COLUMN_BOOKED_BY",
      cell: (r) =>
        t(
          r.bookedBy === "App"
            ? "ADMIN_APPOINTMENTS_BOOKED_BY_APP"
            : "ADMIN_APPOINTMENTS_BOOKED_BY_CLINIC",
        ),
    },
    {
      id: "status",
      header: "ADMIN_APPOINTMENTS_COLUMN_STATUS",
      cell: (r) => (
        <Badge variant={STATUS_VARIANT[r.status] ?? "neutral"}>
          {STATUS_LABEL[r.status] ? t(STATUS_LABEL[r.status]) : r.status}
        </Badge>
      ),
    },
    {
      id: "change",
      header: "ADMIN_APPOINTMENTS_COLUMN_CAN_CHANGE",
      cell: (r) => {
        const c = r.canChange;
        if (!c) return t("PATIENT_VALUE_NONE_LABEL");
        const until = c.until ? formatWhen(c.until) : "";
        if (c.state === "until")
          return t("ADMIN_APPOINTMENTS_CAN_CHANGE_UNTIL", { datetime: until });
        if (c.state === "change_only")
          return t("ADMIN_APPOINTMENTS_CAN_CHANGE_CHANGE_ONLY", {
            datetime: until,
          });
        if (c.state === "closed")
          return t("ADMIN_APPOINTMENTS_CAN_CHANGE_CLOSED");
        return t("ADMIN_APPOINTMENTS_CAN_CHANGE_CLINIC_ONLY");
      },
    },
    {
      id: "details",
      header: "ADMIN_APPOINTMENTS_COLUMN_DETAILS",
      cell: (r) => (
        <LabelButton
          aria-label={`${t("ADMIN_APPOINTMENTS_DETAILS_BUTTON")} ${r.patient.name ?? r.id}`}
          labelKey="ADMIN_APPOINTMENTS_DETAILS_BUTTON"
          onClick={() => openDetails(r.id)}
          type="button"
          variant="outline"
        />
      ),
    },
  ];

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          {t("ADMIN_APPOINTMENTS_TITLE")}
        </h1>
        {canBook ? (
          <>
            <LabelButton
              labelKey="ADMIN_APPOINTMENTS_BOOK_BUTTON"
              onClick={() => setBookOpen(true)}
              type="button"
            />
            <BookAppointmentDialog
              onAddLink={(id) => {
                setBookOpen(false);
                follow.addLink(id);
              }}
              onBooked={reload}
              onOpenChange={setBookOpen}
              onViewDetails={(id) => {
                setBookOpen(false);
                openDetails(id);
              }}
              open={bookOpen}
            />
          </>
        ) : null}
      </header>
      {data && data.needingOutcome > 0 ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning-border bg-warning/10 p-3 text-sm"
          role="status"
        >
          <span>
            {data.needingOutcome === 1
              ? t("ADMIN_APPOINTMENTS_OUTCOME_BANNER_ONE")
              : t("ADMIN_APPOINTMENTS_OUTCOME_BANNER", {
                  count: data.needingOutcome,
                })}
          </span>
          <LabelButton
            labelKey="ADMIN_APPOINTMENTS_OUTCOME_SHOW_BUTTON"
            onClick={() => setParam("tab", "past")}
            type="button"
            variant="outline"
          />
        </div>
      ) : null}
      <div
        aria-label={t("ADMIN_APPOINTMENTS_TABS_ARIA")}
        className="flex flex-wrap gap-1 border-b"
        role="tablist"
      >
        {APPT_TABS.map((id) => (
          <button
            aria-selected={tab === id}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              tab === id
                ? "border-primary font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
            key={id}
            onClick={() => setParam("tab", id === "upcoming" ? null : id)}
            role="tab"
            type="button"
          >
            {t(TAB_LABEL[id])}
            {counts ? ` (${counts[id]})` : ""}
          </button>
        ))}
      </div>
      {follow.node}
      <AppointmentDetailsDialog
        appointmentId={openId}
        canBook={canBook}
        onChanged={reload}
        onClose={() => openDetails(null)}
      />
      <div role="tabpanel">
        <ListScreen
          columns={columns}
          emptyKey="ADMIN_APPOINTMENTS_EMPTY"
          error={error}
          getId={(r) => r.id}
          getName={(r) => r.patient.name ?? r.id}
          getRowId={(r) => r.id}
          hideSearch
          loading={loading}
          onParamsChange={onParamsChange}
          onRetry={() => last.current && void load(last.current)}
          rows={data?.rows ?? []}
          toolbar={
            <label className="flex items-center gap-2 text-sm">
              {t("ADMIN_APPOINTMENTS_SERVICE_LABEL")}
              <Select
                className="w-52"
                onChange={(e) =>
                  setParam(
                    "service",
                    e.target.value === "all" ? null : e.target.value,
                  )
                }
                value={service}
              >
                {APPT_SERVICES.map((s) => (
                  <option key={s} value={s}>
                    {t(SERVICE_LABEL[s])}
                  </option>
                ))}
              </Select>
            </label>
          }
          total={data?.total ?? 0}
        />
      </div>
      {canBook ? <DayView onOpen={openDetails} /> : null}
    </div>
  );
}
