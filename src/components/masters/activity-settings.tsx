"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey, isAppError } from "@/lib/errors/app-error";
import type { ActivitySettings } from "@/lib/masters/activity";
import type { PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import InlineFeedback from "@/components/ui/inline-feedback";
import LabelButton from "@/components/ui/label-button";
import Switch from "@/components/ui/switch";
import TextField from "@/components/ui/text-field";

type Key = "planWeeks" | "endingSoonDays" | "backdatedDays" | "inactivityDays";
const FIELDS: {
  key: Key;
  label: PlainUiLabelKey;
  error: PlainUiLabelKey;
  placeholder: PlainUiLabelKey;
  min: number;
  max: number;
}[] = [
  {
    key: "planWeeks",
    label: "ADMIN_ACTSET_PLAN_LENGTH_LABEL",
    error: "ADMIN_ACTSET_PLAN_LENGTH_ERROR",
    placeholder: "ADMIN_ACTSET_NUMBER_PLACEHOLDER",
    min: 1,
    max: 12,
  },
  {
    key: "endingSoonDays",
    label: "ADMIN_ACTSET_ENDING_LABEL",
    error: "ADMIN_ACTSET_ENDING_ERROR",
    placeholder: "ADMIN_ACTSET_NUMBER_PLACEHOLDER",
    min: 1,
    max: 14,
  },
  {
    key: "backdatedDays",
    label: "ADMIN_ACTSET_BACKDATED_LABEL",
    error: "ADMIN_ACTSET_BACKDATED_ERROR",
    placeholder: "ADMIN_ACTSET_NUMBER_PLACEHOLDER",
    min: 0,
    max: 7,
  },
  {
    key: "inactivityDays",
    label: "ADMIN_ACTSET_INACTIVITY_LABEL",
    error: "ADMIN_ACTSET_INACTIVITY_ERROR",
    placeholder: "ADMIN_ACTSET_NUMBER_PLACEHOLDER",
    min: 2,
    max: 14,
  },
];
type Draft = Record<Key, string> & { personalPlan: boolean };
const toDraft = (s: ActivitySettings): Draft => ({
  planWeeks: String(s.planWeeks),
  endingSoonDays: String(s.endingSoonDays),
  backdatedDays: String(s.backdatedDays),
  inactivityDays: String(s.inactivityDays),
  personalPlan: s.personalPlan,
});

/**
 * Activity settings (ADM-096): one set for every clinic. Anyone who can view them sees the
 * values; only a user who holds `settings.activity` (the page decides) can change and save.
 * The whole screen is saved with the `modified` that was read; a stale one reloads.
 */
export default function ActivitySettingsScreen({
  canEdit,
}: {
  canEdit: boolean;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [settings, setSettings] = useState<ActivitySettings | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<ActivitySettings>(
        "/api/activity-settings",
      );
      setSettings(data);
      setDraft(toDraft(data));
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, []);
  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  if (error)
    return (
      <div className="grid max-w-xl gap-3">
        <InlineFeedback tone="error">
          {t(errorToLabelKey(error))}
        </InlineFeedback>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            type="button"
            variant="outline"
          />
        </div>
      </div>
    );
  if (!settings || !draft) return null;

  const check = () => {
    const found: Record<string, string> = {};
    for (const f of FIELDS) {
      const v = draft[f.key].trim();
      if (!/^\d+$/.test(v) || Number(v) < f.min || Number(v) > f.max)
        found[f.key] = t(f.error);
    }
    return found;
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current || !canEdit) return;
    const found = check();
    setErrors(found);
    if (Object.keys(found).length) return;
    inFlight.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const { data } = await apiRequest<ActivitySettings>(
        "/api/activity-settings",
        {
          method: "POST",
          body: {
            planWeeks: Number(draft.planWeeks),
            endingSoonDays: Number(draft.endingSoonDays),
            backdatedDays: Number(draft.backdatedDays),
            inactivityDays: Number(draft.inactivityDays),
            personalPlan: draft.personalPlan,
            modified: settings.modified,
          },
        },
      );
      setSettings(data);
      setDraft(toDraft(data));
      toast({ message: t("ADMIN_ACTSET_SAVED_TOAST"), tone: "success" });
    } catch (failure) {
      if (isAppError(failure) && failure.fieldErrors) {
        setErrors(
          Object.fromEntries(
            Object.entries(failure.fieldErrors).map(([k, v]) => [
              k,
              v[0] ?? "",
            ]),
          ),
        );
      } else {
        setNotice(t(errorToLabelKey(failure)));
        // Someone else saved first: show what is stored now.
        if (isAppError(failure) && failure.kind === "conflict") void load();
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={(e) => void save(e)}
    >
      <h1 className="text-2xl font-semibold">{t("ADMIN_ACTSET_TITLE")}</h1>
      {!canEdit ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("ADMIN_ACTSET_VIEW_ONLY_NOTICE")}
        </p>
      ) : null}
      {notice ? (
        <p className="text-sm text-destructive" role="alert">
          {notice}
        </p>
      ) : null}
      {FIELDS.map((f) => (
        <div className="grid gap-1" key={f.key}>
          <TextField
            disabled={busy || !canEdit}
            errorMessage={errors[f.key]}
            inputMode="numeric"
            labelKey={f.label}
            name={f.key}
            onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
            placeholderKey={f.placeholder}
            value={draft[f.key]}
          />
          {f.key === "backdatedDays" && draft.backdatedDays.trim() === "0" ? (
            <p className="text-xs text-muted-foreground">
              {t("ADMIN_ACTSET_BACKDATED_HELPER")}
            </p>
          ) : null}
        </div>
      ))}
      <div className="grid gap-1">
        <span className="text-sm font-medium">
          {t("ADMIN_ACTSET_UNDO_LABEL")}
        </span>
        <span className="text-sm">{t("ADMIN_ACTSET_UNDO_DEFAULT")}</span>
      </div>
      <Switch
        checked={draft.personalPlan}
        disabled={busy || !canEdit}
        label={t("ADMIN_ACTSET_PERSONAL_LABEL")}
        onChange={(e) => setDraft({ ...draft, personalPlan: e.target.checked })}
      />
      {canEdit ? (
        <div>
          <LabelButton
            disabled={busy}
            isLoading={busy}
            labelKey="ADMIN_ACTSET_SAVE_BUTTON"
            type="submit"
          />
        </div>
      ) : null}
    </form>
  );
}
