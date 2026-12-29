"use client";

import Link from "@/components/ui/app-link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { clockTime, type ApptList, type ApptRow } from "@/lib/appointments";
import type { PlainUiLabelKey } from "@/types";
import KpiStrip from "@/components/home/kpi-strip";
import { useBookingFollowUp } from "@/components/appointments/booking-follow-up";
import BookAppointmentDialog from "@/components/appointments/book-appointment-dialog";
import { useClinicContext } from "@/components/shell/clinic-context";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";

const CLINIC_TZ = "Asia/Kolkata";
const SERVICE_LABEL: Record<string, PlainUiLabelKey> = {
  endocrinologist: "COMMON_ROLE_ENDOCRINOLOGIST",
  nutritionist: "ADMIN_APPOINTMENTS_SERVICE_NUTRITIONIST",
  gym_trainer: "ADMIN_APPOINTMENTS_SERVICE_TRAINER",
  counselling: "ADMIN_APPOINTMENTS_SERVICE_COUNSELLING",
};
const STATUS_LABEL: Record<string, PlainUiLabelKey> = {
  Booked: "ADMIN_APPOINTMENTS_STATUS_BOOKED",
  Moved: "ADMIN_APPOINTMENTS_STATUS_MOVED",
  "Awaiting Outcome": "ADMIN_APPOINTMENTS_STATUS_AWAITING",
  Completed: "ADMIN_APPOINTMENTS_STATUS_COMPLETED",
  "Didn't Attend": "ADMIN_APPOINTMENTS_STATUS_DID_NOT_ATTEND",
};
type Match = { id: string; name: string | null };

/**
 * The Admin Today home (ADM-001, ADM-003): header with the clinic and today's date, patient
 * search, capability-gated quick actions, and today's schedule from the appointments list
 * (`today` tab; needs `appointment.view`). The clinic is the sidebar one; the ERP has no
 * city for a clinic, so the clinic name is shown.
 */
export default function AdminToday({
  canBook,
  canCreate,
  canCallbacks = false,
  canFlags = false,
  canView,
}: {
  canBook: boolean;
  canCreate: boolean;
  /** `callback.work`: the First-consult requests tile. */
  canCallbacks?: boolean;
  /** `wellbeing.view`: the Red flags open tile. */
  canFlags?: boolean;
  canView: boolean;
}) {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const { clinicId, clinics } = useClinicContext();
  const clinic = clinics.find((c) => c.id === clinicId);

  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [bookOpen, setBookOpen] = useState(false);
  const follow = useBookingFollowUp({ canBook });
  const [rows, setRows] = useState<ApptRow[] | null>(null);
  const [scheduleFailed, setScheduleFailed] = useState(false);

  // Search starts at 2 characters, 300 ms after the last key; 140 is the most the ERP takes.
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2 || text.length > 140) {
      const reset = setTimeout(() => {
        setMatches(null);
        setSearchFailed(false);
      }, 0);
      return () => clearTimeout(reset);
    }
    let live = true;
    const go = setTimeout(() => {
      apiRequest<{ rows: Match[] }>(
        `/api/patients?search=${encodeURIComponent(text)}&pageSize=20`,
      )
        .then(({ data }) => {
          if (!live) return;
          setSearchFailed(false);
          setMatches(data.rows.map((r) => ({ id: r.id, name: r.name })));
        })
        .catch(() => live && setSearchFailed(true));
    }, 300);
    return () => {
      live = false;
      clearTimeout(go);
    };
  }, [query, retry]);

  const loadSchedule = useCallback(async () => {
    setScheduleFailed(false);
    try {
      const { data } = await apiRequest<ApptList>("/api/appointments", {
        params: {
          tab: "today",
          clinic: clinicId ?? undefined,
          page: 1,
          pageSize: 100,
        },
      });
      setRows(
        data.rows
          .filter((r) => r.status !== "Cancelled")
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      );
    } catch {
      setRows(null);
      setScheduleFailed(true);
    }
  }, [clinicId]);
  useEffect(() => {
    if (!canView) return;
    const go = setTimeout(() => void loadSchedule(), 0);
    return () => clearTimeout(go);
  }, [canView, loadSchedule]);

  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: CLINIC_TZ,
  }).format(new Date());
  const serviceName = (s: string | null) =>
    s && SERVICE_LABEL[s] ? t(SERVICE_LABEL[s]) : "";

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {clinic
              ? t("ADMIN_TODAY_TITLE", { city: clinic.city || clinic.name })
              : t("ADMIN_TODAY_TITLE_ALL")}
          </h1>
          <p className="text-muted-foreground">{date}</p>
        </div>
        {canBook || canCreate ? (
          <div className="flex flex-wrap gap-2">
            {canBook ? (
              <LabelButton
                labelKey="ADMIN_TODAY_BOOK_BUTTON"
                onClick={() => setBookOpen(true)}
                type="button"
              />
            ) : null}
            {canCreate ? (
              <LabelButton
                labelKey="ADMIN_TODAY_NEW_PATIENT_BUTTON"
                onClick={() => router.push("/patients/new")}
                type="button"
                variant="outline"
              />
            ) : null}
          </div>
        ) : null}
      </header>
      {canBook ? (
        <BookAppointmentDialog
          clinicId={clinicId ?? undefined}
          onAddLink={(id) => {
            setBookOpen(false);
            follow.addLink(id);
          }}
          onOpenChange={setBookOpen}
          onViewDetails={(id) => {
            setBookOpen(false);
            follow.viewDetails(id);
          }}
          open={bookOpen}
        />
      ) : null}
      {follow.node}

      <KpiStrip
        canAppointments={canView}
        canCallbacks={canCallbacks}
        canFlags={canFlags}
      />

      <div className="grid max-w-xl gap-2">
        <Input
          aria-label={t("ADMIN_TODAY_SEARCH_ARIA")}
          maxLength={140}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches?.[0])
              router.push(`/patients/${encodeURIComponent(matches[0].id)}`);
          }}
          placeholder={t("ADMIN_TODAY_SEARCH_PLACEHOLDER")}
          type="search"
          value={query}
        />
        {searchFailed ? (
          <div className="flex items-center gap-2 text-sm" role="alert">
            <span className="text-destructive">
              {t("ADMIN_TODAY_SEARCH_ERROR")}
            </span>
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => setRetry((n) => n + 1)}
              type="button"
              variant="outline"
            />
          </div>
        ) : matches ? (
          matches.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("PATIENT_LIST_EMPTY")}
            </p>
          ) : (
            <ul className="grid rounded-lg border">
              {matches.map((m) => (
                <li key={m.id}>
                  <Link
                    className="flex justify-between gap-2 px-3 py-2 text-sm hover:bg-muted"
                    href={`/patients/${encodeURIComponent(m.id)}`}
                  >
                    <span>{m.name ?? m.id}</span>
                    <span className="text-muted-foreground">{m.id}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </div>

      {canView ? (
        <Card className="grid gap-3 p-4">
          <h2 className="text-base font-semibold">
            {t("ADMIN_SCHEDULE_TITLE")}
          </h2>
          {scheduleFailed ? (
            <div className="grid justify-items-start gap-2" role="alert">
              <p className="text-sm text-destructive">
                {t("ADMIN_SCHEDULE_ERROR")}
              </p>
              <LabelButton
                labelKey="COMMON_BUTTON_TRY_AGAIN"
                onClick={() => void loadSchedule()}
                type="button"
                variant="outline"
              />
            </div>
          ) : !rows ? (
            <div aria-busy="true" className="min-h-16" />
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("ADMIN_SCHEDULE_EMPTY")}
            </p>
          ) : (
            <ul className="grid gap-1">
              {rows.map((r) => {
                const mode = t(
                  r.online
                    ? "PATIENT_VISIT_MODE_ONLINE_LABEL"
                    : "PATIENT_VISIT_MODE_IN_PERSON_LABEL",
                );
                const role = serviceName(r.service);
                const status = STATUS_LABEL[r.status]
                  ? t(STATUS_LABEL[r.status])
                  : r.status;
                const patient =
                  r.patient.name ?? t("ADMIN_APPOINTMENTS_NEW_PATIENT_BADGE");
                return (
                  <li key={r.id}>
                    <button
                      aria-label={t("ADMIN_SCHEDULE_ROW_ARIA", {
                        time: clockTime(r.startsAt),
                        patient,
                        role,
                        mode,
                        status,
                      })}
                      className="grid w-full grid-cols-[5rem_1fr_auto] items-center gap-3 rounded-md border p-2 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      onClick={() =>
                        router.push(
                          `/appointments?appointment=${encodeURIComponent(r.id)}`,
                        )
                      }
                      type="button"
                    >
                      <span className="font-medium">
                        {clockTime(r.startsAt)}
                      </span>
                      <span className="grid">
                        <span>{patient}</span>
                        <span className="text-xs text-muted-foreground">
                          {[role, r.practitionerName, mode]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <Badge variant="info">{status}</Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}
