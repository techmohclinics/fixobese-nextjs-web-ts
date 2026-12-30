"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import {
  DEFAULT_PERIOD,
  PERIODS,
  type LoggingStatus,
  type Period,
  type Review,
  type Summary,
} from "@/lib/diet-tracking/types";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import SegmentedControl from "@/components/ui/segmented-control";
import ReviewPanel from "./review-panel";

const PAGE_SIZE = 20;

const STATUS = {
  COMMITTED: { key: "DIET_STATUS_COMMITTED", variant: "success" },
  PARTLY: { key: "DIET_STATUS_PARTLY", variant: "warning" },
  NOT_LOGGING: { key: "DIET_STATUS_NOT_LOGGING", variant: "destructive" },
} as const satisfies Record<LoggingStatus, { key: string; variant: string }>;

/**
 * Diet tracking, the Dietitian's home (DIE-003 to DIE-007): the patients with a dietitian
 * consult over the last 7, 15 or 30 days, and the review of the one selected. The first
 * patient is selected on load. The ERP does all the counting.
 *
 * With `gaps` it is the Counsellor's Diet gaps · monthly (decision 0134): the Active patients
 * without a dietitian consult, a fixed 30 days, no period switch and no "Adjust plan" link.
 */
export default function DietTrackingHome({ gaps = false }: { gaps?: boolean }) {
  const { getUiLabel } = useUiLabels();
  const [period, setPeriod] = useState<Period>(gaps ? 30 : DEFAULT_PERIOD);
  const base = gaps ? "/api/diet-gaps" : "/api/diet-tracking";
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryError, setSummaryError] = useState<unknown>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [reviewError, setReviewError] = useState<unknown>(null);
  const summaryTicket = useRef(0);
  const reviewTicket = useRef(0);

  const loadSummary = useCallback(async () => {
    const ticket = ++summaryTicket.current;
    try {
      const { data } = await apiRequest<Summary>(`${base}/summary`, {
        params: gaps
          ? { page, pageSize: PAGE_SIZE }
          : { days: period, page, pageSize: PAGE_SIZE },
      });
      if (ticket !== summaryTicket.current) return;
      setSummary(data);
      setSummaryError(null);
      setSelected((current) =>
        current && data.rows.some((r) => r.patientId === current)
          ? current
          : (data.rows[0]?.patientId ?? null),
      );
    } catch (failure) {
      if (ticket === summaryTicket.current) setSummaryError(failure);
    }
  }, [period, page, base, gaps]);

  useEffect(() => {
    const start = setTimeout(() => void loadSummary(), 0);
    return () => clearTimeout(start);
  }, [loadSummary]);

  useEffect(() => {
    if (!selected) return;
    const ticket = ++reviewTicket.current;
    const start = setTimeout(async () => {
      setReview(null);
      setReviewError(null);
      try {
        const { data } = await apiRequest<Review>(`${base}/review`, {
          params: gaps
            ? { patient: selected }
            : { patient: selected, days: period },
        });
        if (ticket === reviewTicket.current) setReview(data);
      } catch (failure) {
        if (ticket === reviewTicket.current) setReviewError(failure);
      }
    }, 0);
    return () => clearTimeout(start);
  }, [selected, period, base, gaps]);

  const pages = summary ? Math.max(1, Math.ceil(summary.total / PAGE_SIZE)) : 1;
  const none = getUiLabel("DIET_VALUE_NONE");

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel(gaps ? "DIET_GAPS_TITLE" : "DIET_HOME_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel(gaps ? "DIET_GAPS_SUBTITLE" : "DIET_HOME_SUBTITLE")}
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        {gaps ? null : (
          <SegmentedControl
            ariaLabel={getUiLabel("DIET_PERIOD_ARIA")}
            onChange={(value) => {
              setPeriod(value);
              setPage(1);
            }}
            options={PERIODS.map((p) => ({
              value: p,
              label: getUiLabel(`DIET_PERIOD_${p}` as const),
            }))}
            value={period}
          />
        )}
        {summary ? (
          <span className="text-sm text-muted-foreground">
            {getUiLabel("DIET_PERIOD_RANGE", {
              start: formatFlagDay(summary.start),
              end: formatFlagDay(summary.end),
            })}
          </span>
        ) : null}
      </div>
      {summaryError && !summary ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-sm text-destructive">
            {getUiLabel(errorToLabelKey(summaryError))}
          </p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void loadSummary()}
            variant="outline"
          />
        </div>
      ) : null}
      {summary ? (
        <Card className="grid gap-3 p-4">
          {summary.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {getUiLabel(gaps ? "DIET_GAPS_EMPTY" : "DIET_EMPTY")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  {getUiLabel("DIET_TABLE_CAPTION")}
                </caption>
                <thead>
                  <tr className="text-left text-muted-foreground">
                    {(
                      [
                        "DIET_COLUMN_PATIENT",
                        "DIET_COLUMN_DAYS_LOGGED",
                        "DIET_COLUMN_AVG_CALORIES",
                        "DIET_COLUMN_TARGET",
                        "DIET_COLUMN_ON_TARGET",
                        "DIET_COLUMN_OVER",
                        "DIET_COLUMN_PHOTO_LOGS",
                        "DIET_COLUMN_FROM_PLAN",
                        "DIET_COLUMN_STATUS",
                      ] as const
                    ).map((key) => (
                      <th
                        className="py-1 pr-3 font-medium"
                        key={key}
                        scope="col"
                      >
                        {getUiLabel(key)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {summary.rows.map((row) => {
                    const active = row.patientId === selected;
                    const status = STATUS[row.status];
                    return (
                      <tr
                        aria-selected={active}
                        className={`border-t ${active ? "bg-muted" : ""}`}
                        key={row.patientId}
                      >
                        <th
                          className="py-2 pr-3 text-left font-medium"
                          scope="row"
                        >
                          <button
                            aria-label={getUiLabel("DIET_SELECT_PATIENT_ARIA", {
                              patient: row.patientName,
                            })}
                            aria-pressed={active}
                            className="text-left text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            onClick={() => setSelected(row.patientId)}
                            type="button"
                          >
                            {row.patientName}
                          </button>
                        </th>
                        <td className="py-2 pr-3">
                          {getUiLabel("DIET_DAYS_LOGGED_VALUE", {
                            logged: row.daysLogged,
                            period: row.periodDays,
                          })}
                        </td>
                        <td className="py-2 pr-3">{row.avgCalories ?? none}</td>
                        <td className="py-2 pr-3">
                          {row.targetCalories ?? none}
                        </td>
                        <td className="py-2 pr-3">{row.onTarget}</td>
                        <td className="py-2 pr-3">{row.over}</td>
                        <td className="py-2 pr-3">{row.photoLogs}</td>
                        <td className="py-2 pr-3">
                          {row.fromPlan
                            ? getUiLabel("DIET_FROM_PLAN_VALUE", {
                                logged: row.fromPlan.logged,
                                planned: row.fromPlan.planned,
                              })
                            : none}
                        </td>
                        <td className="py-2">
                          <Badge variant={status.variant}>
                            {getUiLabel(status.key)}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 ? (
            <div className="flex items-center gap-2">
              <LabelButton
                disabled={page <= 1}
                labelKey="COMMON_PAGER_PREVIOUS"
                onClick={() => setPage(page - 1)}
                variant="outline"
              />
              <LabelButton
                disabled={page >= pages}
                labelKey="COMMON_PAGER_NEXT"
                onClick={() => setPage(page + 1)}
                variant="outline"
              />
            </div>
          ) : null}
        </Card>
      ) : null}
      {reviewError ? (
        <p className="text-sm text-destructive" role="alert">
          {(reviewError as { code?: string }).code === "not_found"
            ? getUiLabel(
                gaps
                  ? "DIET_GAPS_REVIEW_NOT_ELIGIBLE"
                  : "DIET_REVIEW_NO_CONSULT_ERROR",
              )
            : getUiLabel(errorToLabelKey(reviewError))}
        </p>
      ) : null}
      {review ? <ReviewPanel adjustPlan={!gaps} review={review} /> : null}
    </div>
  );
}
