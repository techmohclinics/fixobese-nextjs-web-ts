"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError, errorToLabelKey } from "@/lib/errors/app-error";
import { clinicToday, formatClinicDateTime } from "@/lib/patient/datetime";
import type { MarkRow, MarkingDay } from "@/lib/trainer/marking";
import {
  MAX_SETS,
  allowsExtraSets,
  checkSet,
  dayProgress,
  hasTick,
  usesDuration,
  usesReps,
  usesWeight,
  type SetErrors,
  type SetRow,
} from "@/lib/trainer/marking-rules";
import { useConfirm } from "@/providers/confirm-provider";
import { useToast } from "@/providers/toast-provider";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Checkbox from "@/components/ui/checkbox";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import { SkeletonTable } from "@/components/ui/skeleton-variants";
import { cn } from "@/lib/utils";

type Rows = Record<string, SetRow[]>;
const cell = "h-11 w-20 md:h-9";

const minutesOf = (m: number | null) => ({
  hours: m && m >= 60 ? String(Math.floor(m / 60)) : "",
  minutes: m === null ? "" : String(m % 60),
});
const blank = (extra: boolean): SetRow => ({
  reps: "",
  weight: "",
  hours: "",
  minutes: "",
  done: false,
  extra,
});
/** The rows an exercise starts with: what was saved, otherwise the target (not ticked). */
function initialRows(r: MarkRow): SetRow[] {
  if (r.marking?.sets.length)
    return r.marking.sets.map((s) => ({
      reps: s.reps === null ? "" : String(s.reps),
      weight: s.weight === null ? "" : String(s.weight),
      ...minutesOf(s.duration),
      done: s.done,
      extra: s.extra,
    }));
  return plannedRows(r, false);
}
function plannedRows(r: MarkRow, done: boolean): SetRow[] {
  const count =
    r.tracking === "REPS_ONLY" || r.tracking === "DURATION"
      ? 1
      : Math.max(r.sets ?? 1, 1);
  return Array.from({ length: count }, () => ({
    reps: r.reps === null ? "" : String(r.reps),
    weight: r.weight === null ? "" : String(r.weight),
    ...minutesOf(r.duration),
    done,
    extra: false,
  }));
}
const same = (a: SetRow[], b: SetRow[]) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * The trainer's marking screen (TRN-023 to TRN-027): the day's trainer exercises, then the
 * patient's own, each with its set table. "Save as marked" and "Mark all as planned" go to the
 * ERP, which stores the trainer as the marker, replaces the patient's entry (kept in the
 * history), checks the marking window and audits. Undo removes the trainer's own marking while
 * the ERP says `can_undo`. Whether a day can be marked at all is the ERP's `can_mark`.
 */
export default function TrainerMarking({
  patientId,
  date: dateParam,
}: {
  patientId: string;
  date?: string | null;
}) {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const confirm = useConfirm();
  const { toast } = useToast();
  const today = clinicToday();
  const date =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today;
  const future = date > today;
  const [day, setDay] = useState<MarkingDay | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(!future);
  const [rows, setRows] = useState<Rows>({});
  const [base, setBase] = useState<Rows>({});
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<Record<string, string>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});

  const adopt = useCallback((d: MarkingDay) => {
    const next: Rows = {};
    for (const r of [...d.trainer, ...d.personal])
      next[r.slot] = initialRows(r);
    setDay(d);
    setRows(next);
    setBase(next);
    setProblem({});
    setShown({});
  }, []);

  const load = useCallback(async () => {
    if (future) return;
    setLoading(true);
    try {
      const { data } = await apiRequest<MarkingDay>("/api/trainer/day", {
        params: { patient: patientId, date },
      });
      adopt(data);
      setError(null);
    } catch (failure) {
      setDay(null);
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [adopt, date, future, patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  const all = useMemo(
    () => (day ? [...day.trainer, ...day.personal] : []),
    [day],
  );
  const dirty = all.some(
    (r) => rows[r.slot] && base[r.slot] && !same(rows[r.slot], base[r.slot]),
  );
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  const update = (slot: string, fn: (cur: SetRow[]) => SetRow[]) =>
    setRows((cur) => ({ ...cur, [slot]: fn(cur[slot] ?? []) }));
  const replaceRow = (row: MarkRow) => {
    setDay((d) =>
      d
        ? {
            ...d,
            trainer: d.trainer.map((r) => (r.slot === row.slot ? row : r)),
            personal: d.personal.map((r) => (r.slot === row.slot ? row : r)),
          }
        : d,
    );
    const fresh = initialRows(row);
    setRows((cur) => ({ ...cur, [row.slot]: fresh }));
    setBase((cur) => ({ ...cur, [row.slot]: fresh }));
  };

  const back = async () => {
    if (
      dirty &&
      (await confirm({
        titleKey: "TRAINER_MARK_LEAVE_TITLE",
        messageKey: "TRAINER_MARK_LEAVE_BODY",
        confirmKey: "TRAINER_MARK_LEAVE_CONFIRM",
      })) !== "confirmed"
    )
      return;
    router.push(`/patients/${encodeURIComponent(patientId)}`);
  };
  const goDate = async (value: string) => {
    if (!value || value > today) return;
    if (
      dirty &&
      (await confirm({
        titleKey: "TRAINER_MARK_LEAVE_TITLE",
        messageKey: "TRAINER_MARK_LEAVE_BODY",
        confirmKey: "TRAINER_MARK_LEAVE_CONFIRM",
      })) !== "confirmed"
    )
      return;
    router.push(
      `/patients/${encodeURIComponent(patientId)}/mark?date=${value}`,
    );
  };

  const planned = async (r: MarkRow) => {
    const cur = rows[r.slot] ?? [];
    const target = plannedRows(r, true);
    // Replace-your-changes: only when something typed differs from the planned values.
    const edited = !same(cur, base[r.slot] ?? []) && !same(cur, target);
    if (
      edited &&
      (await confirm({
        titleKey: "TRAINER_MARK_REPLACE_TITLE",
        messageKey: "TRAINER_MARK_REPLACE_BODY",
        confirmKey: "TRAINER_MARK_REPLACE_CONFIRM",
      })) !== "confirmed"
    )
      return;
    update(r.slot, () => target);
    setShown((s) => ({ ...s, [r.slot]: false }));
  };
  const plannedAll = async () => {
    if (!day) return;
    const editedAny = day.trainer.some((r) => {
      const cur = rows[r.slot] ?? [];
      return (
        r.canMark &&
        !same(cur, base[r.slot] ?? []) &&
        !same(cur, plannedRows(r, true))
      );
    });
    if (
      editedAny &&
      (await confirm({
        titleKey: "TRAINER_MARK_REPLACE_TITLE",
        messageKey: "TRAINER_MARK_REPLACE_BODY",
        confirmKey: "TRAINER_MARK_REPLACE_CONFIRM",
      })) !== "confirmed"
    )
      return;
    for (const r of day.trainer)
      if (r.canMark) update(r.slot, () => plannedRows(r, true));
  };

  const errorsOf = (r: MarkRow): SetErrors[] =>
    (rows[r.slot] ?? []).map((row) =>
      row.done ? checkSet(row, r.tracking) : {},
    );
  const valid = (r: MarkRow) =>
    errorsOf(r).every((e) => !Object.keys(e).length);

  const save = async (r: MarkRow) => {
    setShown((s) => ({ ...s, [r.slot]: true }));
    const current = rows[r.slot] ?? [];
    if (!hasTick(current)) {
      setProblem((p) => ({ ...p, [r.slot]: t("TRAINER_MARK_ERROR_NO_TICK") }));
      return;
    }
    if (!valid(r)) return;
    setProblem((p) => ({ ...p, [r.slot]: "" }));
    setBusy(r.slot);
    try {
      const { data } = await apiRequest<MarkRow>("/api/trainer/mark", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: {
          patient: patientId,
          date,
          slot: r.slot,
          exercise: r.exercise,
          sets: current.map((s) => ({
            done: s.done,
            ...(usesReps(r.tracking)
              ? { reps: s.reps.trim() === "" ? null : Number(s.reps) }
              : {}),
            ...(usesWeight(r.tracking)
              ? { weight: s.weight.trim() === "" ? null : Number(s.weight) }
              : {}),
            ...(usesDuration(r.tracking)
              ? {
                  duration:
                    Number(s.hours || "0") * 60 + Number(s.minutes || "0"),
                }
              : {}),
          })),
        },
      });
      const wasLast =
        !r.personal &&
        (day?.trainer ?? [])
          .filter((x) => x.scheduled)
          .every((x) => x.slot === r.slot || x.status === "DONE");
      replaceRow(data);
      const full = current.every((s) => s.done);
      toast({
        message: t(
          wasLast
            ? "TRAINER_MARK_TOAST_DAY_COMPLETE"
            : full
              ? "TRAINER_MARK_TOAST_SAVED_ALL"
              : "TRAINER_MARK_TOAST_SAVED",
        ),
        tone: "success",
      });
    } catch (failure) {
      const code = failure instanceof AppError ? failure.code : "";
      if (code === "not_found") {
        // The assignment ended while the page was open: nothing is kept for anyone else.
        toast({ message: t("TRAINER_SCOPE_REVOKED"), tone: "error" });
        router.push("/patients");
        return;
      }
      const fields = (failure as AppError).details as
        { fields?: Record<string, string> } | undefined;
      const key =
        code === "exercise_changed"
          ? "TRAINER_MARK_ERROR_CHANGED"
          : code === "conflict"
            ? "TRAINER_MARK_ERROR_BUSY"
            : code === "validation_error" && fields?.fields?.date
              ? "TRAINER_MARK_ERROR_WINDOW"
              : code === "validation_error" && fields?.fields?.sets
                ? "TRAINER_MARK_ERROR_NO_TICK"
                : code === "validation_error" && fields?.fields
                  ? "TRAINER_MARK_ERROR_REPS"
                  : "TRAINER_MARK_ERROR_SAVE";
      // The ticks stay on screen; never a success.
      setProblem((p) => ({
        ...p,
        [r.slot]: t(
          key === "TRAINER_MARK_ERROR_REPS" ? "TRAINER_MARK_ERROR_SAVE" : key,
        ),
      }));
    } finally {
      setBusy(null);
    }
  };

  const undo = async (r: MarkRow) => {
    if (!r.marking) return;
    if (
      (await confirm({
        titleKey: "TRAINER_MARK_UNDO_TITLE",
        messageKey: "TRAINER_MARK_UNDO_BODY",
        confirmKey: "TRAINER_MARK_UNDO_CONFIRM",
      })) !== "confirmed"
    )
      return;
    setBusy(r.slot);
    try {
      const { data } = await apiRequest<MarkRow>("/api/trainer/undo", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: { log: r.marking.log },
      });
      replaceRow(data);
      toast({ message: t("TRAINER_MARK_TOAST_UNDONE"), tone: "success" });
    } catch (failure) {
      const code = failure instanceof AppError ? failure.code : "";
      // A retry after a lost answer finds it already removed: reload the day and treat it as done.
      if (code === "not_marked") {
        await load();
        toast({ message: t("TRAINER_MARK_TOAST_UNDONE"), tone: "success" });
      } else
        setProblem((p) => ({
          ...p,
          [r.slot]: t(
            code === "undo_closed"
              ? "TRAINER_MARK_ERROR_UNDO_CLOSED"
              : code === "not_your_marking"
                ? "TRAINER_MARK_ERROR_UNDO_OTHER"
                : "TRAINER_MARK_ERROR_UNDO",
          ),
        }));
    } finally {
      setBusy(null);
    }
  };

  const target = (r: MarkRow) => {
    if (r.tracking === "DURATION" && r.duration !== null)
      return t("TRAINER_MARK_TARGET_DURATION", { minutes: r.duration });
    if (r.reps !== null && r.sets !== null && r.tracking !== "REPS_ONLY")
      return (
        t("TRAINER_MARK_TARGET_SETS_REPS", { sets: r.sets, reps: r.reps }) +
        (r.weight !== null && usesWeight(r.tracking)
          ? t("TRAINER_MARK_TARGET_WEIGHT", { weight: r.weight })
          : "")
      );
    if (r.reps !== null) return t("TRAINER_MARK_TARGET_REPS", { reps: r.reps });
    return t("TRAINER_MARK_TARGET_NONE");
  };
  const statusOf = (r: MarkRow) => {
    if (!r.marking)
      return t(
        r.status === "NOT_DONE"
          ? "TRAINER_MARK_STATUS_NOT_DONE"
          : "TRAINER_MARK_STATUS_NOT_MARKED",
      );
    if (r.marking.markedBy === "Patient")
      return t("TRAINER_MARK_STATUS_BY_PATIENT");
    return t("TRAINER_MARK_STATUS_BY_YOU");
  };

  const backLink = (
    <button
      className="w-fit cursor-pointer text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={() => void back()}
      type="button"
    >
      {t("TRAINER_MARK_BACK")}
    </button>
  );

  if (future)
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        {backLink}
        <p className="text-sm">{t("TRAINER_MARK_ERROR_FUTURE")}</p>
      </div>
    );
  if (loading)
    return (
      <div className="grid gap-4">
        {backLink}
        <SkeletonTable columns={3} />
      </div>
    );
  if (error || !day) {
    const kind = (error as { kind?: string } | null)?.kind;
    const gone = kind === "not_found" || kind === "forbidden";
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        {backLink}
        <p className="text-sm">
          {t(gone ? "ERR_NOT_FOUND" : errorToLabelKey(error))}
        </p>
        {gone ? null : (
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        )}
      </div>
    );
  }

  const progress = dayProgress(
    day.trainer.map((r) => ({
      done: r.status === "DONE",
      scheduled: r.scheduled,
    })),
  );
  const row = (r: MarkRow) => {
    const list = rows[r.slot] ?? [];
    const errs = errorsOf(r);
    const isOpen = open === r.slot;
    const editable = r.canMark;
    const panel = `panel-${r.slot}`.replace(/[^\w-]/g, "_");
    return (
      <li className="rounded-lg border border-border bg-card" key={r.slot}>
        <button
          aria-controls={panel}
          aria-expanded={isOpen}
          className="flex min-h-12 w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => setOpen(isOpen ? null : r.slot)}
          type="button"
        >
          <span className="font-medium">{r.name}</span>
          {r.bodyPart ? (
            <span className="text-xs text-muted-foreground">{r.bodyPart}</span>
          ) : null}
          <span className="text-sm">{target(r)}</span>
          {r.personal ? (
            <Badge variant="info">{t("TRAINER_MARK_SET_BY_PATIENT")}</Badge>
          ) : null}
          <span className="ml-auto">
            <Badge
              variant={
                r.marking
                  ? "success"
                  : r.status === "NOT_DONE"
                    ? "destructive"
                    : "neutral"
              }
            >
              {statusOf(r)}
            </Badge>
          </span>
        </button>
        {isOpen ? (
          <div className="grid gap-3 border-t border-border p-3" id={panel}>
            {r.note ? (
              <p className="text-sm text-muted-foreground">
                {t("TRAINER_MARK_NOTE_LABEL")}: {r.note}
              </p>
            ) : null}
            {r.marking ? (
              <p className="text-xs text-muted-foreground">
                {statusOf(r)} ·{" "}
                {t("TRAINER_MARK_MARKED_META", {
                  when: formatClinicDateTime(r.marking.markedAt),
                })}
              </p>
            ) : null}
            {editable && r.marking?.markedBy === "Patient" ? (
              <p className="text-xs text-muted-foreground">
                {t("TRAINER_MARK_PATIENT_ENTRY_NOTE")}
              </p>
            ) : null}
            <table
              aria-label={t("TRAINER_MARK_SET_TABLE_ARIA", {
                exercise: r.name,
              })}
              className="w-full text-sm"
            >
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-1 pr-2 font-medium">
                    {t("TRAINER_MARK_COLUMN_SET")}
                  </th>
                  {usesReps(r.tracking) ? (
                    <th className="py-1 pr-2 font-medium">
                      {t("TRAINER_MARK_COLUMN_REPS")}
                    </th>
                  ) : null}
                  {usesWeight(r.tracking) ? (
                    <th className="py-1 pr-2 font-medium">
                      {t("TRAINER_MARK_COLUMN_WEIGHT")}
                    </th>
                  ) : null}
                  {usesDuration(r.tracking) ? (
                    <th className="py-1 pr-2 font-medium">
                      {t("TRAINER_MARK_COLUMN_DURATION")}
                    </th>
                  ) : null}
                  <th className="py-1 font-medium">
                    {t("TRAINER_MARK_COLUMN_DONE")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((s, i) => {
                  const n = i + 1;
                  const e = (shown[r.slot] && errs[i]) || {};
                  const set = (patch: Partial<SetRow>) =>
                    update(r.slot, (cur) =>
                      cur.map((x, k) => (k === i ? { ...x, ...patch } : x)),
                    );
                  return (
                    <tr
                      className={cn("align-top", s.done && "bg-success/10")}
                      key={i}
                    >
                      <td className="py-1 pr-2">
                        <span className="flex items-center gap-2">
                          {n}
                          {s.extra ||
                          (r.sets !== null &&
                            n > r.sets &&
                            allowsExtraSets(r.tracking)) ? (
                            <Badge variant="neutral">
                              {t("TRAINER_MARK_EXTRA_TAG")}
                            </Badge>
                          ) : null}
                        </span>
                      </td>
                      {usesReps(r.tracking) ? (
                        <td className="py-1 pr-2">
                          <Input
                            aria-invalid={e.reps ? true : undefined}
                            aria-label={t("TRAINER_MARK_REPS_ARIA", { set: n })}
                            placeholder={t("TRAINER_MARK_REPS_PLACEHOLDER")}
                            className={cell}
                            disabled={!editable}
                            inputMode="numeric"
                            onChange={(ev) => set({ reps: ev.target.value })}
                            value={s.reps}
                          />
                          {e.reps ? (
                            <p
                              className="text-xs text-destructive"
                              role="alert"
                            >
                              {t("TRAINER_MARK_ERROR_REPS")}
                            </p>
                          ) : null}
                        </td>
                      ) : null}
                      {usesWeight(r.tracking) ? (
                        <td className="py-1 pr-2">
                          <Input
                            aria-invalid={e.weight ? true : undefined}
                            aria-label={t("TRAINER_MARK_WEIGHT_ARIA", {
                              set: n,
                            })}
                            placeholder={t("TRAINER_MARK_WEIGHT_PLACEHOLDER")}
                            className={cell}
                            disabled={!editable}
                            inputMode="decimal"
                            onChange={(ev) => set({ weight: ev.target.value })}
                            value={s.weight}
                          />
                          {e.weight ? (
                            <p
                              className="text-xs text-destructive"
                              role="alert"
                            >
                              {t("TRAINER_MARK_ERROR_WEIGHT")}
                            </p>
                          ) : null}
                        </td>
                      ) : null}
                      {usesDuration(r.tracking) ? (
                        <td className="py-1 pr-2">
                          <span className="flex items-center gap-1">
                            <Input
                              aria-label={t("TRAINER_MARK_HOURS_ARIA", {
                                set: n,
                              })}
                              placeholder={t("TRAINER_MARK_HOURS_PLACEHOLDER")}
                              className="h-11 w-16 md:h-9"
                              disabled={!editable}
                              inputMode="numeric"
                              onChange={(ev) => set({ hours: ev.target.value })}
                              value={s.hours}
                            />
                            {t("TRAINER_MARK_HOURS_UNIT")}
                            <Input
                              aria-label={t("TRAINER_MARK_MINUTES_ARIA", {
                                set: n,
                              })}
                              placeholder={t(
                                "TRAINER_MARK_MINUTES_PLACEHOLDER",
                              )}
                              className="h-11 w-16 md:h-9"
                              disabled={!editable}
                              inputMode="numeric"
                              onChange={(ev) =>
                                set({ minutes: ev.target.value })
                              }
                              value={s.minutes}
                            />
                            {t("TRAINER_MARK_MINUTES_UNIT")}
                          </span>
                          {e.duration ? (
                            <p
                              className="text-xs text-destructive"
                              role="alert"
                            >
                              {t("TRAINER_MARK_ERROR_DURATION")}
                            </p>
                          ) : null}
                        </td>
                      ) : null}
                      <td className="py-1">
                        <span className="flex items-center gap-2">
                          <Checkbox
                            aria-label={t("TRAINER_MARK_DONE_ARIA", { set: n })}
                            checked={s.done}
                            className="size-6"
                            disabled={!editable}
                            onChange={(ev) => set({ done: ev.target.checked })}
                          />
                          {editable && s.extra ? (
                            <button
                              aria-label={t("TRAINER_MARK_REMOVE_SET_ARIA", {
                                set: n,
                              })}
                              className="min-h-8 cursor-pointer px-2 text-muted-foreground hover:text-foreground"
                              onClick={() =>
                                update(r.slot, (cur) =>
                                  cur.filter((_, k) => k !== i),
                                )
                              }
                              type="button"
                            >
                              ×
                            </button>
                          ) : null}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {editable ? (
              <div className="flex flex-wrap items-center gap-2">
                {allowsExtraSets(r.tracking) ? (
                  <>
                    <LabelButton
                      disabled={list.length >= MAX_SETS}
                      labelKey="TRAINER_MARK_ADD_SET"
                      onClick={() =>
                        update(r.slot, (cur) => [
                          ...cur,
                          {
                            ...(cur[cur.length - 1] ?? blank(true)),
                            done: false,
                            extra: r.sets !== null && cur.length >= r.sets,
                          },
                        ])
                      }
                      variant="outline"
                    />
                    {list.length >= MAX_SETS ? (
                      <span className="text-xs text-muted-foreground">
                        {t("TRAINER_MARK_ADD_SET_MAX")}
                      </span>
                    ) : null}
                  </>
                ) : null}
                <LabelButton
                  disabled={busy !== null}
                  labelKey="TRAINER_MARK_MARK_ALL_EXERCISE"
                  onClick={() => void planned(r)}
                  variant="outline"
                />
                <button
                  aria-label={t("TRAINER_MARK_SAVE_ARIA", { exercise: r.name })}
                  className="inline-flex min-h-12 cursor-pointer items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 md:min-h-10"
                  disabled={busy !== null}
                  onClick={() => void save(r)}
                  type="button"
                >
                  {t("TRAINER_MARK_SAVE")}
                </button>
                {r.canUndo && r.marking ? (
                  <button
                    aria-label={t("TRAINER_MARK_UNDO_ARIA", {
                      exercise: r.name,
                    })}
                    className="inline-flex min-h-12 cursor-pointer items-center rounded-md border border-border px-4 text-sm hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 md:min-h-10"
                    disabled={busy !== null}
                    onClick={() => void undo(r)}
                    type="button"
                  >
                    {t("TRAINER_MARK_UNDO")}
                  </button>
                ) : null}
              </div>
            ) : null}
            {problem[r.slot] ? (
              <p className="text-sm text-destructive" role="alert">
                {problem[r.slot]}
              </p>
            ) : null}
          </div>
        ) : null}
      </li>
    );
  };

  const markable = day.canMark && day.trainer.some((r) => r.canMark);
  return (
    <div className="grid min-w-0 gap-4 pb-24 md:pb-0">
      {backLink}
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t("TRAINER_MARK_TITLE")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("TRAINER_MARK_SUBTITLE", { patient: patientId, date })}
        </p>
      </header>
      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <div className="grid gap-4">
          {!day.canMark ? (
            <p className="text-sm text-muted-foreground">
              {t("TRAINER_MARK_READ_ONLY")}
            </p>
          ) : null}
          <section
            aria-label={t("TRAINER_MARK_TRAINER_SECTION")}
            className="grid gap-2"
          >
            <h2 className="text-lg font-semibold">
              {t("TRAINER_MARK_TRAINER_SECTION")}
            </h2>
            {day.trainer.length ? (
              <ul className="grid gap-2">{day.trainer.map(row)}</ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("TRAINER_MARK_EMPTY_TRAINER")}
              </p>
            )}
          </section>
          {day.personal.length ? (
            <section
              aria-label={t("TRAINER_MARK_PERSONAL_SECTION")}
              className="grid gap-2"
            >
              <h2 className="text-lg font-semibold">
                {t("TRAINER_MARK_PERSONAL_SECTION")}
              </h2>
              <ul className="grid gap-2">{day.personal.map(row)}</ul>
            </section>
          ) : null}
        </div>
        <Card className="grid h-fit content-start gap-3 p-4 lg:sticky lg:top-4">
          <label className="grid gap-1 text-sm">
            {t("TRAINER_MARK_DATE_LABEL")}
            <Input
              className="h-11 md:h-9"
              max={today}
              onChange={(e) => void goDate(e.target.value)}
              type="date"
              value={date}
            />
          </label>
          <p className="text-lg font-semibold">
            {t("TRAINER_MARK_PROGRESS", {
              done: progress.done,
              total: progress.total,
            })}
          </p>
          {day.focus ? (
            <p className="text-sm text-muted-foreground">
              {t("TRAINER_MARK_FOCUS", { focus: day.focus })}
            </p>
          ) : null}
          {markable ? (
            <LabelButton
              disabled={busy !== null}
              labelKey="TRAINER_MARK_MARK_ALL_DAY"
              onClick={() => void plannedAll()}
              variant="outline"
            />
          ) : null}
        </Card>
      </div>
    </div>
  );
}
