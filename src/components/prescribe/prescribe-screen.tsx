"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/ui/app-link";
import useUnsavedGuard from "@/hooks/use-unsaved-guard";
import UnsavedChangesDialog from "@/components/ui/unsaved-changes-dialog";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import { validateRows } from "@/lib/prescribing/validate";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { clinicDateIso, type PatientList } from "@/lib/patient";
import type { PrescriptionsCardData } from "@/lib/patient/erp-prescriptions";
import {
  formatIsoDate,
  parseStrength,
  startBounds,
} from "@/lib/prescribing/calc";
import type { PrescribeMasters } from "@/lib/prescribing/erp-masters";
import type { IssueResult } from "@/lib/prescribing/erp-issue";
import Alert from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import PdfViewer from "@/components/ui/pdf-viewer";
import { SkeletonBlock, SkeletonCard } from "@/components/ui/skeleton-variants";
import DoseHistory from "@/components/patient/dose-history";
import PrescriptionsCard from "@/components/patient/prescriptions-card";
import Textarea from "@/components/ui/textarea";
import PrescribeRow, {
  applyRowChange,
  emptyRow,
  type Ongoing,
  type RowState,
} from "@/components/prescribe/prescribe-row";

/** "22 Sep – 19 Oct 2026" -> "19 Oct 2026": the end of the last step the ERP lists. */
function untilOf(steps: string[]): string | null {
  const last = steps[steps.length - 1];
  const match = last ? /[–-]\s*(\d{1,2} \w{3} \d{4})\s*$/.exec(last) : null;
  return match ? match[1] : null;
}

type Patient = { id: string; name: string };
type Attachment = {
  name: string;
  ticket: string | null;
  state: "uploading" | "ready" | "failed";
};
const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = /\.(pdf|jpe?g|png)$/i;

type Props = {
  /** Patient from the URL (opened from Patient Details); null for the plain menu entry. */
  patientId: string | null;
  /** Where "← Patient Details" goes for a given patient id. */
  detailsBase: string;
  now?: () => Date;
};

/**
 * Prescribe & Titrate (END-013 to END-019). Master lists and the patient's current
 * medicines are loaded from the ERP; the ERP checks every prescription rule and
 * its field messages are shown on the matching row. Nothing is kept in browser
 * storage, and success is shown only after the ERP confirms.
 */
export default function PrescribeScreen({
  detailsBase,
  now = () => new Date(),
  patientId,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const today = clinicDateIso(now());
  const bounds = startBounds(today);
  const nextKey = useRef(1);
  const newRow = () => emptyRow(`r${nextKey.current++}`);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [masters, setMasters] = useState<PrescribeMasters | null>(null);
  const [card, setCard] = useState<PrescriptionsCardData | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [rows, setRows] = useState<RowState[]>(() => [emptyRow("r0")]);
  const [startDate, setStartDate] = useState(today);
  const [note, setNote] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<IssueResult | null>(null);
  const [issuedFor, setIssuedFor] = useState<{
    patient: string;
    date: Date;
  } | null>(null);
  const [viewing, setViewing] = useState(false);
  // Bumped after an issue so the history sections reload from the server (not optimistic).
  const [historyVersion, setHistoryVersion] = useState(0);
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<Patient[] | null>(null);
  const [activeMatch, setActiveMatch] = useState(0);
  const [confirmSwitch, setConfirmSwitch] = useState<Patient | null>(null);
  const idempotencyKey = useRef<string | null>(null);

  const dirty =
    rows.some((r) => r.medication) || note.trim() !== "" || attachment !== null;

  // The patient from the URL: loads once, same not-found for unknown and out of scope.
  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    void apiRequest<{ header: { id: string; name: string } }>(
      `/api/patients/${encodeURIComponent(patientId)}`,
    )
      .then(({ data }) => {
        if (!cancelled)
          setPatient({ id: data.header.id, name: data.header.name });
      })
      .catch((error) => {
        if (cancelled) return;
        if ((error as { kind?: string }).kind === "not_found")
          setNotFound(true);
        else setLoadError(error);
      });
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  const loadData = useCallback(async (id: string) => {
    setLoadError(null);
    try {
      const [m, c] = await Promise.all([
        apiRequest<PrescribeMasters>("/api/prescribe/masters"),
        apiRequest<PrescriptionsCardData>(
          `/api/patients/${encodeURIComponent(id)}/prescriptions`,
        ),
      ]);
      setMasters(m.data);
      setCard(c.data);
    } catch (error) {
      if ((error as { kind?: string }).kind === "not_found") setNotFound(true);
      else setLoadError(error);
    }
  }, []);

  useEffect(() => {
    if (!patient) return;
    const start = setTimeout(() => void loadData(patient.id), 0);
    return () => clearTimeout(start);
  }, [patient, loadData]);

  // Patient search for the picker.
  useEffect(() => {
    if (patientId && patient) return;
    const term = search.trim();
    if (!term) return;
    const timer = setTimeout(() => {
      void apiRequest<PatientList>("/api/patients", {
        // The ERP accepts only 20, 100, 500 or 2500 a page; show the first 8.
        params: { search: term, pageSize: 20 },
      })
        .then(({ data }) =>
          setMatches(
            data.rows.slice(0, 8).map((r) => ({ id: r.id, name: r.name })),
          ),
        )
        .catch(() => setMatches([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [search, patientId, patient]);

  const ongoingOf = useMemo(() => {
    const map = new Map<string, Ongoing>();
    for (const m of card?.medicines ?? [])
      if (m.status === "ONGOING")
        map.set(m.medication, {
          medication: m.medication,
          dose: m.dose,
          strength: parseStrength(m.dose) ? m.dose : null,
          // Guide v5 (W7): the step in force, with its own end date and weekday.
          until: m.current ? formatIsoDate(m.current.until) : untilOf(m.steps),
          weeklyDay: m.current?.weeklyDay ?? null,
          nextStart: m.next?.start ?? null,
        });
    return map;
  }, [card]);

  const reset = () => {
    nextKey.current = 1;
    setRows([newRow()]);
    setStartDate(today);
    setNote("");
    setAttachment(null);
    setErrors({});
    setFormError(null);
    setAttachError(null);
    idempotencyKey.current = null;
  };

  const choosePatient = (next: Patient) => {
    if (patient && patient.id !== next.id && dirty) {
      setConfirmSwitch(next);
      return;
    }
    applyPatient(next);
  };
  const applyPatient = (next: Patient) => {
    reset();
    setIssued(null);
    setMasters(null);
    setCard(null);
    setPatient(next);
    setSearch("");
    setMatches(null);
    setConfirmSwitch(null);
  };

  const patchRow = (index: number, patch: Partial<RowState>) =>
    setRows((current) =>
      current.map((row, i) => {
        if (i !== index || !masters) return row;
        const medication = patch.medication ?? row.medication;
        return applyRowChange(
          row,
          patch,
          masters,
          ongoingOf.get(medication),
          startDate,
        );
      }),
    );

  const changeStartDate = (value: string) => {
    setStartDate(value);
    if (!masters) return;
    setRows((current) =>
      current.map((row) =>
        applyRowChange(row, {}, masters, ongoingOf.get(row.medication), value),
      ),
    );
  };

  const attach = async (file: File | undefined) => {
    if (!file || !patient) return;
    setAttachError(null);
    if (!FILE_TYPES.test(file.name) || file.size < 1) {
      setAttachError(getUiLabel("ENDO_PRESCRIBE_ATTACH_TYPE_ERROR"));
      return;
    }
    if (file.size > MAX_FILE) {
      setAttachError(getUiLabel("ENDO_PRESCRIBE_ATTACH_SIZE_ERROR"));
      return;
    }
    setAttachment({ name: file.name, ticket: null, state: "uploading" });
    try {
      const { data } = await apiRequest<{
        uploadUrl: string;
        headers: Record<string, string>;
        ticket: string;
      }>(
        `/api/patients/${encodeURIComponent(patient.id)}/prescriptions/attachment`,
        {
          method: "POST",
          body: { fileName: file.name, size: file.size },
        },
      );
      const put = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: data.headers,
        body: file,
      });
      if (!put.ok) throw new Error("upload");
      setAttachment({ name: file.name, ticket: data.ticket, state: "ready" });
    } catch {
      setAttachment(null);
      setAttachError(getUiLabel("ENDO_PRESCRIBE_ATTACH_FAILED"));
    }
  };

  const localErrors = () => {
    const found: Record<string, string> = {};
    if (!startDate)
      found.startDate = getUiLabel("ENDO_PRESCRIBE_START_DATE_REQUIRED");
    else if (startDate < bounds.min || startDate > bounds.max)
      found.startDate = getUiLabel("ENDO_PRESCRIBE_START_DATE_RANGE");
    rows.forEach((row, i) => {
      if (row.instructions.length > 200)
        found[`rows.${i}.instructions`] = getUiLabel(
          "ENDO_PRESCRIBE_INSTRUCTIONS_TOO_LONG",
        );
    });
    if (note.length > 1000)
      found.note = getUiLabel("ENDO_PRESCRIBE_NOTE_TOO_LONG");
    // The ERP checks the same rules again; this saves the round trip and marks the row.
    if (masters)
      for (const issue of validateRows(rows, {
        ongoing: new Set(ongoingOf.keys()),
        activeMedicines: new Set(masters.medications.map((m) => m.name)),
        weeklyDosages: new Set(
          masters.dosages.filter((d) => d.weekly).map((d) => d.name),
        ),
      }))
        found[issue.key] ??= issue.text(getUiLabel);
    return found;
  };

  const issue = async () => {
    if (!patient) {
      setErrors({
        patient: getUiLabel("ENDO_PRESCRIBE_PATIENT_REQUIRED_ERROR"),
      });
      return;
    }
    const found = localErrors();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) {
      focusAfterIssue.current = true;
      return;
    }
    setBusy(true);
    // One key per form session: a retry after a timeout returns the same prescription.
    idempotencyKey.current ??= crypto.randomUUID();
    try {
      const { data } = await apiRequest<IssueResult>(
        `/api/patients/${encodeURIComponent(patient.id)}/prescriptions/issue`,
        {
          method: "POST",
          headers: { "Idempotency-Key": idempotencyKey.current },
          body: {
            startDate,
            note: note.trim() || null,
            attachment: attachment?.ticket ?? null,
            rows: rows.map((r) => ({
              medication: r.medication || null,
              strength: r.strength || null,
              dosageForm: r.dosageForm || null,
              dosage: r.dosage || null,
              duration: r.duration || null,
              weeklyDay: r.weeklyDay || null,
              whenToTake: r.whenToTake || null,
              changeType: r.change || null,
              instructions: r.instructions.trim() || null,
              stopReason: r.stopReason || null,
              stopReasonOther: r.stopReasonOther.trim() || null,
            })),
          },
        },
      );
      setIssued(data);
      setIssuedFor({ patient: patient.name, date: new Date() });
      setViewing(true);
      reset();
      void loadData(patient.id);
      setHistoryVersion((v) => v + 1);
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      const fields = (
        failure as { details?: { fields?: Record<string, string> } }
      ).details?.fields;
      if (fields) {
        setErrors(fields);
        focusAfterIssue.current = true;
        // The ERP refused it, so nothing was created: a fresh key is safe.
        idempotencyKey.current = null;
        // Our form passed, but the ERP says a course is (not) ongoing: the medicines changed
        // since this page loaded (END-017 AC-10). Reload the Current lines, keep every entry.
        if (
          Object.keys(fields).some((k) =>
            /^(lines|rows)\.\d+\.change_type$/.test(k),
          )
        ) {
          setFormError(getUiLabel("ENDO_PRESCRIBE_STALE_ERROR"));
          void loadData(patient.id);
        }
      } else if (code === "not_a_doctor")
        setFormError(getUiLabel("ENDO_PRESCRIBE_NOT_DOCTOR_ERROR"));
      else if (
        code === "idempotency_key_reused" ||
        code === "request_in_progress"
      )
        setFormError(getUiLabel("ENDO_PRESCRIBE_IN_PROGRESS_ERROR"));
      else setFormError(getUiLabel(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

  const used = (index: number) =>
    new Set(
      rows
        .filter((r, i) => i !== index && r.medication)
        .map((r) => r.medication),
    );
  // "← Patient Details" and every other in-app link ask before throwing away typed rows (AC-4).
  const guard = useUnsavedGuard(dirty);
  const ready = patient && masters && card;
  // Loaders: the patient from the URL, then the master lists and medicines. Without them the
  // picker flashes before the name, and the form pops in after the page has settled.
  const loadingPatient = !!patientId && !patient && !notFound && !loadError;
  const loadingData = !!patient && !ready && !notFound && !loadError;
  const problems = Object.keys(errors).length;
  const open = search.trim() !== "";
  const formRef = useRef<HTMLDivElement>(null);
  const focusAfterIssue = useRef(false);
  useEffect(() => {
    if (!focusAfterIssue.current) return;
    focusAfterIssue.current = false;
    focusFirstInvalid(formRef.current);
  }, [errors]);

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("ENDO_PRESCRIBE_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {patient
            ? getUiLabel("ENDO_PRESCRIBE_SUBTITLE", { patient: patient.name })
            : getUiLabel("ENDO_PRESCRIBE_SUBTITLE_NO_PATIENT")}
        </p>
        {patient ? (
          <Link
            aria-disabled={busy || undefined}
            className={
              busy
                ? "pointer-events-none text-sm text-muted-foreground underline"
                : "text-sm underline"
            }
            href={`${detailsBase}/${encodeURIComponent(patient.id)}`}
            onClick={(event) => {
              if (busy) event.preventDefault();
            }}
            tabIndex={busy ? -1 : undefined}
          >
            {getUiLabel("ENDO_PRESCRIBE_BACK_LINK")}
          </Link>
        ) : null}
      </header>

      {notFound ? (
        <Alert variant="destructive">{getUiLabel("ERR_NOT_FOUND")}</Alert>
      ) : (
        <>
          <Card className="grid gap-2 p-4">
            <label className="text-sm font-medium" htmlFor="prescribe-patient">
              {getUiLabel("ENDO_PRESCRIBE_PATIENT_LABEL")}
            </label>
            {loadingPatient ? (
              <SkeletonBlock className="max-w-sm" lines={1} />
            ) : patient ? (
              <div className="flex items-center gap-3">
                <span id="prescribe-patient">
                  {patient.name} ({patient.id})
                </span>
                {!patientId ? (
                  <LabelButton
                    disabled={busy}
                    labelKey="ENDO_PRESCRIBE_CHANGE_PATIENT_BUTTON"
                    onClick={() => {
                      if (dirty) setConfirmSwitch({ id: "", name: "" });
                      else {
                        setPatient(null);
                        setMasters(null);
                        setCard(null);
                      }
                    }}
                    size="sm"
                    variant="outline"
                  />
                ) : null}
              </div>
            ) : (
              <>
                <Input
                  aria-activedescendant={
                    open && matches?.length
                      ? `prescribe-match-${activeMatch}`
                      : undefined
                  }
                  aria-autocomplete="list"
                  aria-controls="prescribe-matches"
                  aria-expanded={open}
                  aria-invalid={errors.patient ? true : undefined}
                  id="prescribe-patient"
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setActiveMatch(0);
                  }}
                  onKeyDown={(e) => {
                    if (!open || !matches?.length) return;
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveMatch((n) => (n + 1) % matches.length);
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveMatch(
                        (n) => (n - 1 + matches.length) % matches.length,
                      );
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      choosePatient(matches[activeMatch] ?? matches[0]);
                    } else if (e.key === "Escape") setSearch("");
                  }}
                  placeholder={getUiLabel("ENDO_PRESCRIBE_PATIENT_PLACEHOLDER")}
                  role="combobox"
                  value={search}
                />
                {errors.patient ? (
                  <p className="text-xs text-destructive">{errors.patient}</p>
                ) : null}
                {open && matches ? (
                  matches.length ? (
                    <ul
                      aria-label={getUiLabel("ENDO_PRESCRIBE_PATIENT_LABEL")}
                      className="grid gap-1"
                      id="prescribe-matches"
                      role="listbox"
                    >
                      {matches.map((m, index) => (
                        <li
                          aria-selected={index === activeMatch}
                          className={
                            "w-full cursor-pointer rounded-md border px-3 py-2 text-left text-sm hover:bg-muted" +
                            (index === activeMatch ? " bg-muted" : "")
                          }
                          id={`prescribe-match-${index}`}
                          key={m.id}
                          onClick={() => choosePatient(m)}
                          role="option"
                        >
                          {m.name} ({m.id})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {getUiLabel("ENDO_PRESCRIBE_PATIENT_NO_MATCH")}
                    </p>
                  )
                ) : null}
              </>
            )}
            {confirmSwitch ? (
              <Alert role="alertdialog" variant="warning">
                <p>
                  {getUiLabel("ENDO_PRESCRIBE_CHANGE_PATIENT_CONFIRM", {
                    patient: patient?.name ?? "",
                  })}
                </p>
                <div className="mt-2 flex gap-2">
                  <LabelButton
                    labelKey="COMMON_BUTTON_CONFIRM"
                    onClick={() =>
                      confirmSwitch.id
                        ? applyPatient(confirmSwitch)
                        : (reset(),
                          setPatient(null),
                          setMasters(null),
                          setCard(null),
                          setConfirmSwitch(null))
                    }
                    size="sm"
                  />
                  <LabelButton
                    labelKey="COMMON_BUTTON_CANCEL"
                    onClick={() => setConfirmSwitch(null)}
                    size="sm"
                    variant="outline"
                  />
                </div>
              </Alert>
            ) : null}
          </Card>

          {loadError ? (
            <div className="grid justify-items-start gap-2" role="alert">
              <p className="text-sm text-destructive">
                {getUiLabel(errorToLabelKey(loadError))}
              </p>
              <LabelButton
                labelKey="COMMON_BUTTON_TRY_AGAIN"
                onClick={() =>
                  patient ? void loadData(patient.id) : undefined
                }
                variant="outline"
              />
            </div>
          ) : null}

          {issued ? (
            <Alert variant="success">
              <p>
                {getUiLabel("ENDO_PRESCRIBE_ISSUED", { rx: issued.rxNumber })}
              </p>
              <LabelButton
                labelKey="ENDO_PRESCRIBE_VIEW_PDF"
                onClick={() => setViewing(true)}
                size="sm"
                variant="outline"
              />
            </Alert>
          ) : null}

          {patient && card && !card.canPrescribe ? (
            <Alert>{getUiLabel("ENDO_PRESCRIBE_CANNOT_PRESCRIBE")}</Alert>
          ) : null}

          {loadingData ? <SkeletonCard lines={6} /> : null}

          {ready && card.canPrescribe ? (
            <div ref={formRef}>
              <Card className="grid gap-4 p-4">
                <div>
                  <h2 className="text-base font-semibold">
                    {getUiLabel("ENDO_PRESCRIBE_TABLE_TITLE")}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {getUiLabel("ENDO_PRESCRIBE_TABLE_HELPER")}
                  </p>
                </div>
                {rows.map((row, i) => (
                  <PrescribeRow
                    canRemove={rows.length > 1}
                    disabled={busy}
                    errors={errors}
                    index={i}
                    key={row.key}
                    masters={masters}
                    row={row}
                    onChange={(patch) => patchRow(i, patch)}
                    onRemove={() => setRows((c) => c.filter((_, j) => j !== i))}
                    ongoing={ongoingOf.get(row.medication)}
                    startDate={startDate}
                    today={today}
                    usedElsewhere={used(i)}
                  />
                ))}
                {errors.rows ? (
                  <p className="text-sm text-destructive">{errors.rows}</p>
                ) : null}
                <div>
                  <LabelButton
                    disabled={busy || rows.length >= 30}
                    labelKey="ENDO_PRESCRIBE_ADD_ROW"
                    onClick={() => setRows((c) => [...c, newRow()])}
                    variant="outline"
                  />
                </div>

                <div className="grid gap-1">
                  <label
                    className="text-sm font-medium"
                    htmlFor="prescribe-start"
                  >
                    {getUiLabel("ENDO_PRESCRIBE_START_DATE_LABEL")}
                    <span aria-hidden="true"> *</span>
                  </label>
                  <Input
                    aria-invalid={errors.startDate ? true : undefined}
                    disabled={busy}
                    id="prescribe-start"
                    max={bounds.max}
                    min={bounds.min}
                    onChange={(e) => changeStartDate(e.target.value)}
                    type="date"
                    value={startDate}
                  />
                  <p className="text-xs text-muted-foreground">
                    {getUiLabel("ENDO_PRESCRIBE_START_DATE_HELPER")}
                  </p>
                  {errors.startDate ? (
                    <p className="text-xs text-destructive">
                      {errors.startDate}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-1">
                  <label
                    className="text-sm font-medium"
                    htmlFor="prescribe-note"
                  >
                    {getUiLabel("ENDO_PRESCRIBE_NOTE_LABEL")}
                  </label>
                  <Textarea
                    aria-invalid={errors.note ? true : undefined}
                    disabled={busy}
                    id="prescribe-note"
                    maxLength={1000}
                    placeholder={getUiLabel("ENDO_PRESCRIBE_NOTE_PLACEHOLDER")}
                    onChange={(e) => setNote(e.target.value)}
                    value={note}
                  />
                  <span className="text-xs text-muted-foreground">
                    {getUiLabel("ENDO_PRESCRIBE_NOTE_COUNTER", {
                      n: note.length,
                    })}
                  </span>
                  {errors.note ? (
                    <p className="text-xs text-destructive">{errors.note}</p>
                  ) : null}
                </div>

                <div className="grid gap-1">
                  <label
                    className="text-sm font-medium"
                    htmlFor="prescribe-file"
                  >
                    {getUiLabel("ENDO_PRESCRIBE_ATTACH_CHOOSE")}
                  </label>
                  <input
                    accept=".pdf,.jpg,.jpeg,.png"
                    disabled={busy || attachment?.state === "uploading"}
                    id="prescribe-file"
                    onChange={(e) => {
                      void attach(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                    type="file"
                  />
                  <p className="text-xs text-muted-foreground">
                    {getUiLabel("ENDO_PRESCRIBE_ATTACH_HELPER")}
                  </p>
                  {attachment ? (
                    <p className="flex items-center gap-2 text-sm">
                      <span>
                        {attachment.state === "uploading"
                          ? getUiLabel("ENDO_PRESCRIBE_ATTACH_UPLOADING")
                          : attachment.name}
                      </span>
                      {attachment.state === "ready" ? (
                        <LabelButton
                          aria-label={getUiLabel(
                            "ENDO_PRESCRIBE_ATTACH_REMOVE_ARIA",
                            {
                              name: attachment.name,
                            },
                          )}
                          disabled={busy}
                          labelKey="ENDO_PRESCRIBE_REMOVE_ROW_LABEL"
                          onClick={() => setAttachment(null)}
                          size="sm"
                          variant="outline"
                        />
                      ) : null}
                    </p>
                  ) : null}
                  {attachError ? (
                    <p className="text-xs text-destructive" role="alert">
                      {attachError}
                    </p>
                  ) : null}
                </div>

                {problems > 0 ? (
                  <p className="text-sm text-destructive" role="alert">
                    {getUiLabel("ENDO_PRESCRIBE_ERROR_SUMMARY", {
                      count: problems,
                    })}
                  </p>
                ) : null}
                {formError ? (
                  <p className="text-sm text-destructive" role="alert">
                    {formError}
                  </p>
                ) : null}
                <div className="grid justify-items-start gap-1">
                  <LabelButton
                    disabled={busy || attachment?.state === "uploading"}
                    isLoading={busy}
                    labelKey="ENDO_PRESCRIBE_ISSUE_BUTTON"
                    onClick={() => void issue()}
                  />
                  <p className="text-xs text-muted-foreground">
                    {getUiLabel("ENDO_PRESCRIBE_ISSUE_HELPER")}
                  </p>
                </div>
              </Card>
            </div>
          ) : null}
          <section className="grid gap-4">
            {patient ? (
              <>
                <p className="text-xs text-muted-foreground">
                  {getUiLabel("ENDO_PRESCRIBE_HISTORY_NO_SUGGESTION_NOTE")}
                </p>
                <PrescriptionsCard
                  key={`rx-${patient.id}-${historyVersion}`}
                  patientId={patient.id}
                />
                <DoseHistory
                  key={`dh-${patient.id}-${historyVersion}`}
                  patientId={patient.id}
                />
              </>
            ) : loadingPatient ? (
              <SkeletonCard lines={4} />
            ) : (
              <p className="text-sm text-muted-foreground">
                {getUiLabel("ENDO_PRESCRIBE_HISTORY_PLACEHOLDER")}
              </p>
            )}
          </section>
        </>
      )}
      <UnsavedChangesDialog
        onDiscard={guard.discard}
        onKeepEditing={guard.keepEditing}
        open={guard.dialogOpen}
      />
      {viewing && issued ? (
        <PdfViewer
          details={
            issuedFor
              ? getUiLabel("ENDO_PRESCRIBE_VIEWER_DETAILS", {
                  patient: issuedFor.patient,
                  date: issuedFor.date.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  }),
                })
              : undefined
          }
          fileName={issued.fileName}
          onOpenChange={(next) => {
            if (!next) setViewing(false);
          }}
          open
          src={`/api/prescriptions/${encodeURIComponent(issued.id)}/pdf`}
        />
      ) : null}
    </div>
  );
}
