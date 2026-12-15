"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import useUiLabels from "@/hooks/use-ui-label";
import useUnsavedGuard from "@/hooks/use-unsaved-guard";
import { apiRequest } from "@/lib/api/client";
import {
  answerText,
  QUESTION_HELPER,
  RATING_ENDS,
  type RecordState,
  type AssessmentRecord,
  type AssessmentSection,
} from "@/lib/patient/assessment-record";
import {
  deriveOnboardingStatus,
  onboardingBadgeText,
  type OnboardingResult,
} from "@/lib/patient/onboarding";
import { formatClinicDate } from "@/lib/patient";
import type { SaveFieldCode } from "@/lib/patient/assessment-save";
import { useToast } from "@/providers/toast-provider";
import QuestionField, {
  AnswerGrid,
  gridRows,
} from "@/components/patient/assessment-fields";
import Radio from "@/components/ui/radio";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonTable } from "@/components/ui/skeleton-variants";
import Tabs from "@/components/ui/tabs";
import UnsavedChangesDialog from "@/components/ui/unsaved-changes-dialog";

const REVIEW = "review";

type Props = {
  patientId: string;
  canEdit: boolean;
  /** `patient.edit_demographics`: may change Biological Sex (it changes the profile Gender). */
  canEditSex?: boolean;
};

/** Conditions are answered Yes / No one by one. */
const YES_NO_SECTIONS = [2];

/**
 * Assessment record page (ADM-020): title with the onboarding status, the seven section tabs
 * plus Review & score, a source badge per section and the read-only mode. The fields of each
 * section arrive with ADM-021 to ADM-024; until then a section lists its answers as text.
 * `dirty` flips the title to Not Saved and arms the leave-without-saving prompt.
 */
export default function AssessmentRecordScreen({
  canEdit,
  canEditSex = false,
  patientId,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const [record, setRecord] = useState<AssessmentRecord | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("1");
  // Only what changed is kept: answer code -> new value, and the new Biological Sex.
  const [changes, setChanges] = useState<Record<string, unknown>>({});
  const [sexChange, setSexChange] = useState<"Male" | "Female" | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, SaveFieldCode>>(
    {},
  );
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { toast } = useToast();
  const dirty = Object.keys(changes).length > 0 || sexChange !== null;
  const guard = useUnsavedGuard(dirty);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiRequest<AssessmentRecord>(
        `/api/patients/${encodeURIComponent(patientId)}/assessment`,
      );
      setRecord(data);
      setError(null);
    } catch (failure) {
      // No stale patient data stays on screen after a refusal.
      setRecord(null);
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const back = (
    <Link
      className="w-fit text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      href="/patients"
    >
      {getUiLabel("ADMIN_OASIS_RECORD_BACK_BUTTON")}
    </Link>
  );

  if (loading)
    return (
      <div className="grid gap-4">
        {back}
        <SkeletonTable columns={3} />
      </div>
    );

  if (error || !record) {
    const gone =
      (error as { kind?: string } | null)?.kind === "not_found" ||
      (error as { kind?: string } | null)?.kind === "forbidden";
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        {back}
        <p className="text-sm">
          {getUiLabel(gone ? "ERR_NOT_FOUND" : "ADMIN_OASIS_RECORD_LOAD_ERROR")}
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

  const status: OnboardingResult = {
    ...deriveOnboardingStatus(
      record.status === "AWAITING_PATIENT" ||
        record.status === "SKIPPED_BY_PATIENT"
        ? Array.from({ length: record.done }, (_, i) => i + 1)
        : [1, 2, 3, 4, 5, ...(record.status === "COMPLETE" ? [6, 7] : [])],
    ),
    status: record.status,
  };

  const effectiveSex = sexChange ?? record.sex;
  const isFemale = effectiveSex === "Female";
  const valueOf = (code: string) =>
    code in changes ? changes[code] : (record.answers[code] ?? null);
  const setAnswer = (code: string, value: unknown) => {
    setChanges((current) => {
      const next = { ...current };
      const original = record.answers[code] ?? null;
      if (JSON.stringify(value) === JSON.stringify(original)) delete next[code];
      else next[code] = value;
      return next;
    });
    setFieldErrors((current) => {
      if (!(code in current)) return current;
      const next = { ...current };
      delete next[code];
      return next;
    });
  };
  const sectionOf = (code: string) =>
    record.sections.find((s) => s.questions.some((q) => q.code === code))
      ?.number;
  const errorSections = new Set(
    Object.keys(fieldErrors)
      .map(sectionOf)
      .filter((n) => n !== undefined),
  );

  const save = async () => {
    if (busy || !dirty) return;
    setBusy(true);
    setSaveError(null);
    try {
      const { data } = await apiRequest<{
        state: RecordState;
        changedSections: number[];
      }>(`/api/patients/${encodeURIComponent(patientId)}/assessment`, {
        method: "POST",
        body: {
          answers: changes,
          ...(sexChange && sexChange !== record.sex ? { sex: sexChange } : {}),
          expectedModified: record.expectedModified,
        },
      });
      setRecord({ ...record, ...data.state });
      setChanges({});
      setSexChange(null);
      setFieldErrors({});
      toast({
        message: getUiLabel(
          data.changedSections.length
            ? "ADMIN_OASIS_SAVED_TOAST"
            : "ADMIN_OASIS_NO_CHANGES_TOAST",
        ),
        tone: "success",
      });
    } catch (failure) {
      const { code, details } = failure as {
        code?: string;
        details?: { fields?: Record<string, SaveFieldCode> };
      };
      if (details?.fields) {
        // Nothing was written; every wrong field is named at once.
        setFieldErrors(details.fields);
        setSaveError(getUiLabel("ADMIN_OASIS_SAVE_FIELDS_ERROR"));
        const first = sectionOf(Object.keys(details.fields)[0]);
        if (first) setTab(String(first));
      } else if (code === "conflict") {
        setSaveError(getUiLabel("ADMIN_OASIS_SAVE_CONFLICT_ERROR"));
      } else {
        setSaveError(getUiLabel("ADMIN_OASIS_SAVE_ERROR"));
      }
    } finally {
      setBusy(false);
    }
  };

  const badgeFor = (section: AssessmentSection) => {
    // The ERP gives sections 1-6 a source badge; section 7 (labs) has none.
    if (section.number === 7) return null;
    const badge = record.badges[section.number];
    if (!badge)
      return (
        <Badge variant="neutral">
          {getUiLabel("ADMIN_OASIS_SOURCE_NONE_BADGE")}
        </Badge>
      );
    const date = formatClinicDate(badge.at);
    return badge.source === "patient" ? (
      <Badge variant="info">
        {getUiLabel("ADMIN_OASIS_SOURCE_PATIENT_BADGE", { date })}
      </Badge>
    ) : (
      <Badge variant="success">
        {badge.by
          ? getUiLabel("ADMIN_OASIS_SOURCE_CLINIC_BADGE", {
              staff: badge.by,
              date,
            })
          : getUiLabel("ADMIN_OASIS_SOURCE_CLINIC_NO_NAME_BADGE", { date })}
      </Badge>
    );
  };

  const dash = getUiLabel("PATIENT_VALUE_NONE_LABEL");
  const helperOf = (label: string) => {
    const key = QUESTION_HELPER[label.trim().toLowerCase()];
    return key ? getUiLabel(key as never) : null;
  };
  const endsOf = (label: string): [string, string] | undefined => {
    const keys = RATING_ENDS[label.trim().toLowerCase()];
    return keys
      ? [getUiLabel(keys[0] as never), getUiLabel(keys[1] as never)]
      : undefined;
  };
  const sectionBody = (section: AssessmentSection) => (
    <div className="grid gap-4" key={record.expectedModified ?? "none"}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold">
          {getUiLabel("ADMIN_OASIS_SECTION_HEADER", {
            section: section.name,
            domain: section.domain,
          })}
        </h2>
        {badgeFor(section)}
      </div>
      {section.number === 4 ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("ADMIN_OASIS_S4_NOTE")}
        </p>
      ) : null}
      {section.number === 1 ? (
        <fieldset className="grid gap-1" disabled={!canEdit || !canEditSex}>
          <legend className="text-sm font-medium">
            {getUiLabel("ADMIN_OASIS_SEX_LABEL")}
          </legend>
          <div className="flex gap-6">
            {(["Male", "Female"] as const).map((sex) => (
              <Radio
                checked={effectiveSex === sex}
                key={sex}
                label={getUiLabel(
                  sex === "Male"
                    ? "ADMIN_OASIS_SEX_MALE"
                    : "ADMIN_OASIS_SEX_FEMALE",
                )}
                name="oasis-sex"
                onChange={() => setSexChange(sex === record.sex ? null : sex)}
                value={sex}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {getUiLabel("ADMIN_OASIS_SEX_HELPER")}
          </p>
        </fieldset>
      ) : null}
      {canEdit && section.number === 5 && gridRows(section.questions).length ? (
        <AnswerGrid
          disabled={busy}
          errors={fieldErrors}
          helper={getUiLabel("ADMIN_OASIS_QOL_GRID_HELPER")}
          onChange={setAnswer}
          rows={gridRows(section.questions)}
          title={getUiLabel("ADMIN_OASIS_QOL_GRID_LABEL")}
          value={valueOf}
        />
      ) : null}
      <dl className="grid gap-2 text-sm">
        {section.questions.map((question) => {
          // The grid above already draws these.
          if (
            canEdit &&
            section.number === 5 &&
            gridRows(section.questions).includes(question)
          )
            return null;
          if (canEdit)
            return (
              <div className="grid gap-1" key={question.code}>
                <dt className="text-sm font-medium">{question.label}</dt>
                {helperOf(question.label) ? (
                  <dd className="text-xs text-muted-foreground">
                    {helperOf(question.label)}
                  </dd>
                ) : null}
                <dd>
                  <QuestionField
                    disabled={busy}
                    ends={endsOf(question.label)}
                    error={fieldErrors[question.code]}
                    isFemale={isFemale}
                    onChange={(v) => setAnswer(question.code, v)}
                    question={question}
                    value={valueOf(question.code)}
                    yesNo={
                      question.kind === "multiple" &&
                      YES_NO_SECTIONS.includes(section.number)
                    }
                  />
                </dd>
              </div>
            );
          const text = answerText(question, record.answers[question.code]);
          return (
            <div
              className="grid gap-0.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
              key={question.code}
            >
              <dt className="text-muted-foreground">{question.label}</dt>
              <dd>
                {text ?? (
                  <span className="text-muted-foreground">
                    {getUiLabel("ADMIN_OASIS_NOT_ANSWERED")}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
        {section.labs.map((lab) => {
          const value = record.labs[lab.code];
          return (
            <div
              className="grid gap-0.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
              key={lab.code}
            >
              <dt className="text-muted-foreground">{lab.label ?? lab.code}</dt>
              <dd>
                {lab.label === null
                  ? getUiLabel("ADMIN_OASIS_LABS_NOT_SET_UP")
                  : value
                    ? `${value.value}${lab.unit ? ` ${lab.unit}` : ""}`
                    : dash}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );

  const tabs = [
    ...record.sections.map((section) => {
      const name = `${section.number} ${section.name}`;
      const complete = record.complete[section.number] === true;
      return {
        value: String(section.number),
        label: (
          <span className="inline-flex items-center gap-1.5">
            {name}
            {errorSections.has(section.number) ? (
              <span
                aria-label={getUiLabel("ADMIN_OASIS_SECTION_ERROR_ARIA", {
                  tab: name,
                })}
                className="size-2 rounded-full bg-destructive"
                role="img"
              />
            ) : null}
            {complete ? (
              <span
                aria-label={getUiLabel("ADMIN_OASIS_SECTION_COMPLETE_ARIA", {
                  tab: name,
                })}
                className="size-2 rounded-full bg-success"
                role="img"
              />
            ) : null}
          </span>
        ),
        content: sectionBody(section),
      };
    }),
    {
      value: REVIEW,
      label: getUiLabel("ADMIN_OASIS_TAB_REVIEW"),
      content: (
        <div className="grid gap-2 text-sm">
          <h2 className="text-base font-semibold">
            {getUiLabel("ADMIN_OASIS_TAB_REVIEW")}
          </h2>
          <p>
            <span className="text-muted-foreground">
              {getUiLabel("ADMIN_OASIS_REVIEW_SCORE_LABEL")}:{" "}
            </span>
            {record.score
              ? getUiLabel("ADMIN_OASIS_REVIEW_SCORE_VALUE", {
                  percent: record.score.percent,
                  band: record.score.band,
                  points: record.score.points,
                  max: record.score.max,
                })
              : getUiLabel("ADMIN_OASIS_REVIEW_NO_SCORE")}
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-center gap-3">
        {back}
        <h1 className="text-2xl font-semibold">
          {getUiLabel("ADMIN_OASIS_RECORD_TITLE", {
            patient: record.patientName,
          })}
        </h1>
        {dirty ? (
          <Badge variant="warning">
            {getUiLabel("ADMIN_OASIS_RECORD_NOT_SAVED_BADGE")}
          </Badge>
        ) : (
          <Badge variant={status.tone}>
            {onboardingBadgeText(status, getUiLabel)}
          </Badge>
        )}
        {canEdit ? (
          <LabelButton
            className="ml-auto"
            disabled={!dirty}
            isLoading={busy}
            labelKey="ADMIN_OASIS_RECORD_SAVE_BUTTON"
            onClick={() => void save()}
          />
        ) : null}
      </header>
      {saveError ? (
        <p
          className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {saveError}
        </p>
      ) : null}
      {canEdit ? null : (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("ADMIN_OASIS_READ_ONLY_NOTE")}
        </p>
      )}
      <Card className="p-4">
        <Tabs
          ariaLabel={getUiLabel("ADMIN_OASIS_TABS_ARIA")}
          onValueChange={setTab}
          tabs={tabs}
          value={tab}
        />
      </Card>
      <UnsavedChangesDialog
        onDiscard={guard.discard}
        onKeepEditing={guard.keepEditing}
        open={guard.dialogOpen}
      />
    </div>
  );
}
