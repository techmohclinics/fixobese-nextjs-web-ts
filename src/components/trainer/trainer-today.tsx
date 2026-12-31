"use client";

import Link from "@/components/ui/app-link";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import type { PlanStatus, Today, TodayRow } from "@/lib/trainer/today";
import Badge from "@/components/ui/badge";
import TrainerAlerts from "./trainer-alerts";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";

const PLAN = {
  ACTIVE: { key: "TRAINER_PLAN_STATUS_ACTIVE", variant: "success" },
  ENDING_SOON: { key: "TRAINER_PLAN_STATUS_ENDING_SOON", variant: "warning" },
  FINISHED: { key: "TRAINER_PLAN_STATUS_FINISHED", variant: "neutral" },
  NONE: { key: "TRAINER_PLAN_STATUS_NONE", variant: "neutral" },
} as const satisfies Record<PlanStatus, { key: string; variant: string }>;

const RING = {
  grey: "stroke-muted-foreground",
  yellow: "stroke-warning",
  blue: "stroke-info",
} as const;

const R = 16;
const C = 2 * Math.PI * R;

/** Progress ring: the ERP's percent and colour (grey 0, yellow 1 to 99, blue 100), with a text alternative. */
function Ring({ row }: { row: TodayRow }) {
  const { getUiLabel } = useUiLabels();
  const percent = row.percent ?? 0;
  return (
    <svg
      aria-label={getUiLabel("TRAINER_TODAY_PROGRESS_ARIA", {
        percent,
        done: row.done,
        total: row.total,
      })}
      className="size-9 shrink-0 -rotate-90"
      role="img"
      viewBox="0 0 40 40"
    >
      <circle
        className="stroke-border"
        cx="20"
        cy="20"
        fill="none"
        r={R}
        strokeWidth="4"
      />
      <circle
        className={RING[row.colour ?? "grey"]}
        cx="20"
        cy="20"
        fill="none"
        r={R}
        strokeDasharray={`${(C * percent) / 100} ${C}`}
        strokeLinecap="round"
        strokeWidth="4"
      />
    </svg>
  );
}

/**
 * The Personal trainer's Today (TRN-004): the patients with trainer exercises planned today,
 * with the day's focus, "2 / 4" and a ring, the plan status, and Mark exercises and Open. The
 * ERP picks the patients (assigned to this trainer, plan running, exercises today) and does
 * the counting; "Session today" is not in the ERP yet.
 */
export default function TrainerToday() {
  const { getUiLabel } = useUiLabels();
  const [today, setToday] = useState<Today | null>(null);
  const [failed, setFailed] = useState(false);
  const ticket = useRef(0);

  const load = useCallback(async () => {
    const mine = ++ticket.current;
    try {
      const { data } = await apiRequest<Today>("/api/trainer/today");
      if (mine !== ticket.current) return;
      setToday(data);
      setFailed(false);
    } catch {
      if (mine === ticket.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    // The list changes as patients are marked, so look again when the page is shown again.
    const again = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", again);
    return () => {
      clearTimeout(start);
      document.removeEventListener("visibilitychange", again);
    };
  }, [load]);

  const meta = (r: TodayRow) => {
    const name = r.name ?? getUiLabel("TRAINER_TODAY_NO_NAME");
    if (r.sex && r.age !== null)
      return getUiLabel("TRAINER_TODAY_PATIENT_META", {
        name,
        age: r.age,
        gender: r.sex,
      });
    if (r.sex)
      return getUiLabel("TRAINER_TODAY_PATIENT_META_NO_AGE", {
        name,
        gender: r.sex,
      });
    return getUiLabel("TRAINER_TODAY_PATIENT_NAME_ONLY", { name });
  };

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("TRAINER_TODAY_TITLE")}
        </h1>
        {today ? (
          <p className="text-sm text-muted-foreground">
            {getUiLabel("TRAINER_TODAY_SUBTITLE", {
              date: formatFlagDay(today.date),
            })}
          </p>
        ) : null}
      </header>
      <TrainerAlerts />
      {failed ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-sm text-destructive">
            {getUiLabel("TRAINER_TODAY_ERROR")}
          </p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      ) : null}
      {!today && !failed ? (
        <div aria-busy="true" className="grid gap-2">
          {[0, 1, 2].map((i) => (
            <div className="h-16 animate-pulse rounded-lg bg-muted" key={i} />
          ))}
        </div>
      ) : null}
      {today && today.rows.length === 0 ? (
        <Card className="p-4 text-sm text-muted-foreground">
          {getUiLabel("TRAINER_TODAY_EMPTY")}
        </Card>
      ) : null}
      {today && today.rows.length > 0 ? (
        <Card className="p-0">
          <div className="hidden grid-cols-[2fr_1.5fr_1fr_1fr_auto] gap-3 border-b px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
            <span>{getUiLabel("TRAINER_TODAY_COLUMN_PATIENT")}</span>
            <span>{getUiLabel("TRAINER_TODAY_COLUMN_DAY_FOCUS")}</span>
            <span>{getUiLabel("TRAINER_TODAY_COLUMN_PROGRESS")}</span>
            <span>{getUiLabel("TRAINER_TODAY_COLUMN_PLAN")}</span>
            <span>{getUiLabel("TRAINER_TODAY_COLUMN_ACTIONS")}</span>
          </div>
          <ul className="divide-y">
            {today.rows.map((r) => {
              const status = PLAN[r.planStatus];
              const id = encodeURIComponent(r.patientId);
              return (
                <li
                  className="grid gap-2 px-4 py-3 md:grid-cols-[2fr_1.5fr_1fr_1fr_auto] md:items-center md:gap-3"
                  key={r.patientId}
                >
                  <span className="font-medium">{meta(r)}</span>
                  <span className="text-sm">
                    {r.focus ?? getUiLabel("TRAINER_TODAY_NO_FOCUS")}
                  </span>
                  <span className="flex items-center gap-2 text-sm">
                    <Ring row={r} />
                    {getUiLabel("TRAINER_TODAY_PROGRESS_TEXT", {
                      done: r.done,
                      total: r.total,
                    })}
                  </span>
                  <span>
                    <Badge variant={status.variant}>
                      {getUiLabel(status.key)}
                    </Badge>
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <Link
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-primary px-3 text-sm text-primary hover:border-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-8"
                      href={`/patients/${id}/mark`}
                    >
                      {getUiLabel("TRAINER_TODAY_MARK_BUTTON")}
                    </Link>
                    <Link
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border px-3 text-sm hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-8"
                      href={`/patients/${id}`}
                    >
                      {getUiLabel("TRAINER_TODAY_OPEN_BUTTON")}
                    </Link>
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
