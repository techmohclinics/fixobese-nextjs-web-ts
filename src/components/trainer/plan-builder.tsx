"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError, errorToLabelKey } from "@/lib/errors/app-error";
import type { ExerciseRow, FocusRow } from "@/lib/masters/activity";
import { clinicToday } from "@/lib/patient/datetime";
import type { PersonalPlan, PlanSummary } from "@/lib/patient/workout-plan";
import {
  MAX_DAY_EXERCISES,
  MAX_NOTE,
  MAX_PLAN_NAME,
  MAX_WEEKS,
  MIN_WEEKS,
  blankDay,
  dateOfDay,
  dayKey,
  daysBody,
  planEndDate,
  planProblems,
  rowFrom,
  shortDay,
  stateDaysFrom,
  stateFromPlan,
  weekCaption,
  type BuilderPlan,
  type DayOut,
  type DayState,
  type PlanDefaults,
  type PlanState,
  type PlanTemplate,
  type Problem,
} from "@/lib/trainer/plan-builder";
import { useConfirm } from "@/providers/confirm-provider";
import { useToast } from "@/providers/toast-provider";
import {
  EndPlanDialog,
  ExtendPlanDialog,
} from "@/components/patient/plan-actions";
import PlanCopyDialog, {
  type CopyRequest,
} from "@/components/trainer/plan-copy-dialog";
import PlanDayEditor from "@/components/trainer/plan-day-editor";
import TrainerExerciseForm from "@/components/trainer/trainer-exercise-form";
import PlanExercisePicker, {
  libraryTracking,
} from "@/components/trainer/plan-exercise-picker";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Radio from "@/components/ui/radio";
import Select from "@/components/ui/select";
import { SkeletonTable } from "@/components/ui/skeleton-variants";

type Errors = { name?: string; start?: string; weeks?: string };
type StartFrom = "blank" | "last" | "other";
const WEEK_ROWS = [1, 2, 3, 4, 5, 6, 7];
const weekdayName = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  });
const hasContent = (days: Record<string, DayState>, weeks: number) =>
  Object.entries(days).some(
    ([k, d]) =>
      Number(k.split("-")[0]) <= weeks && (d.rows.length > 0 || d.focus !== ""),
  );

/**
 * The plan builder (TRN-014 to TRN-022): details, weeks and days, exercises with their targets,
 * copy, save draft, preview and publish; and, for a published plan, editing from today on, End
 * plan and Extend plan. The ERP checks every rule and keeps the history; this screen checks
 * the same rules first so most mistakes never leave the page.
 */
export default function PlanBuilder({
  canAddExercise = false,
  canEnd,
  trainerName = "",
  patientId,
  planId,
}: {
  patientId: string;
  planId: string | null;
  /** `workout_plan.end`. */
  canEnd: boolean;
  /** `exercise.add`: "+ New exercise" in the picker. */
  canAddExercise?: boolean;
  trainerName?: string;
}) {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const confirm = useConfirm();
  const { toast } = useToast();
  const today = clinicToday();
  const search = useSearchParams();
  const copyId = search.get("copy");
  const copyWeek = Number(search.get("week") ?? 1);
  const copyDay = Number(search.get("day") ?? 1);
  const copyDone = useRef(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [patientName, setPatientName] = useState<string | null>(null);
  const [library, setLibrary] = useState<ExerciseRow[]>([]);
  const [bodyParts, setBodyParts] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [libraryFailed, setLibraryFailed] = useState(false);
  const [focuses, setFocuses] = useState<FocusRow[]>([]);
  const [plan, setPlan] = useState<BuilderPlan | null>(null);
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [form, setForm] = useState<PlanState | null>(null);
  const [baseline, setBaseline] = useState("");
  const [week, setWeek] = useState(1);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [problems, setProblems] = useState<Problem[]>([]);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{
    text: string;
    stale: boolean;
  } | null>(null);
  const [picker, setPicker] = useState<{ week: number; day: number } | null>(
    null,
  );
  const [copy, setCopy] = useState<{
    kind: "day" | "week";
    week: number;
    day: number;
  } | null>(null);
  const [copyBusy, setCopyBusy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [copyUndo, setCopyUndo] = useState<Record<string, DayState> | null>(
    null,
  );
  const [removed, setRemoved] = useState<{
    week: number;
    day: number;
    index: number;
    row: DayState["rows"][number];
  } | null>(null);
  const [announce, setAnnounce] = useState("");
  const [startFrom, setStartFrom] = useState<StartFrom>("blank");
  const [otherPatient, setOtherPatient] = useState("");
  const [otherPatients, setOtherPatients] = useState<
    { patientId: string; name: string | null }[]
  >([]);
  const [otherPlans, setOtherPlans] = useState<PlanSummary[]>([]);
  const [startNote, setStartNote] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"end" | "extend" | null>(null);
  const removeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const libraryMap = useMemo(
    () =>
      new Map(
        library.map((e) => [
          e.id,
          { name: e.name, bodyPart: e.bodyPart, tracking: libraryTracking(e) },
        ]),
      ),
    [library],
  );
  const activeFocuses = useMemo(
    () =>
      focuses
        .filter((f) => f.active)
        .sort((a, b) => a.order - b.order)
        .map((f) => f.name),
    [focuses],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [lib, foc, who] = await Promise.all([
        apiRequest<{
          rows: ExerciseRow[];
          options?: { bodyParts: string[] };
        }>("/api/masters/exercises")
          .then((r) => {
            setBodyParts(r.data.options?.bodyParts ?? []);
            return r.data.rows;
          })
          .catch(() => null),
        apiRequest<{ rows: FocusRow[] }>("/api/masters/workout-focuses")
          .then((r) => r.data.rows)
          .catch(() => []),
        apiRequest<{ header: { name: string } }>(
          `/api/patients/${encodeURIComponent(patientId)}`,
        )
          .then((r) => r.data.header.name)
          .catch(() => null),
      ]);
      setLibrary(lib ?? []);
      setLibraryFailed(lib === null);
      setFocuses(foc);
      setPatientName(who);
      if (planId) {
        const { data } = await apiRequest<BuilderPlan>(
          `/api/trainer/plans/${encodeURIComponent(planId)}`,
        );
        if (data.patient !== patientId)
          throw new AppError({
            kind: "not_found",
            code: "not_found",
            status: 404,
          });
        const state = stateFromPlan(data);
        setPlan(data);
        setForm(state);
        setBaseline(JSON.stringify(state));
        const first = data.canEditFrom ?? data.startDate;
        const index = Math.floor(
          (Date.parse(first) - Date.parse(data.startDate)) / 86_400_000 / 7,
        );
        setWeek(Math.min(Math.max(index + 1, 1), data.weeks));
      } else {
        const [d, list] = await Promise.all([
          apiRequest<PlanDefaults>("/api/trainer/plans/defaults", {
            params: { patient: patientId },
          }),
          apiRequest<{ plans: PlanSummary[] }>(
            `/api/patients/${encodeURIComponent(patientId)}/workout-plans`,
          )
            .then((r) => (Array.isArray(r.data?.plans) ? r.data.plans : []))
            .catch((): PlanSummary[] => []),
        ]);
        const state: PlanState = {
          planName: "",
          startDate: d.data.startDate,
          weeks: d.data.weeks,
          days: {},
        };
        setPlan(null);
        setPlans(list);
        setForm(state);
        setBaseline(JSON.stringify(state));
      }
      setBanner(null);
    } catch (failure) {
      setLoadError(failure);
    } finally {
      setLoading(false);
    }
  }, [patientId, planId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  const dirty = form !== null && JSON.stringify(form) !== baseline;
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  useEffect(
    () => () => {
      if (removeTimer.current) clearTimeout(removeTimer.current);
    },
    [],
  );

  const published = plan?.status === "Published";
  const lockedBefore = published ? (plan?.canEditFrom ?? "9999-12-31") : null;
  const readOnlyAll = published && plan?.canEditFrom === null;
  const dayLocked = (w: number, d: number) =>
    lockedBefore !== null &&
    form !== null &&
    dateOfDay(form.startDate, w, d) < lockedBefore;
  const dayOf = (f: PlanState, w: number, d: number) =>
    f.days[dayKey(w, d)] ?? blankDay();

  const edit = (fn: (f: PlanState) => PlanState) => {
    setForm((f) => (f ? fn(f) : f));
    setCopyUndo(null);
  };
  const setDay = (w: number, d: number, next: DayState) =>
    edit((f) => ({ ...f, days: { ...f.days, [dayKey(w, d)]: next } }));

  // "Copy into plan" from the patient's Personal plan (TRN-010): the exercise arrives as an
  // unsaved row on the chosen day; the trainer reviews it and saves as usual.
  useEffect(() => {
    if (!copyId || copyDone.current || loading || !form) return;
    copyDone.current = true;
    void (async () => {
      let name = "";
      try {
        const { data } = await apiRequest<PersonalPlan>(
          `/api/patients/${encodeURIComponent(patientId)}/personal-plan`,
        );
        const item = data.exercises.find((e) => e.id === copyId);
        if (!item) throw new Error("gone");
        name = item.name;
        const lib = library.find((e) => e.id === item.name && e.active);
        const tracking = lib ? libraryTracking(lib) : null;
        if (!lib || !tracking) {
          setBanner({
            text: t("TRAINER_PERSONAL_COPY_INACTIVE", { exercise: name }),
            stale: false,
          });
          return;
        }
        const w = copyWeek >= 1 && copyWeek <= form.weeks ? copyWeek : 1;
        const d = copyDay >= 1 && copyDay <= 7 ? copyDay : 1;
        const day = dayOf(form, w, d);
        if (
          day.rest ||
          dayLocked(w, d) ||
          day.rows.length >= MAX_DAY_EXERCISES ||
          day.rows.some((r) => r.exercise === lib.id)
        ) {
          setBanner({
            text: t("TRAINER_PERSONAL_COPY_NOT_ADDED", { exercise: name }),
            stale: false,
          });
          return;
        }
        const cut = (item.note ?? "").length > MAX_NOTE;
        const row = rowFrom({
          row: null,
          exercise: lib.id,
          name: lib.name,
          bodyPart: lib.bodyPart,
          tracking,
          sets: item.sets ?? lib.sets,
          reps:
            item.reps === null
              ? lib.reps
              : Math.min(Math.max(item.reps, 1), 200),
          weight: item.weight ?? lib.weight,
          duration: item.duration ?? lib.duration,
          note: item.note ? item.note.slice(0, MAX_NOTE) : null,
        });
        setDay(w, d, { ...day, rows: [...day.rows, row] });
        setWeek(w);
        const date = dateOfDay(form.startDate, w, d);
        setOpenDay(date);
        toast({
          message: t("TRAINER_PERSONAL_COPY_ADDED", {
            exercise: lib.name,
            week: w,
            weekday: weekdayName(date),
          }),
          tone: "success",
        });
        if (cut)
          toast({ message: t("TRAINER_PERSONAL_COPY_NOTE_CUT"), tone: "info" });
      } catch {
        setBanner({
          text: t("TRAINER_PERSONAL_COPY_NOT_ADDED", {
            exercise: name || t("TRAINER_PERSONAL_COPY_TITLE"),
          }),
          stale: false,
        });
      } finally {
        window.history.replaceState(
          null,
          "",
          `/patients/${encodeURIComponent(patientId)}/plan${planId ? `?plan=${encodeURIComponent(planId)}` : ""}`,
        );
      }
    })();
  });

  const leaveOk = async () =>
    !dirty ||
    (await confirm({
      titleKey: "TRAINER_PLAN_BUILDER_LEAVE_TITLE",
      messageKey: "TRAINER_PLAN_BUILDER_LEAVE_BODY",
      confirmKey: "TRAINER_PLAN_BUILDER_LEAVE_CONFIRM",
    })) === "confirmed";
  const back = async () => {
    if (await leaveOk())
      router.push(`/patients/${encodeURIComponent(patientId)}`);
  };

  const setWeeks = async (raw: string) => {
    if (!form) return;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < MIN_WEEKS || n > MAX_WEEKS) {
      setErrors((e) => ({
        ...e,
        weeks: t("TRAINER_PLAN_BUILDER_ERROR_WEEKS"),
      }));
      return;
    }
    setErrors((e) => ({ ...e, weeks: undefined }));
    if (n < form.weeks) {
      const cut = Object.fromEntries(
        Object.entries(form.days).filter(([k]) => Number(k.split("-")[0]) > n),
      );
      if (
        hasContent(cut, MAX_WEEKS) &&
        (await confirm({
          titleKey: "TRAINER_PLAN_BUILDER_WEEKS_REMOVE_TITLE",
          messageKey: "TRAINER_PLAN_BUILDER_WEEKS_REMOVE_BODY",
          confirmKey: "TRAINER_PLAN_BUILDER_WEEKS_REMOVE_CONFIRM",
        })) !== "confirmed"
      )
        return;
    }
    edit((f) => ({
      ...f,
      weeks: n,
      days: Object.fromEntries(
        Object.entries(f.days).filter(([k]) => Number(k.split("-")[0]) <= n),
      ),
    }));
    setWeek((w) => Math.min(w, n));
  };

  /* ----- start from ----- */
  const applyTemplate = (tpl: PlanTemplate) => {
    if (!form) return;
    const days = stateDaysFrom(
      tpl.days.filter((d) => d.week <= form.weeks),
      libraryMap,
    );
    edit((f) => ({
      ...f,
      planName: f.planName || (tpl.name ?? "").slice(0, MAX_PLAN_NAME),
      days,
    }));
    setStartNote(
      tpl.inactive.length
        ? t("TRAINER_PLAN_BUILDER_START_INACTIVE", {
            names: tpl.inactive.join(", "),
          })
        : null,
    );
  };
  const askReplace = async () =>
    !form ||
    !hasContent(form.days, form.weeks) ||
    (await confirm({
      titleKey: "TRAINER_PLAN_BUILDER_START_REPLACE_TITLE",
      messageKey: "TRAINER_PLAN_BUILDER_START_REPLACE_BODY",
      confirmKey: "TRAINER_PLAN_BUILDER_START_REPLACE_CONFIRM",
    })) === "confirmed";
  const fetchTemplate = async (source: string) => {
    try {
      const { data } = await apiRequest<PlanTemplate>(
        "/api/trainer/plans/template",
        { params: { patient: patientId, source } },
      );
      if (data.found) applyTemplate(data);
      setBanner(null);
    } catch {
      setBanner({ text: t("TRAINER_PLAN_BUILDER_START_ERROR"), stale: false });
    }
  };
  const chooseStart = async (next: StartFrom) => {
    if (next === startFrom) return;
    if (!(await askReplace())) return;
    setStartFrom(next);
    setStartNote(null);
    setOtherPatient("");
    setOtherPlans([]);
    if (next === "blank") edit((f) => ({ ...f, days: {} }));
    if (next === "last") await fetchTemplate("last");
    if (next === "other" && !otherPatients.length) {
      try {
        const { data } = await apiRequest<{
          rows: { patientId: string; name: string | null }[];
        }>("/api/trainer/patients", {
          params: { planStatus: "all", page: 1, pageSize: 500 },
        });
        setOtherPatients(data.rows.filter((r) => r.patientId !== patientId));
      } catch {
        setBanner({
          text: t("TRAINER_PLAN_BUILDER_START_ERROR"),
          stale: false,
        });
      }
    }
  };
  const chooseOtherPatient = async (id: string) => {
    setOtherPatient(id);
    setOtherPlans([]);
    if (!id) return;
    try {
      const { data } = await apiRequest<{ plans: PlanSummary[] }>(
        `/api/patients/${encodeURIComponent(id)}/workout-plans`,
      );
      setOtherPlans(
        (Array.isArray(data?.plans) ? data.plans : []).filter(
          (p) => p.status === "Published",
        ),
      );
    } catch {
      setBanner({ text: t("TRAINER_PLAN_BUILDER_START_ERROR"), stale: false });
    }
  };

  /* ----- saving ----- */
  const basicErrors = (f: PlanState): Errors => {
    const e: Errors = {};
    const name = f.planName.trim();
    if (!name || name.length > MAX_PLAN_NAME)
      e.name = t("TRAINER_PLAN_BUILDER_ERROR_NAME");
    const startChanged = !plan || plan.startDate !== f.startDate;
    if (startChanged && f.startDate < today)
      e.start = t("TRAINER_PLAN_BUILDER_ERROR_START_PAST");
    if (
      !Number.isInteger(f.weeks) ||
      f.weeks < MIN_WEEKS ||
      f.weeks > MAX_WEEKS
    )
      e.weeks = t("TRAINER_PLAN_BUILDER_ERROR_WEEKS");
    return e;
  };
  const failure = (error: unknown) => {
    const code = error instanceof AppError ? error.code : "";
    if (code === "not_found") {
      // The assignment ended while the builder was open (TRN-002).
      toast({ message: t("TRAINER_SCOPE_REVOKED"), tone: "error" });
      router.push("/patients");
      return { text: t("TRAINER_SCOPE_REVOKED"), stale: false };
    }
    const fields = (error as AppError).details as
      { fields?: Record<string, string> } | undefined;
    const f = fields?.fields ?? {};
    if (code === "conflict" && !Object.keys(f).length)
      return { text: t("TRAINER_PLAN_BUILDER_ERROR_STALE"), stale: true };
    if (code === "workout_plan_published")
      return { text: t("TRAINER_PLAN_BUILDER_ERROR_PUBLISHED"), stale: true };
    if (code === "workout_plan_ended")
      return { text: t("TRAINER_PLAN_BUILDER_ERROR_ENDED"), stale: true };
    if (code === "workout_plan_not_running")
      return { text: t("TRAINER_PLAN_BUILDER_ERROR_NOT_RUNNING"), stale: true };
    if (code === "validation_error") {
      if (f.trainer)
        return {
          text: t("TRAINER_PLAN_BUILDER_ERROR_NO_TRAINER"),
          stale: false,
        };
      if (f.start_date) {
        setErrors((e) => ({
          ...e,
          start: t("TRAINER_PLAN_BUILDER_ERROR_START_OVERLAP"),
        }));
        return {
          text: t("TRAINER_PLAN_BUILDER_ERROR_START_OVERLAP"),
          stale: false,
        };
      }
      if (f.plan_name)
        return { text: t("TRAINER_PLAN_BUILDER_ERROR_NAME"), stale: false };
      if (f.weeks)
        return { text: t("TRAINER_PLAN_BUILDER_ERROR_WEEKS"), stale: false };
      if (published && Object.keys(f).some((k) => /^week\d+\.day\d+$/.test(k)))
        return {
          text: t("TRAINER_PLAN_BUILDER_ERROR_PAST_DAYS"),
          stale: false,
        };
    }
    return {
      text: t(
        code ? "TRAINER_PLAN_BUILDER_ERROR_SAVE" : errorToLabelKey(error),
      ),
      stale: false,
    };
  };
  const adopt = (p: BuilderPlan) => {
    const state = stateFromPlan(p);
    setPlan(p);
    setForm(state);
    setBaseline(JSON.stringify(state));
    setCopyUndo(null);
  };

  /** Saves the draft; returns the saved plan, or null with the reason on screen. */
  const saveDraft = async (strict: boolean): Promise<BuilderPlan | null> => {
    if (!form) return null;
    const e = basicErrors(form);
    setErrors(e);
    const rowProblems = planProblems(form, false).filter(
      (p) => p.code === "ROW",
    );
    if (Object.keys(e).length || rowProblems.length) {
      setShowErrors(true);
      setProblems(strict ? planProblems(form) : rowProblems);
      return null;
    }
    const { data } = await apiRequest<BuilderPlan>("/api/trainer/plans/save", {
      method: "POST",
      body: {
        patient: patientId,
        ...(plan ? { plan: plan.id, modified: plan.modified } : {}),
        planName: form.planName.trim(),
        startDate: form.startDate,
        weeks: form.weeks,
        days: daysBody(form),
      },
    });
    adopt(data);
    if (!planId)
      window.history.replaceState(
        null,
        "",
        `/patients/${encodeURIComponent(patientId)}/plan?plan=${encodeURIComponent(data.id)}`,
      );
    return data;
  };
  const onSaveDraft = async () => {
    setBusy(true);
    setBanner(null);
    try {
      const saved = await saveDraft(false);
      if (saved) {
        setProblems([]);
        toast({
          message: t("TRAINER_PLAN_BUILDER_TOAST_DRAFT"),
          tone: "success",
        });
      }
    } catch (error) {
      setBanner(failure(error));
    } finally {
      setBusy(false);
    }
  };

  const onPublish = async () => {
    if (!form) return;
    const e = basicErrors(form);
    const list = planProblems(form);
    setErrors(e);
    setShowErrors(true);
    setProblems(list);
    if (Object.keys(e).length || list.length) return;
    if (
      (await confirm({
        titleKey: "TRAINER_PLAN_BUILDER_PUBLISH_TITLE",
        messageKey: "TRAINER_PLAN_BUILDER_PUBLISH_BODY",
        confirmKey: "TRAINER_PLAN_BUILDER_PUBLISH_CONFIRM",
      })) !== "confirmed"
    )
      return;
    setBusy(true);
    setBanner(null);
    try {
      const saved = dirty || !plan ? await saveDraft(true) : plan;
      if (!saved) return;
      await apiRequest("/api/trainer/plans/publish", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: { plan: saved.id, modified: saved.modified },
      });
      // The toast only after the ERP confirmed.
      toast({
        message: t("TRAINER_PLAN_BUILDER_TOAST_PUBLISHED"),
        tone: "success",
      });
      setBaseline(JSON.stringify(form));
      router.push(`/patients/${encodeURIComponent(patientId)}`);
    } catch (error) {
      setBanner(failure(error));
    } finally {
      setBusy(false);
    }
  };

  const onSaveEdit = async () => {
    if (!form || !plan) return;
    const e = basicErrors(form);
    const list = planProblems(form).filter((p) => !dayLocked(p.week, p.day));
    setErrors(e);
    setShowErrors(true);
    setProblems(list);
    if (Object.keys(e).length || list.length) return;
    setBusy(true);
    setBanner(null);
    try {
      const { data } = await apiRequest<{
        changed: boolean;
        plan: BuilderPlan;
      }>("/api/trainer/plans/edit", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: {
          plan: plan.id,
          modified: plan.modified,
          planName: form.planName.trim(),
          days: daysBody(form, { fromDate: plan.canEditFrom }),
        },
      });
      adopt(data.plan);
      toast({
        message: t(
          data.changed
            ? "TRAINER_PLAN_BUILDER_TOAST_EDITED"
            : "TRAINER_PLAN_BUILDER_TOAST_NO_CHANGE",
        ),
        tone: "success",
      });
    } catch (error) {
      // The trainer's edits stay on the page until they choose Reload.
      setBanner(failure(error));
    } finally {
      setBusy(false);
    }
  };

  /* ----- exercises ----- */
  const addExercises = (picked: ExerciseRow[]) => {
    if (!picker || !form) return;
    const day = dayOf(form, picker.week, picker.day);
    const rows = picked.map((e) =>
      rowFrom({
        row: null,
        exercise: e.id,
        name: e.name,
        bodyPart: e.bodyPart,
        tracking: libraryTracking(e),
        sets: e.sets,
        reps: e.reps,
        weight: e.weight,
        duration: e.duration,
        note: null,
      }),
    );
    setDay(picker.week, picker.day, { ...day, rows: [...day.rows, ...rows] });
    setPicker(null);
  };
  const move = (w: number, d: number, index: number, delta: -1 | 1) => {
    if (!form) return;
    const day = dayOf(form, w, d);
    const rows = [...day.rows];
    const [r] = rows.splice(index, 1);
    rows.splice(index + delta, 0, r);
    setDay(w, d, { ...day, rows });
    setAnnounce(
      t("TRAINER_PLAN_BUILDER_MOVED", {
        exercise: r.name,
        position: index + delta + 1,
        total: rows.length,
      }),
    );
  };
  const remove = (w: number, d: number, index: number) => {
    if (!form) return;
    const day = dayOf(form, w, d);
    const row = day.rows[index];
    setDay(w, d, { ...day, rows: day.rows.filter((_, i) => i !== index) });
    setRemoved({ week: w, day: d, index, row });
    if (removeTimer.current) clearTimeout(removeTimer.current);
    removeTimer.current = setTimeout(() => setRemoved(null), 5000);
  };
  const undoRemove = () => {
    if (!removed || !form) return;
    const day = dayOf(form, removed.week, removed.day);
    const rows = [...day.rows];
    rows.splice(Math.min(removed.index, rows.length), 0, removed.row);
    setDay(removed.week, removed.day, { ...day, rows });
    setRemoved(null);
  };
  const changeDay = async (w: number, d: number, next: DayState) => {
    if (!form) return;
    const cur = dayOf(form, w, d);
    if (
      next.rest &&
      !cur.rest &&
      (cur.rows.length || cur.focus) &&
      (await confirm({
        titleKey: "TRAINER_PLAN_BUILDER_REST_CONFIRM_TITLE",
        messageKey: "TRAINER_PLAN_BUILDER_REST_CONFIRM_BODY",
        confirmKey: "TRAINER_PLAN_BUILDER_REST_CONFIRM",
      })) !== "confirmed"
    )
      return;
    setDay(w, d, next.rest ? { rest: true, focus: "", rows: [] } : next);
  };

  /* ----- copy ----- */
  const doCopy = async (req: CopyRequest) => {
    if (!form || !copy) return;
    setCopyBusy(true);
    setCopyError(null);
    try {
      const { data } = await apiRequest<DayOut[]>("/api/trainer/plans/copy", {
        method: "POST",
        body: {
          weeks: form.weeks,
          days: daysBody(form),
          copy: {
            kind: req.kind,
            fromWeek: copy.week,
            ...(req.kind === "day" ? { fromDay: copy.day } : {}),
            allWeeks: req.allWeeks,
            toDays: req.toDays,
            toWeeks: req.toWeeks,
            increaseReps: req.increaseReps,
            increaseWeight: req.increaseWeight,
          },
        },
      });
      const targets = new Set<string>();
      if (req.kind === "day") {
        req.toDays.forEach((x) => targets.add(dayKey(x.week, x.day)));
        if (req.allWeeks)
          for (let w = 1; w <= form.weeks; w++)
            if (w !== copy.week) targets.add(dayKey(w, copy.day));
      } else
        req.toWeeks.forEach((w) => {
          for (let d = 1; d <= 7; d++) targets.add(dayKey(w, d));
        });
      const replaced = stateDaysFrom(
        data.filter(
          (x) =>
            targets.has(dayKey(x.week, x.day)) && !dayLocked(x.week, x.day),
        ),
        libraryMap,
      );
      const before = form.days;
      setForm({ ...form, days: { ...form.days, ...replaced } });
      setCopyUndo(before);
      setCopy(null);
      toast({ message: t("TRAINER_PLAN_BUILDER_COPY_DONE"), tone: "success" });
    } catch (error) {
      const code = error instanceof AppError ? error.code : "";
      setCopyError(
        t(
          code === "validation_error"
            ? "TRAINER_PLAN_BUILDER_COPY_ERROR_LIMIT"
            : "TRAINER_PLAN_BUILDER_COPY_ERROR",
        ),
      );
    } finally {
      setCopyBusy(false);
    }
  };

  const jump = (p: Problem) => {
    if (!form) return;
    setPreview(false);
    setWeek(p.week);
    const date = dateOfDay(form.startDate, p.week, p.day);
    setOpenDay(date);
    setTimeout(
      () =>
        document
          .getElementById(`plan-day-${date}`)
          ?.scrollIntoView({ block: "center" }),
      50,
    );
  };

  /* ----- render ----- */
  const backLink = (
    <button
      className="w-fit cursor-pointer text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={() => void back()}
      type="button"
    >
      {t("TRAINER_PLAN_BUILDER_BACK")}
    </button>
  );
  if (loading)
    return (
      <div className="grid gap-4">
        {backLink}
        <SkeletonTable columns={3} />
      </div>
    );
  if (loadError || !form) {
    const kind = (loadError as { kind?: string } | null)?.kind;
    const gone = kind === "not_found" || kind === "forbidden";
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        {backLink}
        <p className="text-sm">
          {t(gone ? "ERR_NOT_FOUND" : "TRAINER_PLAN_BUILDER_LOAD_ERROR")}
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

  const endDate = planEndDate(form.startDate, form.weeks);
  const weekNumbers = Array.from({ length: form.weeks }, (_, i) => i + 1);
  const primary =
    "inline-flex min-h-12 cursor-pointer items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 md:min-h-10";
  const secondary =
    "inline-flex min-h-12 cursor-pointer items-center rounded-md border border-border px-4 text-sm hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 md:min-h-10";
  const lastPlan = plans.some((p) => p.status === "Published");

  return (
    <div className="grid min-w-0 gap-4 pb-28 md:pb-0">
      {backLink}
      <header className="grid gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">
            {t(
              plan
                ? "TRAINER_PLAN_BUILDER_TITLE_EDIT"
                : "TRAINER_PLAN_BUILDER_TITLE_NEW",
            )}
          </h1>
          {plan ? (
            <Badge variant={published ? "success" : "neutral"}>
              {t(
                published
                  ? "TRAINER_PLAN_BUILDER_STATUS_PUBLISHED"
                  : "TRAINER_PLAN_BUILDER_STATUS_DRAFT",
              )}
            </Badge>
          ) : null}
          {published && form.startDate > today ? (
            <Badge variant="info">
              {t("TRAINER_PLAN_BUILDER_STARTS_ON", {
                date: shortDay(form.startDate),
              })}
            </Badge>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {t("TRAINER_PLAN_BUILDER_SUBTITLE", {
            patient: patientName ?? patientId,
          })}
        </p>
        {plan?.trainerName ? (
          <p className="text-xs text-muted-foreground">
            {t("TRAINER_PLAN_BUILDER_TRAINER_LINE", { name: plan.trainerName })}
          </p>
        ) : null}
        {plan?.editedByAdmin && plan.editedBy ? (
          <p className="text-xs text-muted-foreground">
            {t("TRAINER_PLAN_BUILDER_EDITED_BY_ADMIN", { name: plan.editedBy })}
          </p>
        ) : null}
        {published && plan && (plan.canEnd || plan.canExtend) ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {plan.canExtend ? (
              <LabelButton
                labelKey="ADMIN_PLAN_EXTEND_BUTTON"
                onClick={() => setDialog("extend")}
                variant="outline"
              />
            ) : null}
            {plan.canEnd && canEnd ? (
              <LabelButton
                labelKey="ADMIN_PLAN_END_BUTTON"
                onClick={() => setDialog("end")}
                variant="outline"
              />
            ) : null}
          </div>
        ) : null}
      </header>

      {banner ? (
        <div
          className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 p-3 text-sm"
          role="alert"
        >
          <span>{banner.text}</span>
          {banner.stale ? (
            <LabelButton
              labelKey="TRAINER_PLAN_BUILDER_RELOAD"
              onClick={() => void load()}
              variant="outline"
            />
          ) : null}
        </div>
      ) : null}
      {showErrors && problems.length ? (
        <Card className="grid gap-1 border-destructive/40 p-3" role="alert">
          <p className="text-sm font-medium">
            {t(
              problems.length === 1
                ? "TRAINER_PLAN_BUILDER_PROBLEMS_ONE"
                : "TRAINER_PLAN_BUILDER_PROBLEMS",
              { count: problems.length },
            )}
          </p>
          <ul className="grid gap-1 text-sm">
            {problems.map((p, i) => (
              <li key={i}>
                <button
                  className="cursor-pointer text-left text-primary underline"
                  onClick={() => jump(p)}
                  type="button"
                >
                  {t(
                    p.code === "FOCUS"
                      ? "TRAINER_PLAN_BUILDER_PROBLEM_FOCUS"
                      : p.code === "NO_EXERCISES"
                        ? "TRAINER_PLAN_BUILDER_PROBLEM_NO_EXERCISES"
                        : "TRAINER_PLAN_BUILDER_PROBLEM_ROW",
                    {
                      week: p.week,
                      weekday: weekdayName(
                        dateOfDay(form.startDate, p.week, p.day),
                      ),
                      position: (p.row ?? 0) + 1,
                    },
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <Card className="grid gap-4 p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm">
            {t("TRAINER_PLAN_BUILDER_FIELD_PLAN_NAME")}
            <Input
              aria-invalid={errors.name ? true : undefined}
              className="h-11 md:h-10"
              disabled={readOnlyAll}
              maxLength={MAX_PLAN_NAME}
              onChange={(e) =>
                edit((f) => ({ ...f, planName: e.target.value }))
              }
              placeholder={t("TRAINER_PLAN_BUILDER_PLAN_NAME_PLACEHOLDER")}
              value={form.planName}
            />
            <span className="flex justify-between text-xs">
              <span
                className="text-destructive"
                role={errors.name ? "alert" : undefined}
              >
                {errors.name}
              </span>
              <span className="text-muted-foreground">
                {t("TRAINER_PLAN_BUILDER_PLAN_NAME_COUNT", {
                  count: form.planName.length,
                })}
              </span>
            </span>
          </label>
          <label className="grid gap-1 text-sm">
            {t("TRAINER_PLAN_BUILDER_FIELD_START_DATE")}
            <Input
              aria-invalid={errors.start ? true : undefined}
              className="h-11 md:h-10"
              disabled={published}
              min={plan ? undefined : today}
              onChange={(e) =>
                e.target.value &&
                edit((f) => ({ ...f, startDate: e.target.value }))
              }
              type="date"
              value={form.startDate}
            />
            {errors.start ? (
              <span className="text-xs text-destructive" role="alert">
                {errors.start}
              </span>
            ) : null}
          </label>
          <label className="grid gap-1 text-sm">
            {t("TRAINER_PLAN_BUILDER_FIELD_WEEKS")}
            <Input
              aria-invalid={errors.weeks ? true : undefined}
              className="h-11 md:h-10"
              defaultValue={form.weeks}
              disabled={published}
              inputMode="numeric"
              key={form.weeks}
              onBlur={(e) => void setWeeks(e.target.value)}
              placeholder="4"
            />
            {errors.weeks ? (
              <span className="text-xs text-destructive" role="alert">
                {errors.weeks}
              </span>
            ) : null}
          </label>
          <div className="grid gap-1 text-sm">
            <span>{t("TRAINER_PLAN_BUILDER_FIELD_END_DATE")}</span>
            <span className="flex min-h-10 items-center font-medium">
              {shortDay(endDate)} {endDate.slice(0, 4)}
            </span>
          </div>
        </div>
        {!plan ? (
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">
              {t("TRAINER_PLAN_BUILDER_START_FROM")}
            </legend>
            <Radio
              checked={startFrom === "blank"}
              label={t("TRAINER_PLAN_BUILDER_START_BLANK")}
              name="start-from"
              onChange={() => void chooseStart("blank")}
            />
            <Radio
              checked={startFrom === "last"}
              disabled={!lastPlan}
              label={t("TRAINER_PLAN_BUILDER_START_LAST")}
              name="start-from"
              onChange={() => void chooseStart("last")}
            />
            {!lastPlan ? (
              <p className="pl-7 text-xs text-muted-foreground">
                {t("TRAINER_PLAN_BUILDER_START_LAST_NONE")}
              </p>
            ) : null}
            <Radio
              checked={startFrom === "other"}
              label={t("TRAINER_PLAN_BUILDER_START_OTHER")}
              name="start-from"
              onChange={() => void chooseStart("other")}
            />
            {startFrom === "other" ? (
              <div className="grid gap-2 pl-7 sm:grid-cols-2">
                <Select
                  aria-label={t("TRAINER_PLAN_BUILDER_START_OTHER_PATIENT")}
                  className="h-11 md:h-10"
                  onChange={(e) => void chooseOtherPatient(e.target.value)}
                  value={otherPatient}
                >
                  <option value="">
                    {t("TRAINER_PLAN_BUILDER_START_PICK_PATIENT")}
                  </option>
                  {otherPatients.map((p) => (
                    <option key={p.patientId} value={p.patientId}>
                      {p.name ?? p.patientId}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label={t("TRAINER_PLAN_BUILDER_START_OTHER_PLAN")}
                  className="h-11 md:h-10"
                  disabled={!otherPatient}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id)
                      void (async () => {
                        if (await askReplace()) await fetchTemplate(id);
                      })();
                  }}
                  value=""
                >
                  <option value="">
                    {t(
                      otherPatient && !otherPlans.length
                        ? "TRAINER_PLAN_BUILDER_START_OTHER_NONE"
                        : "TRAINER_PLAN_BUILDER_START_PICK_PLAN",
                    )}
                  </option>
                  {otherPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {shortDay(p.startDate)}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
            {startNote ? (
              <p className="text-sm text-muted-foreground">{startNote}</p>
            ) : null}
          </fieldset>
        ) : null}
      </Card>

      {preview ? (
        <section
          aria-label={t("TRAINER_PLAN_BUILDER_PREVIEW")}
          className="grid gap-3"
        >
          <p className="text-sm text-muted-foreground">
            {t("TRAINER_PLAN_BUILDER_PREVIEW_HELPER")}
          </p>
          {weekNumbers.map((w) => (
            <Card className="grid gap-2 p-3" key={w}>
              <h2 className="text-sm font-semibold">
                {t("TRAINER_PLAN_BUILDER_WEEK_CAPTION", {
                  week: w,
                  dates: weekCaption(form.startDate, w),
                })}
              </h2>
              <ul className="grid gap-2">
                {WEEK_ROWS.map((d) => {
                  const day = dayOf(form, w, d);
                  const date = dateOfDay(form.startDate, w, d);
                  const count = day.rows.length;
                  return (
                    <li className="grid gap-1 text-sm" key={d}>
                      <span className="font-medium">
                        {t("TRAINER_PLAN_BUILDER_DAY_HEADING", {
                          weekday: weekdayName(date),
                          date: shortDay(date),
                        })}{" "}
                        ·{" "}
                        {day.rest
                          ? t("TRAINER_PLAN_BUILDER_SUMMARY_REST")
                          : t(
                              count === 1
                                ? "TRAINER_PLAN_BUILDER_SUMMARY_ONE"
                                : "TRAINER_PLAN_BUILDER_SUMMARY",
                              {
                                focus:
                                  day.focus ||
                                  t("TRAINER_PLAN_BUILDER_SUMMARY_NO_FOCUS"),
                                count,
                              },
                            )}
                      </span>
                      {!day.rest ? (
                        <ul className="grid gap-1 pl-3 text-muted-foreground">
                          {day.rows.map((r) => (
                            <li key={r.key}>
                              {r.name}
                              {r.sets && r.reps
                                ? ` · ${t("TRAINER_PLAN_BUILDER_PREVIEW_TARGET_SETS", { sets: r.sets, reps: r.reps })}`
                                : r.reps
                                  ? ` · ${t("TRAINER_PLAN_BUILDER_PREVIEW_TARGET_REPS", { reps: r.reps })}`
                                  : ""}
                              {r.weight ? ` · ${r.weight} kg` : ""}
                              {r.minutes || r.hours
                                ? ` · ${Number(r.hours || 0) * 60 + Number(r.minutes || 0)} min`
                                : ""}
                              {r.note ? (
                                <span className="block text-xs">
                                  {t("TRAINER_PLAN_BUILDER_PREVIEW_NOTE")}:{" "}
                                  {r.note}
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </section>
      ) : (
        <section className="grid gap-3">
          <div
            aria-label={t("TRAINER_PLAN_BUILDER_WEEK_TABS_ARIA")}
            className="flex gap-2 overflow-x-auto"
            role="tablist"
          >
            {weekNumbers.map((w) => (
              <button
                aria-label={t("TRAINER_PLAN_BUILDER_WEEK_TAB_ARIA", {
                  week: w,
                  dates: weekCaption(form.startDate, w),
                })}
                aria-selected={week === w}
                className={`min-h-11 shrink-0 cursor-pointer rounded-md border px-3 text-sm md:min-h-9 ${week === w ? "bg-primary text-primary-foreground" : "border-border"}`}
                key={w}
                onClick={() => setWeek(w)}
                role="tab"
                type="button"
              >
                {t("TRAINER_PLAN_BUILDER_WEEK_TAB", { week: w })}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold">
              {t("TRAINER_PLAN_BUILDER_WEEK_CAPTION", {
                week,
                dates: weekCaption(form.startDate, week),
              })}
            </h2>
            {!readOnlyAll ? (
              <button
                className="min-h-11 cursor-pointer text-sm text-primary underline md:min-h-8"
                onClick={() => {
                  setCopyError(null);
                  setCopy({ kind: "week", week, day: 1 });
                }}
                type="button"
              >
                {t("TRAINER_PLAN_BUILDER_COPY_WEEK")}
              </button>
            ) : null}
            {copyUndo ? (
              <button
                className="min-h-11 cursor-pointer text-sm underline md:min-h-8"
                onClick={() => {
                  setForm((f) => (f ? { ...f, days: copyUndo } : f));
                  setCopyUndo(null);
                }}
                type="button"
              >
                {t("TRAINER_PLAN_BUILDER_COPY_UNDO")}
              </button>
            ) : null}
          </div>
          {published && lockedBefore && lockedBefore > form.startDate ? (
            <p className="text-xs text-muted-foreground">
              {t("TRAINER_PLAN_BUILDER_TODAY_MARKED")}
            </p>
          ) : null}
          <ul className="grid gap-2">
            {WEEK_ROWS.map((d) => {
              const date = dateOfDay(form.startDate, week, d);
              return (
                <PlanDayEditor
                  activeFocuses={activeFocuses}
                  date={date}
                  day={dayOf(form, week, d)}
                  expanded={openDay === date}
                  key={date}
                  locked={dayLocked(week, d)}
                  onAdd={() => setPicker({ week, day: d })}
                  onChange={(next) => void changeDay(week, d, next)}
                  onCopy={() => {
                    setCopyError(null);
                    setCopy({ kind: "day", week, day: d });
                  }}
                  onMove={(index, delta) => move(week, d, index, delta)}
                  onRemove={(index) => remove(week, d, index)}
                  onToggle={() => setOpenDay(openDay === date ? null : date)}
                  showErrors={showErrors}
                  weekday={weekdayName(date)}
                />
              );
            })}
          </ul>
        </section>
      )}

      {removed ? (
        <div
          className="flex items-center gap-3 rounded-md border border-border p-3 text-sm"
          role="status"
        >
          {t("TRAINER_PLAN_BUILDER_REMOVED_TOAST")}
          <button
            className="min-h-11 cursor-pointer underline md:min-h-8"
            onClick={undoRemove}
            type="button"
          >
            {t("TRAINER_PLAN_BUILDER_UNDO")}
          </button>
        </div>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap justify-end gap-2 border-t border-border bg-card p-3 md:static md:border-0 md:bg-transparent md:p-0">
        <button
          className={secondary}
          onClick={() => setPreview((p) => !p)}
          type="button"
        >
          {t(
            preview
              ? "TRAINER_PLAN_BUILDER_BACK_TO_EDIT"
              : "TRAINER_PLAN_BUILDER_PREVIEW",
          )}
        </button>
        {published ? (
          <button
            className={primary}
            disabled={busy || readOnlyAll}
            onClick={() => void onSaveEdit()}
            type="button"
          >
            {t("TRAINER_PLAN_BUILDER_SAVE_CHANGES")}
          </button>
        ) : (
          <>
            <button
              className={secondary}
              disabled={busy}
              onClick={() => void onSaveDraft()}
              type="button"
            >
              {t("TRAINER_PLAN_BUILDER_SAVE_DRAFT")}
            </button>
            <button
              className={primary}
              disabled={busy}
              onClick={() => void onPublish()}
              type="button"
            >
              {t("TRAINER_PLAN_BUILDER_PUBLISH")}
            </button>
          </>
        )}
      </div>

      {picker ? (
        <PlanExercisePicker
          alreadyIn={dayOf(form, picker.week, picker.day).rows.map(
            (r) => r.exercise,
          )}
          library={library}
          loadFailed={libraryFailed}
          onAdd={addExercises}
          onClose={() => setPicker(null)}
          onNew={canAddExercise ? () => setCreating(true) : undefined}
        />
      ) : null}
      {creating ? (
        <TrainerExerciseForm
          bodyParts={bodyParts}
          existingNames={library.map((e) => e.name)}
          onClose={() => setCreating(false)}
          onSaved={(created) => {
            // Selectable at once and added to the day the picker was opened for (TRN-013 AC-8).
            setLibrary((l) => [...l, created]);
            setCreating(false);
            if (picker) {
              const day = dayOf(form, picker.week, picker.day);
              setDay(picker.week, picker.day, {
                ...day,
                rows: [
                  ...day.rows,
                  rowFrom({
                    row: null,
                    exercise: created.id,
                    name: created.name,
                    bodyPart: created.bodyPart,
                    tracking: libraryTracking(created),
                    sets: created.sets,
                    reps: created.reps,
                    weight: created.weight,
                    duration: created.duration,
                    note: null,
                  }),
                ],
              });
              setPicker(null);
            }
          }}
          trainerName={trainerName}
        />
      ) : null}
      {copy ? (
        <PlanCopyDialog
          busy={copyBusy}
          error={copyError}
          fromDay={copy.day}
          fromWeek={copy.week}
          kind={copy.kind}
          lockedBefore={lockedBefore}
          onClose={() => setCopy(null)}
          onConfirm={(r) => void doCopy(r)}
          startDate={form.startDate}
          weeks={form.weeks}
        />
      ) : null}
      {dialog === "end" && plan ? (
        <EndPlanDialog
          modified={plan.modified}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            void load();
          }}
          planId={plan.id}
          planName={plan.name}
        />
      ) : null}
      {dialog === "extend" && plan ? (
        <ExtendPlanDialog
          modified={plan.modified}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            void load();
          }}
          planId={plan.id}
          planName={plan.name}
        />
      ) : null}
    </div>
  );
}
