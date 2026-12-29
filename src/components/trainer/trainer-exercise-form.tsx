"use client";

import { useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { AppError, errorToLabelKey } from "@/lib/errors/app-error";
import {
  EXERCISE_TRACKINGS,
  EXERCISE_TYPES,
  type ExerciseRow,
} from "@/lib/masters/activity";
import {
  IMAGE_EXTENSIONS,
  MAX_EXERCISE_NAME,
  MAX_IMAGE_BYTES,
  TRACKING_NAME,
  TYPE_NAME,
  checkNewExercise,
  newExerciseBody,
  type NewExerciseDraft,
  type NewExerciseErrors,
} from "@/lib/trainer/exercise-library";
import { TRACKING } from "@/lib/trainer/marking";
import { useToast } from "@/providers/toast-provider";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";

const BLANK: NewExerciseDraft = {
  name: "",
  bodyPart: "",
  type: "",
  tracking: "",
  sets: "",
  reps: "",
  weight: "",
  hours: "",
  minutes: "",
  ticket: "",
};
const NAME_ERROR = {
  required: "TRAINER_EXERCISE_NAME_ERROR_REQUIRED",
  length: "TRAINER_EXERCISE_NAME_ERROR_LENGTH",
  invalid: "TRAINER_EXERCISE_NAME_ERROR_INVALID",
  duplicate: "TRAINER_EXERCISE_NAME_ERROR_DUPLICATE",
} as const;

/**
 * "+ New exercise" (TRN-013), from the library and from the plan builder's picker. The ERP saves
 * it active, added by the signed-in trainer and not shown to patients; an Admin alone can change
 * it afterwards, so there is no edit here. One image is mandatory (the ERP's rule).
 */
export default function TrainerExerciseForm({
  bodyParts,
  existingNames,
  onClose,
  onSaved,
  trainerName,
}: {
  bodyParts: string[];
  existingNames: string[];
  trainerName: string;
  onClose: () => void;
  onSaved: (exercise: ExerciseRow) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [d, setD] = useState<NewExerciseDraft>(BLANK);
  const [errors, setErrors] = useState<NewExerciseErrors>({});
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [nameTaken, setNameTaken] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<NewExerciseDraft>) => {
    setD((cur) => ({ ...cur, ...patch }));
    setFailure(null);
  };
  const tracking = d.tracking ? (TRACKING[d.tracking] ?? null) : null;
  const uses = {
    sets: tracking === "SETS_REPS" || tracking === "SETS_REPS_WEIGHT",
    reps: tracking !== null && tracking !== "DURATION",
    weight: tracking === "SETS_REPS_WEIGHT",
    duration: tracking === "DURATION",
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setImageError(null);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!(IMAGE_EXTENSIONS as readonly string[]).includes(ext))
      return setImageError(t("TRAINER_EXERCISE_IMAGE_ERROR_TYPE"));
    if (file.size > MAX_IMAGE_BYTES || file.size < 1)
      return setImageError(t("TRAINER_EXERCISE_IMAGE_ERROR_SIZE"));
    setUploading(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const { data } = await apiRequest<{ ticket: string }>(
        "/api/trainer/exercises/image",
        { method: "POST", body },
      );
      set({ ticket: data.ticket });
      setImageName(file.name);
      setErrors((e) => ({ ...e, image: undefined }));
    } catch {
      set({ ticket: "" });
      setImageName(null);
      setImageError(t("TRAINER_EXERCISE_IMAGE_ERROR_UPLOAD"));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const found = checkNewExercise(d, [...existingNames, ...nameTaken]);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setFailure(null);
    try {
      const { data } = await apiRequest<ExerciseRow>("/api/trainer/exercises", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: newExerciseBody(d),
      });
      // The toast only after the ERP confirmed.
      toast({ message: t("TRAINER_EXERCISE_SAVE_TOAST"), tone: "success" });
      onSaved(data);
    } catch (error) {
      const fields = (
        (error as AppError).details as
          { fields?: Record<string, string> } | undefined
      )?.fields;
      if (fields?.exercise) {
        // The ERP names the field; the likely reason is the name being taken (a second try
        // after a lost answer, or an inactive exercise of the same name).
        setNameTaken((n) => [...n, d.name.trim().replace(/\s+/g, " ")]);
        setErrors({ name: "duplicate" });
      } else if (fields?.image_tickets || fields?.ticket) {
        set({ ticket: "" });
        setImageName(null);
        setImageError(t("TRAINER_EXERCISE_IMAGE_ERROR_UPLOAD"));
      } else if (fields?.body_part) setErrors({ bodyPart: "required" });
      else
        setFailure(
          t(
            error instanceof AppError && error.kind !== "server"
              ? errorToLabelKey(error)
              : "TRAINER_EXERCISE_SAVE_ERROR",
          ),
        );
    } finally {
      setSaving(false);
    }
  };

  const field = "grid gap-1 text-sm";
  const err = (text: string | undefined) =>
    text ? (
      <span className="text-xs text-destructive" role="alert">
        {text}
      </span>
    ) : null;
  const num = (
    key: "sets" | "reps" | "weight" | "hours" | "minutes",
    label: Parameters<typeof t>[0],
    placeholder: Parameters<typeof t>[0],
    mode: "numeric" | "decimal",
    invalid: boolean,
  ) => (
    <label className={field}>
      {t(label as never)}
      <Input
        aria-invalid={invalid || undefined}
        className="h-11 md:h-10"
        inputMode={mode}
        onChange={(e) => set({ [key]: e.target.value })}
        placeholder={t(placeholder as never)}
        value={d[key]}
      />
    </label>
  );

  return (
    <Dialog
      footer={
        <div className="flex w-full justify-end gap-2">
          <LabelButton
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            variant="outline"
          />
          <LabelButton
            disabled={saving || uploading}
            labelKey="COMMON_BUTTON_SAVE"
            onClick={() => void save()}
          />
        </div>
      }
      onOpenChange={(o) => !o && onClose()}
      open
      title={t("TRAINER_EXERCISE_FORM_TITLE")}
    >
      <div className="grid gap-4">
        <p className="text-sm text-muted-foreground">
          {t("TRAINER_EXERCISE_ADDED_BY_NOTE", { trainer: trainerName })}
        </p>
        {failure ? (
          <p className="text-sm text-destructive" role="alert">
            {failure}
          </p>
        ) : null}
        <label className={field}>
          {t("TRAINER_EXERCISE_NAME_LABEL")}
          <Input
            aria-invalid={errors.name ? true : undefined}
            className="h-11 md:h-10"
            maxLength={MAX_EXERCISE_NAME + 20}
            onChange={(e) => set({ name: e.target.value })}
            placeholder={t("TRAINER_EXERCISE_NAME_PLACEHOLDER")}
            value={d.name}
          />
          {err(errors.name ? t(NAME_ERROR[errors.name]) : undefined)}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={field}>
            {t("TRAINER_EXERCISE_BODY_PART_LABEL")}
            <Select
              aria-invalid={errors.bodyPart ? true : undefined}
              className="h-11 md:h-10"
              onChange={(e) => set({ bodyPart: e.target.value })}
              value={d.bodyPart}
            >
              <option value="">
                {t("TRAINER_EXERCISE_BODY_PART_PLACEHOLDER")}
              </option>
              {bodyParts.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </Select>
            {err(
              errors.bodyPart
                ? t("TRAINER_EXERCISE_BODY_PART_ERROR")
                : undefined,
            )}
          </label>
          <label className={field}>
            {t("TRAINER_EXERCISE_TYPE_LABEL")}
            <Select
              aria-invalid={errors.type ? true : undefined}
              className="h-11 md:h-10"
              onChange={(e) => set({ type: e.target.value })}
              value={d.type}
            >
              <option value="">{t("TRAINER_EXERCISE_TYPE_PLACEHOLDER")}</option>
              {EXERCISE_TYPES.map((x) => (
                <option key={x} value={x}>
                  {t(TYPE_NAME[x])}
                </option>
              ))}
            </Select>
            {err(errors.type ? t("TRAINER_EXERCISE_TYPE_ERROR") : undefined)}
          </label>
        </div>
        <label className={field}>
          {t("TRAINER_EXERCISE_TRACKING_LABEL")}
          <Select
            aria-invalid={errors.tracking ? true : undefined}
            className="h-11 md:h-10"
            onChange={(e) => set({ tracking: e.target.value })}
            value={d.tracking}
          >
            <option value="">
              {t("TRAINER_EXERCISE_TRACKING_PLACEHOLDER")}
            </option>
            {EXERCISE_TRACKINGS.map((x) => (
              <option key={x} value={x}>
                {t(TRACKING_NAME[x])}
              </option>
            ))}
          </Select>
          {err(
            errors.tracking ? t("TRAINER_EXERCISE_TRACKING_ERROR") : undefined,
          )}
        </label>
        {tracking ? (
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">
              {t("TRAINER_EXERCISE_DEFAULT_TARGET_LABEL")}
            </legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {uses.sets
                ? num(
                    "sets",
                    "TRAINER_EXERCISE_SETS_LABEL",
                    "TRAINER_EXERCISE_SETS_PLACEHOLDER",
                    "numeric",
                    !!errors.sets,
                  )
                : null}
              {uses.reps
                ? num(
                    "reps",
                    "TRAINER_EXERCISE_REPS_LABEL",
                    "TRAINER_EXERCISE_REPS_PLACEHOLDER",
                    "numeric",
                    !!errors.reps,
                  )
                : null}
              {uses.weight
                ? num(
                    "weight",
                    "TRAINER_EXERCISE_WEIGHT_LABEL",
                    "TRAINER_EXERCISE_WEIGHT_PLACEHOLDER",
                    "decimal",
                    !!errors.weight,
                  )
                : null}
              {uses.duration ? (
                <>
                  {num(
                    "hours",
                    "TRAINER_EXERCISE_HOURS_LABEL",
                    "TRAINER_EXERCISE_HOURS_PLACEHOLDER",
                    "numeric",
                    !!errors.duration,
                  )}
                  {num(
                    "minutes",
                    "TRAINER_EXERCISE_MINUTES_LABEL",
                    "TRAINER_EXERCISE_MINUTES_PLACEHOLDER",
                    "numeric",
                    !!errors.duration,
                  )}
                </>
              ) : null}
            </div>
            {err(
              errors.sets ? t("TRAINER_PLAN_BUILDER_ERROR_SETS") : undefined,
            )}
            {err(
              errors.reps ? t("TRAINER_PLAN_BUILDER_ERROR_REPS") : undefined,
            )}
            {err(
              errors.weight
                ? t("TRAINER_PLAN_BUILDER_ERROR_WEIGHT")
                : undefined,
            )}
            {err(
              errors.duration
                ? t("TRAINER_PLAN_BUILDER_ERROR_DURATION")
                : undefined,
            )}
          </fieldset>
        ) : null}
        <div className={field}>
          <span>{t("TRAINER_EXERCISE_IMAGE_LABEL")}</span>
          <input
            accept=".jpg,.jpeg,.png,.gif,.webp"
            aria-label={t("TRAINER_EXERCISE_IMAGE_LABEL")}
            className="sr-only"
            data-testid="exercise-image"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
            ref={fileRef}
            type="file"
          />
          <div className="flex flex-wrap items-center gap-3">
            <LabelButton
              disabled={uploading}
              labelKey={
                imageName
                  ? "TRAINER_EXERCISE_IMAGE_CHANGE"
                  : "TRAINER_EXERCISE_IMAGE_CHOOSE"
              }
              onClick={() => fileRef.current?.click()}
              variant="outline"
            />
            <span aria-live="polite" className="text-xs text-muted-foreground">
              {uploading
                ? t("TRAINER_EXERCISE_IMAGE_UPLOADING")
                : imageName
                  ? t("TRAINER_EXERCISE_IMAGE_READY", { name: imageName })
                  : t("TRAINER_EXERCISE_IMAGE_HELP")}
            </span>
          </div>
          {err(
            imageError ??
              (errors.image
                ? t("TRAINER_EXERCISE_IMAGE_ERROR_REQUIRED")
                : undefined),
          )}
        </div>
      </div>
    </Dialog>
  );
}
