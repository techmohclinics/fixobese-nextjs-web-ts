"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError } from "@/lib/errors/app-error";
import { addDays } from "@/lib/trainer/marking-rules";
import {
  MAX_PERIODS_PER_DAY,
  checkPeriods,
  type Period,
  type PeriodProblem,
  type Week,
} from "@/lib/trainer/availability";
import { shortDay, weekCaption } from "@/lib/trainer/plan-builder";
import { useConfirm } from "@/providers/confirm-provider";
import { useToast } from "@/providers/toast-provider";
import { Card } from "@/components/ui/card";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";
import { SkeletonTable } from "@/components/ui/skeleton-variants";

const PROBLEM = {
  clinic: "TRAINER_AVAIL_ERROR_CLINIC",
  time: "TRAINER_AVAIL_ERROR_TIME",
  end: "TRAINER_AVAIL_ERROR_END",
  overlap: "TRAINER_AVAIL_ERROR_OVERLAP",
} as const satisfies Record<PeriodProblem, string>;
const weekday = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    timeZone: "UTC",
  });

/**
 * The trainer's own weekly availability (TRN-028, case E1): the times they are free at each of
 * their clinics, one Monday-to-Sunday week at a time. The ERP knows who is signed in, keeps the
 * days before today as they were, and refuses a week changed elsewhere (`version`).
 */
export default function TrainerAvailability() {
  const { getUiLabel: t } = useUiLabels();
  const confirm = useConfirm();
  const { toast } = useToast();
  const [week, setWeek] = useState<Week | null>(null);
  const [days, setDays] = useState<Record<string, Period[]>>({});
  const [saved, setSaved] = useState("");
  const [weekOf, setWeekOf] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [banner, setBanner] = useState<{ text: string; stale: boolean } | null>(
    null,
  );
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);

  const adopt = (w: Week) => {
    const map = Object.fromEntries(w.days.map((d) => [d.date, d.periods]));
    setWeek(w);
    setDays(map);
    setSaved(JSON.stringify(map));
    setShowErrors(false);
    setBanner(null);
  };
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<Week>("/api/trainer/availability", {
        params: weekOf ? { weekOf } : {},
      });
      adopt(data);
    } catch {
      setFailed(true);
    }
  }, [weekOf]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  const dirty = week !== null && JSON.stringify(days) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  const move = async (to: string | null) => {
    if (
      dirty &&
      (await confirm({
        titleKey: "TRAINER_PLAN_BUILDER_LEAVE_TITLE",
        messageKey: "TRAINER_PLAN_BUILDER_LEAVE_BODY",
        confirmKey: "TRAINER_PLAN_BUILDER_LEAVE_CONFIRM",
      })) !== "confirmed"
    )
      return;
    setWeekOf(to);
  };

  const set = (date: string, periods: Period[]) =>
    setDays((d) => ({ ...d, [date]: periods }));

  const save = async () => {
    if (!week) return;
    const bad = week.days.some(
      (d) => d.editable && Object.keys(checkPeriods(days[d.date] ?? [])).length,
    );
    setShowErrors(true);
    if (bad) return;
    setBusy(true);
    setBanner(null);
    try {
      const { data } = await apiRequest<Week>("/api/trainer/availability", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: {
          weekOf: week.weekStart,
          version: week.version,
          // Days before today stay as the ERP has them.
          days: week.days
            .filter((d) => d.editable)
            .map((d) => ({ date: d.date, periods: days[d.date] ?? [] })),
        },
      });
      adopt(data);
      toast({ message: t("TRAINER_AVAIL_TOAST_SAVED"), tone: "success" });
    } catch (error) {
      const code = error instanceof AppError ? error.code : "";
      const fields = (
        (error as AppError).details as
          { fields?: Record<string, string> } | undefined
      )?.fields;
      const keys = Object.keys(fields ?? {});
      setBanner(
        code === "conflict"
          ? { text: t("TRAINER_AVAIL_ERROR_STALE"), stale: true }
          : keys.some((k) => k.endsWith(".clinic"))
            ? { text: t("TRAINER_AVAIL_ERROR_CLINIC_LINK"), stale: true }
            : keys.some((k) => /^days\.\d{4}-/.test(k)) &&
                !keys.some((k) => k.includes("overlap"))
              ? { text: t("TRAINER_AVAIL_ERROR_PAST"), stale: true }
              : { text: t("TRAINER_AVAIL_ERROR_SAVE"), stale: false },
      );
    } finally {
      setBusy(false);
    }
  };

  if (failed)
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        <p className="text-sm">{t("TRAINER_AVAIL_LOAD_ERROR")}</p>
        <LabelButton
          labelKey="COMMON_BUTTON_TRY_AGAIN"
          onClick={() => void load()}
          variant="outline"
        />
      </div>
    );
  if (!week) return <SkeletonTable columns={3} />;

  const dates = weekCaption(week.weekStart, 1);
  return (
    <div className="grid min-w-0 gap-4 pb-24 md:pb-0">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t("TRAINER_AVAIL_TITLE")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("TRAINER_AVAIL_HELPER")}
        </p>
      </header>
      {week.clinics.length === 0 ? (
        <p className="text-sm" role="status">
          {t("TRAINER_AVAIL_NO_CLINICS")}
        </p>
      ) : null}
      {banner ? (
        <div
          className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 p-3 text-sm"
          role="alert"
        >
          <span>{banner.text}</span>
          {banner.stale ? (
            <LabelButton
              labelKey="TRAINER_AVAIL_RELOAD"
              onClick={() => void load()}
              variant="outline"
            />
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <LabelButton
          labelKey="TRAINER_AVAIL_PREV"
          onClick={() => void move(addDays(week.weekStart, -7))}
          variant="outline"
        />
        <h2 className="text-sm font-semibold">
          {t("TRAINER_AVAIL_WEEK_CAPTION", { dates })}
        </h2>
        <LabelButton
          labelKey="TRAINER_AVAIL_NEXT"
          onClick={() => void move(addDays(week.weekStart, 7))}
          variant="outline"
        />
        <LabelButton
          labelKey="TRAINER_AVAIL_THIS_WEEK"
          onClick={() => void move(null)}
          variant="outline"
        />
      </div>

      <ul className="grid gap-3">
        {week.days.map((d) => {
          const periods = days[d.date] ?? [];
          const problems = checkPeriods(periods);
          const label = `${weekday(d.date)} ${shortDay(d.date)}`;
          return (
            <li key={d.date}>
              <Card className="grid gap-2 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{label}</h3>
                  {d.editable ? null : (
                    <span className="text-xs text-muted-foreground">
                      {t("TRAINER_AVAIL_DAY_PAST")}
                    </span>
                  )}
                </div>
                {periods.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t("TRAINER_AVAIL_DAY_EMPTY")}
                  </p>
                ) : null}
                {periods.map((p, i) => {
                  const patch = (x: Partial<Period>) =>
                    set(
                      d.date,
                      periods.map((q, j) => (j === i ? { ...q, ...x } : q)),
                    );
                  const problem = showErrors ? problems[i] : undefined;
                  const ro = !d.editable;
                  return (
                    <div
                      aria-label={t("TRAINER_AVAIL_PERIOD_ARIA", {
                        number: i + 1,
                        day: label,
                      })}
                      className="grid gap-2 sm:grid-cols-[1fr_8rem_8rem_auto] sm:items-end"
                      key={i}
                      role="group"
                    >
                      <label className="grid gap-1 text-sm">
                        {t("TRAINER_AVAIL_CLINIC_LABEL")}
                        <Select
                          className="h-11 md:h-10"
                          disabled={ro}
                          onChange={(e) => patch({ clinic: e.target.value })}
                          value={p.clinic}
                        >
                          <option value="">
                            {t("TRAINER_AVAIL_CLINIC_PLACEHOLDER")}
                          </option>
                          {Array.from(new Set([...week.clinics, p.clinic]))
                            .filter(Boolean)
                            .map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                        </Select>
                      </label>
                      <label className="grid gap-1 text-sm">
                        {t("TRAINER_AVAIL_FROM_LABEL")}
                        <Input
                          aria-invalid={problem ? true : undefined}
                          className="h-11 md:h-10"
                          disabled={ro}
                          onChange={(e) => patch({ from: e.target.value })}
                          placeholder={t("TRAINER_AVAIL_FROM_PLACEHOLDER")}
                          type="time"
                          value={p.from}
                        />
                      </label>
                      <label className="grid gap-1 text-sm">
                        {t("TRAINER_AVAIL_TO_LABEL")}
                        <Input
                          aria-invalid={problem ? true : undefined}
                          className="h-11 md:h-10"
                          disabled={ro}
                          onChange={(e) => patch({ to: e.target.value })}
                          placeholder={t("TRAINER_AVAIL_TO_PLACEHOLDER")}
                          type="time"
                          value={p.to}
                        />
                      </label>
                      {ro ? null : (
                        <button
                          aria-label={t("TRAINER_AVAIL_REMOVE_ARIA", {
                            number: i + 1,
                            day: label,
                          })}
                          className="min-h-11 min-w-11 cursor-pointer rounded-md border border-border text-lg hover:border-primary md:min-h-10"
                          onClick={() =>
                            set(
                              d.date,
                              periods.filter((_, j) => j !== i),
                            )
                          }
                          type="button"
                        >
                          ×
                        </button>
                      )}
                      {problem ? (
                        <p
                          className="text-xs text-destructive sm:col-span-4"
                          role="alert"
                        >
                          {t(PROBLEM[problem])}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
                {d.editable ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <LabelButton
                      disabled={
                        periods.length >= MAX_PERIODS_PER_DAY ||
                        week.clinics.length === 0
                      }
                      labelKey="TRAINER_AVAIL_ADD"
                      onClick={() =>
                        set(d.date, [
                          ...periods,
                          {
                            clinic:
                              week.clinics.length === 1 ? week.clinics[0] : "",
                            from: "",
                            to: "",
                          },
                        ])
                      }
                      variant="outline"
                    />
                    {periods.length >= MAX_PERIODS_PER_DAY ? (
                      <span className="text-xs text-muted-foreground">
                        {t("TRAINER_AVAIL_MAX")}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>

      <div className="fixed inset-x-0 bottom-0 z-10 flex justify-end border-t border-border bg-card p-3 md:static md:border-0 md:bg-transparent md:p-0">
        <LabelButton
          disabled={busy || !dirty}
          labelKey="TRAINER_AVAIL_SAVE"
          onClick={() => void save()}
        />
      </div>
    </div>
  );
}
