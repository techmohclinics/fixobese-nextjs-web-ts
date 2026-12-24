"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import {
  MACROS,
  MACRO_RANGES,
  checkMacro,
  macroWarning,
  type PatientTargets,
  type RecentLog,
  type SavedTargets,
  type SevenDays,
  type Targets,
} from "@/lib/diet-tracking/macro";
import type { Summary } from "@/lib/diet-tracking/types";
import type {
  DietTemplateRow,
  TemplateMacro,
} from "@/lib/masters/diet-templates";
import { useToast } from "@/providers/toast-provider";
import { Card } from "@/components/ui/card";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import SelectField from "@/components/ui/select-field";
import TextField from "@/components/ui/text-field";
import { RecentLogCard, SevenDaysCard } from "./macro-charts";

const FIELD_LABEL = {
  calories: "DIET_MACRO_CALORIES_LABEL",
  protein: "DIET_MACRO_PROTEIN_LABEL",
  carbohydrate: "DIET_MACRO_CARBOHYDRATE_LABEL",
  fat: "DIET_MACRO_FAT_LABEL",
  fibre: "DIET_MACRO_FIBRE_LABEL",
} as const;

type Texts = Record<TemplateMacro, string>;
const EMPTY: Texts = {
  calories: "",
  protein: "",
  carbohydrate: "",
  fat: "",
  fibre: "",
};
const textsOf = (t: Targets): Texts => ({
  calories: String(t.calories),
  protein: String(t.protein),
  carbohydrate: String(t.carbohydrate),
  fat: String(t.fat),
  fibre: String(t.fibre),
});
const longDay = (d: string) => `${formatFlagDay(d)} ${d.slice(0, 4)}`;

type Loaded = {
  patientId: string;
  targets: PatientTargets;
  seven: SevenDays | null;
  recent: RecentLog | null;
};

/**
 * Macro targets (DIE-013 to DIE-017): pick a consult patient, fill or apply a template to the
 * five targets, save them (today's row, the ERP replaces an earlier save of the same day), and
 * see the last seven days against target beside the latest food entries. Applying a template
 * only fills the form; nothing is saved until Save targets.
 */
export default function MacroTargetsScreen({
  initialPatient,
}: {
  initialPatient: string | null;
}) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const [patients, setPatients] = useState<Summary["rows"] | null>(null);
  const [patientId, setPatientId] = useState<string>(initialPatient ?? "");
  const [pending, setPending] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<"not_available" | "failed" | null>(
    null,
  );
  const [texts, setTexts] = useState<Texts>(EMPTY);
  const [baseline, setBaseline] = useState<Texts>(EMPTY);
  const [touched, setTouched] = useState(false);
  const [templates, setTemplates] = useState<DietTemplateRow[] | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const ticket = useRef(0);

  const dirty = MACROS.some((m) => texts[m] !== baseline[m]);

  useEffect(() => {
    const start = setTimeout(async () => {
      try {
        const { data } = await apiRequest<Summary>(
          "/api/diet-tracking/summary",
          {
            params: { days: 15, page: 1, pageSize: 50 },
          },
        );
        setPatients(data.rows);
      } catch {
        setPatients([]);
      }
      try {
        const { data } = await apiRequest<DietTemplateRow[]>(
          "/api/masters/diet-templates",
        );
        setTemplates([...data].sort((a, b) => a.name.localeCompare(b.name)));
      } catch {
        setTemplates([]);
      }
    }, 0);
    return () => clearTimeout(start);
  }, []);

  const load = useCallback(async (id: string) => {
    const mine = ++ticket.current;
    setLoaded(null);
    setLoadError(null);
    setSaveError(null);
    setTouched(false);
    setApplied(false);
    setTemplateId("");
    if (!id) {
      setTexts(EMPTY);
      setBaseline(EMPTY);
      return;
    }
    const base = `/api/patients/${encodeURIComponent(id)}`;
    try {
      const { data: targets } = await apiRequest<PatientTargets>(
        `${base}/macro-targets`,
      );
      if (mine !== ticket.current) return;
      const t = targets.current ? textsOf(targets.current) : EMPTY;
      setTexts(t);
      setBaseline(t);
      setLoaded({ patientId: id, targets, seven: null, recent: null });
      const [seven, recent] = await Promise.all([
        apiRequest<SevenDays>(`${base}/nutrition/last-seven-days`).catch(
          () => null,
        ),
        apiRequest<RecentLog>(`${base}/nutrition/recent-log`).catch(() => null),
      ]);
      if (mine !== ticket.current) return;
      setLoaded((cur) =>
        cur && cur.patientId === id
          ? { ...cur, seven: seven?.data ?? null, recent: recent?.data ?? null }
          : cur,
      );
    } catch (failure) {
      if (mine !== ticket.current) return;
      setLoadError(
        (failure as { code?: string }).code === "not_found"
          ? "not_available"
          : "failed",
      );
    }
  }, []);

  useEffect(() => {
    const start = setTimeout(() => void load(patientId), 0);
    return () => clearTimeout(start);
  }, [patientId, load]);

  const choose = (id: string) => {
    if (id === patientId) return;
    if (dirty) setPending(id);
    else setPatientId(id);
  };

  const checks = Object.fromEntries(
    MACROS.map((m) => [m, checkMacro(m, texts[m])]),
  ) as Record<TemplateMacro, ReturnType<typeof checkMacro>>;
  const allValid = MACROS.every((m) => checks[m].ok);
  const values = allValid
    ? (Object.fromEntries(
        MACROS.map((m) => [
          m,
          (checks[m] as { ok: true; value: number }).value,
        ]),
      ) as Targets)
    : null;
  const warn = values ? macroWarning(values) : null;
  const blocked = loaded ? !loaded.targets.hadConsult : false;
  const editable = !!loaded && !blocked;

  const errorFor = (m: TemplateMacro) => {
    const c = checks[m];
    if (c.ok || !touched) return undefined;
    if (c.reason === "required") return getUiLabel("DIET_MACRO_REQUIRED_ERROR");
    if (c.reason === "whole") return getUiLabel("DIET_MACRO_WHOLE_ERROR");
    return getUiLabel("DIET_MACRO_RANGE_ERROR", {
      low: MACRO_RANGES[m][0],
      high: MACRO_RANGES[m][1],
    });
  };

  const apply = () => {
    const template = templates?.find((t) => t.id === templateId);
    if (!template) return;
    setTexts(textsOf(template));
    setApplied(true);
    setTouched(true);
  };

  /** The template's name is stored only while the numbers still match it exactly (the ERP wants null for hand-edited values). */
  const appliedName = (() => {
    if (!applied || !values) return null;
    const t = templates?.find((x) => x.id === templateId);
    return t && MACROS.every((m) => t[m] === values[m]) ? t.name : null;
  })();

  const save = async () => {
    setTouched(true);
    if (!values || !loaded || busy || blocked) return;
    setBusy(true);
    setSaveError(null);
    try {
      await apiRequest<SavedTargets>(
        `/api/patients/${encodeURIComponent(loaded.patientId)}/macro-targets`,
        { method: "POST", body: { ...values, template: appliedName } },
      );
      toast({ message: getUiLabel("DIET_MACRO_SAVED_TOAST"), tone: "success" });
      setApplied(false);
      await load(loaded.patientId);
    } catch (failure) {
      setSaveError(
        getUiLabel(errorToLabelKey(failure) ?? "DIET_MACRO_SAVE_ERROR"),
      );
    } finally {
      setBusy(false);
    }
  };

  const name = patients?.find((p) => p.patientId === patientId)?.patientName;
  const current = loaded?.targets.current ?? null;

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("DIET_MACRO_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {name
            ? getUiLabel("DIET_MACRO_SUBTITLE_PATIENT", { patient: name })
            : getUiLabel("DIET_MACRO_SUBTITLE")}
        </p>
      </header>
      <Card className="grid max-w-xl gap-3 p-4">
        <SelectField
          labelKey="DIET_MACRO_PATIENT_LABEL"
          onChange={(e) => choose(e.target.value)}
          placeholderKey="DIET_MACRO_PATIENT_PLACEHOLDER"
          value={patientId}
        >
          <option value="">
            {getUiLabel("DIET_MACRO_PATIENT_PLACEHOLDER")}
          </option>
          {patientId &&
          patients &&
          !patients.some((p) => p.patientId === patientId) ? (
            <option value={patientId}>{patientId}</option>
          ) : null}
          {(patients ?? []).map((p) => (
            <option key={p.patientId} value={p.patientId}>
              {getUiLabel("DIET_MACRO_PATIENT_OPTION", {
                name: p.patientName,
                id: p.patientId,
              })}
            </option>
          ))}
        </SelectField>
        {patients && patients.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {getUiLabel("DIET_MACRO_NO_PATIENTS")}
          </p>
        ) : null}
        {loadError ? (
          <p className="text-sm text-destructive" role="alert">
            {getUiLabel(
              loadError === "not_available"
                ? "DIET_MACRO_NOT_AVAILABLE"
                : "DIET_MACRO_LOAD_ERROR",
            )}
          </p>
        ) : null}
        {blocked ? (
          <p className="text-sm text-destructive" role="alert">
            {getUiLabel("DIET_MACRO_NO_CONSULT")}
          </p>
        ) : null}
        <fieldset className="grid gap-3" disabled={!editable}>
          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <SelectField
              labelKey="DIET_MACRO_TEMPLATE_LABEL"
              onChange={(e) => setTemplateId(e.target.value)}
              placeholderKey="DIET_MACRO_TEMPLATE_PLACEHOLDER"
              value={templateId}
            >
              <option value="">
                {templates && templates.length === 0
                  ? getUiLabel("DIET_MACRO_TEMPLATE_NONE")
                  : getUiLabel("DIET_MACRO_TEMPLATE_PLACEHOLDER")}
              </option>
              {(templates ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </SelectField>
            <LabelButton
              disabled={!editable || !templateId}
              labelKey="DIET_MACRO_TEMPLATE_APPLY"
              onClick={apply}
              type="button"
              variant="outline"
            />
          </div>
          {applied ? (
            <p className="text-sm text-muted-foreground" role="status">
              {getUiLabel("DIET_MACRO_TEMPLATE_APPLIED")}
            </p>
          ) : null}
          {MACROS.map((m) => (
            <TextField
              autoComplete="off"
              errorMessage={errorFor(m)}
              inputMode="numeric"
              key={m}
              labelKey={FIELD_LABEL[m]}
              onChange={(e) =>
                setTexts((cur) => ({ ...cur, [m]: e.target.value }))
              }
              placeholderKey="DIET_MACRO_FIELD_PLACEHOLDER"
              required
              value={texts[m]}
            />
          ))}
          {warn ? (
            <p className="text-sm text-warning" role="status">
              {getUiLabel("DIET_MACRO_WARNING", {
                energy: warn.energy,
                percent: warn.percent,
              })}
            </p>
          ) : null}
        </fieldset>
        {saveError ? (
          <p className="text-sm text-destructive" role="alert">
            {saveError}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <LabelButton
            disabled={!editable}
            isLoading={busy}
            labelKey="DIET_MACRO_SAVE"
            onClick={() => void save()}
            type="button"
          />
          {loaded ? (
            <span className="text-sm text-muted-foreground">
              {current
                ? current.setByName
                  ? getUiLabel("DIET_MACRO_LAST_SAVED", {
                      name: current.setByName,
                      date: longDay(current.effectiveFrom),
                    })
                  : getUiLabel("DIET_MACRO_LAST_SAVED_NO_NAME", {
                      date: longDay(current.effectiveFrom),
                    })
                : getUiLabel("DIET_MACRO_NO_TARGETS_YET")}
            </span>
          ) : null}
        </div>
      </Card>
      {loaded?.seven ? <SevenDaysCard data={loaded.seven} /> : null}
      {loaded?.recent ? <RecentLogCard data={loaded.recent} /> : null}
      <Dialog
        footer={
          <div className="flex gap-2">
            <LabelButton
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={() => setPending(null)}
              variant="outline"
            />
            <LabelButton
              labelKey="DIET_MACRO_DISCARD_CONFIRM"
              onClick={() => {
                const next = pending ?? "";
                setPending(null);
                setPatientId(next);
              }}
            />
          </div>
        }
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        open={pending !== null}
        title={getUiLabel("DIET_MACRO_DISCARD_TITLE")}
      >
        <p className="text-sm">{getUiLabel("DIET_MACRO_DISCARD_BODY")}</p>
      </Dialog>
    </div>
  );
}
