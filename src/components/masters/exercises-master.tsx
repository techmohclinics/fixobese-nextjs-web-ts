"use client";

import { useCallback, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import {
  EXERCISE_TRACKINGS,
  EXERCISE_TYPES,
  type ExerciseOptions,
  type ExerciseRow,
  type ExerciseTracking,
  type ExerciseType,
} from "@/lib/masters/activity";
import type { PlainUiLabelKey } from "@/types";
import Badge from "@/components/ui/badge";
import Select from "@/components/ui/select";
import Switch from "@/components/ui/switch";
import TextField from "@/components/ui/text-field";
import Textarea from "@/components/ui/textarea";
import MasterPage from "@/components/masters/master-page";
import { SelectRow, StatusRow } from "@/components/masters/master-fields";

export const TYPE_LABEL: Record<ExerciseType, PlainUiLabelKey> = {
  Cardio: "ADMIN_EXERCISE_TYPE_CARDIO",
  Strength: "ADMIN_EXERCISE_TYPE_STRENGTH",
  Core: "ADMIN_EXERCISE_TYPE_CORE",
  Mobility: "ADMIN_EXERCISE_TYPE_MOBILITY",
};
export const TRACKING_LABEL: Record<ExerciseTracking, PlainUiLabelKey> = {
  "Sets × reps + weight": "ADMIN_EXERCISE_TRACKING_SETS_REPS_WEIGHT",
  "Sets × reps": "ADMIN_EXERCISE_TRACKING_SETS_REPS",
  "Reps only": "ADMIN_EXERCISE_TRACKING_REPS_ONLY",
  Duration: "ADMIN_EXERCISE_TRACKING_DURATION",
};
/** Which default-target inputs a tracking uses (the ERP's `exercise_options` targets). */
const USES: Record<
  ExerciseTracking,
  ("sets" | "reps" | "weight" | "duration")[]
> = {
  "Sets × reps + weight": ["sets", "reps", "weight"],
  "Sets × reps": ["sets", "reps"],
  "Reps only": ["reps"],
  Duration: ["duration"],
};
const SHOWN_BY_TYPE: Record<string, boolean> = {
  Cardio: true,
  Mobility: true,
  Strength: false,
  Core: false,
};

type Draft = {
  name: string;
  bodyPart: string;
  type: string;
  tracking: string;
  sets: string;
  reps: string;
  weight: string;
  hours: string;
  minutes: string;
  equipment: string;
  description: string;
  video: string;
  /** Null until the user touches it: a new exercise then follows its type. */
  shown: boolean | null;
  active: boolean;
};
const EMPTY: Draft = {
  name: "",
  bodyPart: "",
  type: "",
  tracking: "",
  sets: "",
  reps: "",
  weight: "",
  hours: "",
  minutes: "",
  equipment: "",
  description: "",
  video: "",
  shown: null,
  active: true,
};
const EMPTY_OPTIONS: ExerciseOptions = { bodyParts: [] };
const select = (data: { rows: ExerciseRow[]; options: ExerciseOptions }) =>
  data;

const whole = (text: string, min: number, max: number) =>
  /^\d+$/.test(text.trim()) && Number(text) >= min && Number(text) <= max;
const kg = (text: string) =>
  /^\d{1,3}(\.\d)?$/.test(text.trim()) && Number(text) <= 300;
const totalMinutes = (d: Draft) =>
  (d.hours.trim() ? Number(d.hours) : 0) * 60 +
  (d.minutes.trim() ? Number(d.minutes) : 0);

/** Exercises master (ADM-092, ADM-093): the clinic's exercise library, kept and never deleted. */
export default function ExercisesMaster() {
  const { getUiLabel: t } = useUiLabels();
  const [part, setPart] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [shown, setShown] = useState("");
  const [parts, setParts] = useState<string[]>([]);

  const duration = (m: number) => {
    const h = Math.floor(m / 60);
    const rest = m % 60;
    return h
      ? t("ADMIN_EXERCISES_DURATION_HM", { h, m: rest })
      : t("ADMIN_EXERCISES_DURATION_M", { m: rest });
  };
  const target = (r: ExerciseRow) => {
    const bits: string[] = [];
    if (r.sets && r.reps)
      bits.push(
        t("ADMIN_EXERCISES_TARGET_SETS_REPS", { sets: r.sets, reps: r.reps }),
      );
    else if (r.reps)
      bits.push(t("ADMIN_EXERCISES_TARGET_REPS", { reps: r.reps }));
    if (r.weight) bits.push(t("ADMIN_EXERCISES_TARGET_KG", { kg: r.weight }));
    if (r.duration)
      bits.push(
        t("ADMIN_EXERCISES_TARGET_DURATION", {
          duration: duration(r.duration),
        }),
      );
    return bits.join(" · ") || "–";
  };
  const selectAndKeep = useCallback(
    (data: { rows: ExerciseRow[]; options: ExerciseOptions }) => {
      setTimeout(() => setParts(data.options.bodyParts), 0);
      return select(data);
    },
    [],
  );
  const toolbar = (
    <div className="flex flex-wrap items-center gap-3">
      {(
        [
          [
            "ADMIN_EXERCISES_FILTER_BODY_PART",
            part,
            setPart,
            parts.map((p) => [p, p]),
          ],
          [
            "ADMIN_EXERCISES_COLUMN_TYPE",
            type,
            setType,
            EXERCISE_TYPES.map((x) => [x, t(TYPE_LABEL[x])]),
          ],
          [
            "ADMIN_EXERCISES_COLUMN_STATUS",
            status,
            setStatus,
            [
              ["active", t("ADMIN_EXERCISES_STATUS_ACTIVE")],
              ["inactive", t("ADMIN_EXERCISES_STATUS_INACTIVE")],
            ],
          ],
          [
            "ADMIN_EXERCISES_COLUMN_SHOWN",
            shown,
            setShown,
            [
              ["yes", t("ADMIN_EXERCISES_SHOWN_YES")],
              ["no", t("ADMIN_EXERCISES_SHOWN_NO")],
            ],
          ],
        ] as [PlainUiLabelKey, string, (v: string) => void, string[][]][]
      ).map(([label, value, set, options]) => (
        <label className="flex items-center gap-2 text-sm" key={label}>
          {t(label)}
          <Select onChange={(e) => set(e.target.value)} value={value}>
            <option value="">{t("ADMIN_EXERCISES_FILTER_ALL")}</option>
            {options.map(([v, text]) => (
              <option key={v} value={v}>
                {text}
              </option>
            ))}
          </Select>
        </label>
      ))}
    </div>
  );

  return (
    <MasterPage<ExerciseRow, Draft, ExerciseOptions>
      base="/api/masters/exercises"
      canDelete={false}
      columns={() => [
        {
          id: "name",
          header: "ADMIN_EXERCISES_COLUMN_EXERCISE",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        {
          id: "part",
          header: "ADMIN_EXERCISES_COLUMN_BODY_PART",
          cell: (r) => r.bodyPart ?? "–",
          sortValue: (r) => (r.bodyPart ?? "").toLowerCase(),
        },
        {
          id: "type",
          header: "ADMIN_EXERCISES_COLUMN_TYPE",
          cell: (r) =>
            r.type
              ? t(
                  TYPE_LABEL[r.type as ExerciseType] ??
                    "ADMIN_EXERCISES_COLUMN_TYPE",
                )
              : "–",
        },
        {
          id: "tracking",
          header: "ADMIN_EXERCISES_COLUMN_TRACKING",
          cell: (r) =>
            r.tracking
              ? t(
                  TRACKING_LABEL[r.tracking as ExerciseTracking] ??
                    "ADMIN_EXERCISES_COLUMN_TRACKING",
                )
              : "–",
        },
        {
          id: "target",
          header: "ADMIN_EXERCISES_COLUMN_DEFAULT",
          cell: target,
        },
        {
          id: "shown",
          header: "ADMIN_EXERCISES_COLUMN_SHOWN",
          cell: (r) =>
            t(
              r.shown
                ? "ADMIN_EXERCISES_SHOWN_YES"
                : "ADMIN_EXERCISES_SHOWN_NO",
            ),
        },
        {
          id: "status",
          header: "ADMIN_EXERCISES_COLUMN_STATUS",
          cell: (r) => (
            <Badge variant={r.active ? "info" : "neutral"}>
              {t(
                r.active
                  ? "ADMIN_EXERCISES_STATUS_ACTIVE"
                  : "ADMIN_EXERCISES_STATUS_INACTIVE",
              )}
            </Badge>
          ),
          sortValue: (r) => (r.active ? 0 : 1),
        },
        {
          id: "added",
          header: "ADMIN_EXERCISES_COLUMN_ADDED_BY",
          cell: (r) =>
            r.addedBy === "Admin"
              ? t("ADMIN_EXERCISES_ADDED_BY_ADMIN")
              : r.addedBy === "Super-admin"
                ? t("ADMIN_EXERCISES_ADDED_BY_SUPER_ADMIN")
                : r.addedBy || "–",
        },
      ]}
      emptyDraft={EMPTY}
      emptyOptions={EMPTY_OPTIONS}
      fields={({ busy, draft, editing, errors, options, setDraft }) => {
        const uses = USES[draft.tracking as ExerciseTracking] ?? [];
        // An inactive exercise may keep an inactive body part; the list leaves it out.
        const partChoices = [
          ...new Set([
            ...options.bodyParts,
            ...(editing?.bodyPart ? [editing.bodyPart] : []),
          ]),
        ];
        const shownNow = draft.shown ?? SHOWN_BY_TYPE[draft.type] ?? false;
        const num = (
          key: "sets" | "reps" | "weight" | "hours" | "minutes",
          label: PlainUiLabelKey,
          error?: string,
        ) => (
          <TextField
            disabled={busy}
            errorMessage={error}
            inputMode="decimal"
            key={key}
            labelKey={label}
            name={key}
            onChange={(e) => setDraft({ [key]: e.target.value })}
            placeholderKey="ADMIN_EXERCISE_TARGET_PLACEHOLDER"
            value={draft[key]}
          />
        );
        return (
          <>
            <TextField
              aria-required="true"
              disabled={busy}
              errorMessage={errors.name}
              labelKey="ADMIN_EXERCISE_NAME_LABEL"
              maxLength={60}
              name="name"
              onChange={(e) => setDraft({ name: e.target.value })}
              placeholderKey="ADMIN_EXERCISE_NAME_PLACEHOLDER"
              required
              value={draft.name}
            />
            <SelectRow
              disabled={busy}
              error={errors.bodyPart}
              id="exercise-body-part"
              labelKey="ADMIN_EXERCISE_BODY_PART_LABEL"
              onChange={(bodyPart) => setDraft({ bodyPart })}
              options={partChoices.map((p) => ({ value: p, text: p }))}
              required
              value={draft.bodyPart}
            />
            <SelectRow
              disabled={busy}
              error={errors.type}
              id="exercise-type"
              labelKey="ADMIN_EXERCISE_TYPE_LABEL"
              onChange={(v) => setDraft({ type: v })}
              options={EXERCISE_TYPES.map((x) => ({
                value: x,
                text: t(TYPE_LABEL[x]),
              }))}
              required
              value={draft.type}
            />
            <SelectRow
              disabled={busy}
              error={errors.tracking}
              id="exercise-tracking"
              labelKey="ADMIN_EXERCISE_TRACKING_LABEL"
              onChange={(v) => setDraft({ tracking: v })}
              options={EXERCISE_TRACKINGS.map((x) => ({
                value: x,
                text: t(TRACKING_LABEL[x]),
              }))}
              required
              value={draft.tracking}
            />
            {uses.length ? (
              <fieldset className="grid gap-2 border-0 p-0">
                <legend className="text-sm font-medium">
                  {t("ADMIN_EXERCISE_DEFAULT_LABEL")}
                </legend>
                {uses.includes("sets")
                  ? num("sets", "ADMIN_EXERCISE_SETS_LABEL", errors.sets)
                  : null}
                {uses.includes("reps")
                  ? num("reps", "ADMIN_EXERCISE_REPS_LABEL", errors.reps)
                  : null}
                {uses.includes("weight")
                  ? num("weight", "ADMIN_EXERCISE_WEIGHT_LABEL", errors.weight)
                  : null}
                {uses.includes("duration") ? (
                  <>
                    {num("hours", "ADMIN_EXERCISE_HOURS_LABEL")}
                    {num(
                      "minutes",
                      "ADMIN_EXERCISE_MINUTES_LABEL",
                      errors.duration,
                    )}
                  </>
                ) : null}
              </fieldset>
            ) : null}
            <TextField
              disabled={busy}
              errorMessage={errors.equipment}
              labelKey="ADMIN_EXERCISE_EQUIPMENT_LABEL"
              name="equipment"
              onChange={(e) => setDraft({ equipment: e.target.value })}
              placeholderKey="ADMIN_EXERCISE_EQUIPMENT_PLACEHOLDER"
              value={draft.equipment}
            />
            <div className="grid gap-1">
              <label
                className="text-sm font-medium"
                htmlFor="exercise-description"
              >
                {t("ADMIN_EXERCISE_DESCRIPTION_LABEL")}
              </label>
              <Textarea
                aria-invalid={errors.description ? true : undefined}
                disabled={busy}
                id="exercise-description"
                onChange={(e) => setDraft({ description: e.target.value })}
                placeholder={t("ADMIN_EXERCISE_DESCRIPTION_PLACEHOLDER")}
                value={draft.description}
              />
              {errors.description ? (
                <p className="text-xs text-destructive" role="alert">
                  {errors.description}
                </p>
              ) : null}
            </div>
            <TextField
              disabled={busy}
              errorMessage={errors.video}
              labelKey="ADMIN_EXERCISE_VIDEO_LABEL"
              name="video"
              onChange={(e) => setDraft({ video: e.target.value })}
              placeholderKey="ADMIN_EXERCISE_VIDEO_PLACEHOLDER"
              value={draft.video}
            />
            <div className="grid gap-1">
              <Switch
                checked={shownNow}
                disabled={busy}
                label={t("ADMIN_EXERCISE_SHOWN_LABEL")}
                onChange={(e) => setDraft({ shown: e.target.checked })}
              />
              <p className="text-xs text-muted-foreground">
                {t("ADMIN_EXERCISE_SHOWN_HELPER")}
              </p>
              {errors.shown ? (
                <p className="text-xs text-destructive" role="alert">
                  {errors.shown}
                </p>
              ) : null}
            </div>
            <StatusRow
              active={draft.active}
              disabled={busy}
              onChange={(active) => setDraft({ active })}
            />
            {errors.active ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.active}
              </p>
            ) : null}
          </>
        );
      }}
      filter={(r) =>
        (!part || r.bodyPart === part) &&
        (!type || r.type === type) &&
        (!status || r.active === (status === "active")) &&
        (!shown || r.shown === (shown === "yes"))
      }
      getName={(r) => r.name}
      hideIdColumn
      labels={{
        title: "ADMIN_EXERCISES_TITLE",
        subtitle: "ADMIN_EXERCISES_SUBTITLE",
        usedIn: "ADMIN_EXERCISES_USED_IN",
        addButton: "ADMIN_EXERCISES_NEW_BUTTON",
        addTitle: "ADMIN_EXERCISE_FORM_TITLE_NEW",
        editTitle: "ADMIN_EXERCISE_FORM_TITLE_EDIT",
        empty: "ADMIN_EXERCISES_EMPTY",
      }}
      select={selectAndKeep as never}
      toBody={(d, row) => {
        const uses = USES[d.tracking as ExerciseTracking] ?? [];
        const n = (k: "sets" | "reps" | "weight", text: string) =>
          uses.includes(k) && text.trim() !== "" ? Number(text) : null;
        return {
          ...(row ? { id: row.id, modified: row.modified } : {}),
          name: d.name.trim(),
          bodyPart: d.bodyPart,
          type: d.type,
          tracking: d.tracking,
          sets: n("sets", d.sets),
          reps: n("reps", d.reps),
          weight: n("weight", d.weight),
          duration:
            uses.includes("duration") && totalMinutes(d) > 0
              ? totalMinutes(d)
              : null,
          equipment: d.equipment.trim() || null,
          description: d.description.trim() || null,
          video: d.video.trim() || null,
          shown: d.shown,
          active: d.active,
        };
      }}
      toDraft={(r) => ({
        name: r.name,
        bodyPart: r.bodyPart ?? "",
        type: r.type ?? "",
        tracking: r.tracking ?? "",
        sets: r.sets ? String(r.sets) : "",
        reps: r.reps ? String(r.reps) : "",
        weight: r.weight ? String(r.weight) : "",
        hours:
          r.duration && r.duration >= 60
            ? String(Math.floor(r.duration / 60))
            : "",
        minutes: r.duration ? String(r.duration % 60) : "",
        equipment: r.equipment ?? "",
        description: r.description ?? "",
        video: r.video ?? "",
        shown: r.shown,
        active: r.active,
      })}
      toolbar={toolbar}
      validate={(d) => {
        const e: Record<string, string> = {};
        const name = d.name.trim();
        if (!name) e.name = t("ADMIN_EXERCISE_NAME_REQUIRED");
        else if (name.length > 60) e.name = t("ADMIN_EXERCISE_NAME_ERROR");
        if (!d.bodyPart) e.bodyPart = t("ADMIN_EXERCISE_BODY_PART_REQUIRED");
        if (!d.type) e.type = t("ADMIN_EXERCISE_TYPE_REQUIRED");
        if (!d.tracking) e.tracking = t("ADMIN_EXERCISE_TRACKING_REQUIRED");
        const uses = USES[d.tracking as ExerciseTracking] ?? [];
        if (uses.includes("sets") && d.sets.trim() && !whole(d.sets, 1, 10))
          e.sets = t("ADMIN_EXERCISE_SETS_ERROR");
        if (uses.includes("reps") && d.reps.trim() && !whole(d.reps, 1, 200))
          e.reps = t("ADMIN_EXERCISE_REPS_ERROR");
        if (uses.includes("weight") && d.weight.trim() && !kg(d.weight))
          e.weight = t("ADMIN_EXERCISE_WEIGHT_ERROR");
        if (uses.includes("duration") && (d.hours.trim() || d.minutes.trim())) {
          const bad =
            (d.hours.trim() && !whole(d.hours, 0, 5)) ||
            (d.minutes.trim() && !whole(d.minutes, 0, 59)) ||
            totalMinutes(d) < 1 ||
            totalMinutes(d) > 300;
          if (bad) e.duration = t("ADMIN_EXERCISE_DURATION_ERROR");
        }
        if (d.equipment.trim().length > 60)
          e.equipment = t("ADMIN_EXERCISE_EQUIPMENT_ERROR");
        if (d.description.trim().length > 500)
          e.description = t("ADMIN_EXERCISE_DESCRIPTION_ERROR");
        const v = d.video.trim();
        if (v && (!/^https:\/\/[^\s/]+\S*$/i.test(v) || v.length > 500))
          e.video = t("ADMIN_EXERCISE_VIDEO_ERROR");
        return Object.keys(e).length ? e : null;
      }}
    />
  );
}
