"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "@/components/ui/app-link";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  minutesUntil,
  type ConsultationList,
  type ConsultationRow,
} from "@/lib/consultations";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { openMeetingLink } from "@/lib/meeting-link";
import { formatClinicDate, formatVisitWhen, clinicTimeHm } from "@/lib/patient";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";

type Props = {
  role: "endocrinologist" | "dietitian";
  /** Where Open goes; `{id}` is the patient id. Endocrinologist: details; Dietitian: Macro Targets. */
  openTemplate: string;
  now?: () => Date;
};

const REFRESH_MS = 60_000;
const TICK_MS = 30_000;

/**
 * Consultations (SHR-010): the consultant's own visits, Today and Upcoming. Join
 * asks the ERP for the link (which records the join) and opens it in a new tab;
 * Mark attended is final and sent with an idempotency key.
 */
export default function ConsultationsList({
  now = () => new Date(),
  openTemplate,
  role,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ConsultationList | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [clock, setClock] = useState(() => now());
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data: list } = await apiRequest<ConsultationList>(
        "/api/consultations",
        { params: { page, pageSize: 25 } },
      );
      setData(list);
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, [page]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    const refresh = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(start);
      clearInterval(refresh);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    const tick = setInterval(() => setClock(now()), TICK_MS);
    return () => clearInterval(tick);
  }, [now]);

  const statusText = (row: ConsultationRow) => {
    if (row.status === "ATTENDED")
      return getUiLabel("CONSULT_STATUS_ATTENDED_BADGE");
    if (row.status === "DIDNT_ATTEND")
      return getUiLabel("CONSULT_STATUS_DIDNT_ATTEND_LABEL");
    if (row.status === "AWAITING_OUTCOME")
      return getUiLabel("CONSULT_STATUS_AWAITING_OUTCOME_LABEL");
    const minutes = minutesUntil(row.startsAt, clock);
    if (minutes === null) return getUiLabel("CONSULT_STATUS_DUE_NOW_LABEL");
    if (minutes < 60)
      return getUiLabel("CONSULT_STATUS_IN_MINUTES_LABEL", { m: minutes });
    if (minutes < 1440)
      return getUiLabel("CONSULT_STATUS_IN_HOURS_LABEL", {
        h: Math.floor(minutes / 60),
        m: minutes % 60,
      });
    const days = Math.floor(minutes / 1440);
    return days === 1
      ? getUiLabel("CONSULT_STATUS_IN_ONE_DAY_LABEL")
      : getUiLabel("CONSULT_STATUS_IN_DAYS_LABEL", { n: days });
  };

  /** Status as a badge: Attended green, Due now / Awaiting outcome amber, Didn't attend red, "in 17 min" neutral. */
  const statusBadge = (row: ConsultationRow) => {
    const variant =
      row.status === "ATTENDED"
        ? "success"
        : row.status === "DIDNT_ATTEND"
          ? "destructive"
          : row.status === "AWAITING_OUTCOME" ||
              minutesUntil(row.startsAt, clock) === null
            ? "warning"
            : "neutral";
    return <Badge variant={variant}>{statusText(row)}</Badge>;
  };

  const join = async (row: ConsultationRow) => {
    setBusy(row.id);
    setMessage(null);
    try {
      const { data: link } = await apiRequest<{ url: string }>(
        `/api/consultations/${encodeURIComponent(row.id)}/join`,
        { method: "POST" },
      );
      openMeetingLink(link.url);
    } catch (failure) {
      setMessage(getUiLabel(errorToLabelKey(failure)));
    } finally {
      setBusy(null);
    }
  };

  const markAttended = async (row: ConsultationRow) => {
    setBusy(row.id);
    setMessage(null);
    try {
      await apiRequest(
        `/api/consultations/${encodeURIComponent(row.id)}/attended`,
        {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
        },
      );
      // Shown only after the server confirmed; there is no undo here.
      setData((current) =>
        current
          ? {
              ...current,
              today: {
                ...current.today,
                rows: current.today.rows.map((r) =>
                  r.id === row.id
                    ? { ...r, status: "ATTENDED", canMarkAttended: false }
                    : r,
                ),
              },
            }
          : current,
      );
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      if (code === "visit_not_started")
        setMessage(getUiLabel("CONSULT_MARK_ATTENDED_ERROR"));
      else if (code === "outcome_recorded") void load();
      else setMessage(getUiLabel(errorToLabelKey(failure)));
    } finally {
      setBusy(null);
    }
  };

  const modeCell = (row: ConsultationRow) => {
    if (!row.online)
      return (
        <Badge variant="neutral">
          {getUiLabel("CONSULT_MODE_IN_CLINIC_LABEL")}
        </Badge>
      );
    if (!row.provider || row.linkPending)
      return (
        <Badge variant="warning">
          {getUiLabel("CONSULT_MODE_LINK_PENDING_LABEL")}
        </Badge>
      );
    return (
      <LabelButton
        aria-label={getUiLabel("CONSULT_JOIN_ARIA", {
          patient: row.patient.name,
        })}
        disabled={busy === row.id}
        labelKey={
          row.provider === "zoom"
            ? "CONSULT_MODE_JOIN_ZOOM_LABEL"
            : "CONSULT_MODE_JOIN_MEET_LABEL"
        }
        onClick={() => void join(row)}
        variant="outline"
      />
    );
  };

  const table = (
    title: "CONSULT_TODAY_TITLE" | "CONSULT_UPCOMING_TITLE",
    emptyKey: "CONSULT_TODAY_EMPTY" | "CONSULT_UPCOMING_EMPTY",
    count: number,
    rows: ConsultationRow[],
    isToday: boolean,
  ) => (
    <Card className="grid gap-3 p-4">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        {getUiLabel(title)}
        <Badge
          aria-label={getUiLabel("CONSULT_COUNT_ARIA", { count })}
          variant="neutral"
        >
          {count}
        </Badge>
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{getUiLabel(emptyKey)}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-sm">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[24%]" />
              <col className="w-[24%]" />
              <col className="w-[18%]" />
              <col className="w-[16%]" />
            </colgroup>
            <caption className="sr-only">{getUiLabel(title)}</caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("CONSULT_COLUMN_WHEN")}
                </th>
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("CONSULT_COLUMN_PATIENT")}
                </th>
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("CONSULT_COLUMN_MODE")}
                </th>
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("CONSULT_COLUMN_STATUS")}
                </th>
                <th className="py-1 text-right font-medium">
                  <span className="sr-only">
                    {getUiLabel("CONSULT_COLUMN_ACTIONS")}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr className="border-t align-middle" key={row.id}>
                  <td className="py-2 pr-3">
                    <span className="grid">
                      <span>
                        {isToday
                          ? clinicTimeHm(row.startsAt)
                          : formatVisitWhen(row.startsAt, clock, getUiLabel)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {getUiLabel("CONSULT_DURATION_LABEL", {
                          n: row.minutes,
                        })}
                      </span>
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    {row.patient.name}
                    {row.uses ? (
                      <span className="block text-xs text-muted-foreground">
                        {row.uses}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 pr-3 align-middle">{modeCell(row)}</td>
                  <td className="py-2 pr-3 align-middle">{statusBadge(row)}</td>
                  <td className="py-2 align-middle">
                    <span className="flex flex-wrap justify-end gap-2">
                      <Link
                        aria-label={getUiLabel("CONSULT_OPEN_ARIA", {
                          patient: row.patient.name,
                        })}
                        className="inline-flex min-h-8 items-center rounded-md border px-3 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        href={openTemplate.replace(
                          "{id}",
                          encodeURIComponent(row.patient.id),
                        )}
                      >
                        {getUiLabel("CONSULT_OPEN_BUTTON")}
                      </Link>
                      {isToday && row.canMarkAttended ? (
                        <LabelButton
                          aria-label={getUiLabel("CONSULT_MARK_ATTENDED_ARIA", {
                            patient: row.patient.name,
                          })}
                          disabled={busy === row.id}
                          labelKey="CONSULT_MARK_ATTENDED_BUTTON"
                          onClick={() => void markAttended(row)}
                          variant="outline"
                        />
                      ) : null}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );

  const pages = data
    ? Math.max(1, Math.ceil(data.upcoming.count / data.upcoming.pageSize))
    : 1;

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("CONSULT_PAGE_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel(
            role === "dietitian"
              ? "CONSULT_SUBTITLE_DIETITIAN"
              : "CONSULT_SUBTITLE_ENDOCRINOLOGIST",
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {getUiLabel("CONSULT_INFO_NOTE")}
        </p>
      </header>
      {message ? (
        <p className="text-sm text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      {error && !data ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-sm text-destructive">
            {getUiLabel(errorToLabelKey(error))}
          </p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      ) : null}
      {data ? (
        <>
          {table(
            "CONSULT_TODAY_TITLE",
            "CONSULT_TODAY_EMPTY",
            data.today.count,
            data.today.rows,
            true,
          )}
          {table(
            "CONSULT_UPCOMING_TITLE",
            "CONSULT_UPCOMING_EMPTY",
            data.upcoming.count,
            data.upcoming.rows,
            false,
          )}
          {pages > 1 ? (
            <div className="flex items-center gap-3">
              <LabelButton
                disabled={page <= 1}
                labelKey="COMMON_PAGER_PREVIOUS"
                onClick={() => setPage(page - 1)}
                variant="outline"
              />
              <span className="text-sm">
                {page} / {pages}
              </span>
              <LabelButton
                disabled={page >= pages}
                labelKey="COMMON_PAGER_NEXT"
                onClick={() => setPage(page + 1)}
                variant="outline"
              />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
