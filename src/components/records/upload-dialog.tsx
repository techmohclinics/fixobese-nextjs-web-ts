"use client";

import { useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey, isAppError } from "@/lib/errors/app-error";
import { safeDisplayName } from "@/lib/files";
import { localToday } from "@/lib/patient/new-patient";
import {
  FILE_NAME_MAX,
  NAME_MAX,
  NOTE_MAX,
  type UploadCategory,
} from "@/lib/records-upload-rules";
import {
  uploadDocument,
  type UploadSession,
} from "@/lib/records-upload-client";
import { useToast } from "@/providers/toast-provider";
import { SelectRow } from "@/components/masters/master-fields";
import DateField from "@/components/ui/date-field";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import TextField from "@/components/ui/text-field";
import Textarea from "@/components/ui/textarea";

type Options = {
  categories: { category: string; types: string[] }[];
  formats: string[];
  maxMb: number;
};
type Errors = Partial<
  Record<"category" | "type" | "file" | "name" | "note" | "date", string>
>;
const CATEGORY_LABEL = {
  Prescriptions: "ADMIN_RECORDS_CATEGORY_PRESCRIPTION_OPTION",
  Reports: "ADMIN_RECORDS_CATEGORY_REPORT_OPTION",
  Bills: "ADMIN_RECORDS_CATEGORY_BILL_OPTION",
} as const;
const extensionOf = (name: string) =>
  name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
const fieldsOf = (failure: unknown) =>
  (failure as { details?: { fields?: string[] } }).details?.fields ?? [];

/**
 * Upload a document for a patient (ADM-114, ADM-115): the clinic adds a Prescription or a
 * Report. The formats, the size limit and the active types come from the ERP when the dialog
 * opens. The file goes straight to storage with the ERP's signed link, which only lives in
 * memory; the success message waits for `files.complete`.
 */
export default function UploadDialog({
  onClose,
  onDone,
  patientId,
}: {
  patientId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [options, setOptions] = useState<Options | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [category, setCategory] = useState("");
  const [docType, setDocType] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(localToday());
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(0);
  const session = useRef<UploadSession | null>(null);
  const abort = useRef<AbortController | null>(null);
  const inFlight = useRef(false);
  const today = localToday();

  useEffect(() => {
    let live = true;
    const go = setTimeout(async () => {
      try {
        const { data } = await apiRequest<Options>(
          "/api/records/upload-options",
        );
        if (live) setOptions(data);
      } catch (error) {
        if (live) setOptionsError(t(errorToLabelKey(error)));
      }
    }, 0);
    return () => {
      live = false;
      clearTimeout(go);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const types =
    options?.categories.find((c) => c.category === category)?.types ?? [];
  const formatsText = (options?.formats ?? [])
    .map((f) => f.toUpperCase())
    .join(", ");

  const check = (): Errors => {
    const found: Errors = {};
    if (!category) found.category = t("ADMIN_RECORDS_UPLOAD_CATEGORY_ERROR");
    if (!docType) found.type = t("ADMIN_RECORDS_UPLOAD_TYPE_ERROR");
    if (!file) found.file = t("ADMIN_RECORDS_UPLOAD_FILE_ERROR");
    else if (options) {
      const ext = extensionOf(file.name);
      const allowed =
        options.formats.includes(ext) ||
        (ext === "jpeg" && options.formats.includes("jpg"));
      if (!allowed)
        found.file = t("ADMIN_RECORDS_UPLOAD_FORMAT_ERROR", {
          formats: formatsText,
        });
      else if (file.size > options.maxMb * 1024 * 1024)
        found.file = t("ADMIN_RECORDS_UPLOAD_TOO_LARGE_ERROR", {
          max: options.maxMb,
        });
      else if (file.size < 1)
        found.file = t("ADMIN_RECORDS_UPLOAD_EMPTY_ERROR");
    }
    const clean = name.replace(/\s+/g, " ").trim();
    if (!clean) found.name = t("ADMIN_RECORDS_UPLOAD_NAME_ERROR");
    else if (clean.length > NAME_MAX)
      found.name = t("ADMIN_RECORDS_UPLOAD_NAME_MAX_ERROR");
    if (note.trim().length > NOTE_MAX)
      found.note = t("ADMIN_RECORDS_UPLOAD_NOTE_MAX_ERROR");
    if (date && date > today)
      found.date = t("ADMIN_RECORDS_UPLOAD_DATE_FUTURE_ERROR");
    return found;
  };

  const send = async () => {
    if (inFlight.current) return;
    const found = check();
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length) return;
    if (!file) return;
    inFlight.current = true;
    setBusy(true);
    setPercent(0);
    abort.current = new AbortController();
    try {
      const fileName = safeDisplayName(file.name).slice(-FILE_NAME_MAX);
      await uploadDocument(
        {
          patient: patientId,
          fileName,
          size: file.size,
          category: category as UploadCategory,
          docType,
          documentName: name.replace(/\s+/g, " ").trim(),
          note: note.trim() || null,
          documentDate: date || null,
        },
        file,
        session,
        setPercent,
        abort.current.signal,
      );
      toast({
        message: t("ADMIN_RECORDS_UPLOAD_ADDED_TOAST"),
        tone: "success",
      });
      onDone();
    } catch (error) {
      if (abort.current?.signal.aborted) {
        // Cancelled by the user: nothing is created and nothing is shown.
        session.current = null;
        return;
      }
      const fields = fieldsOf(error);
      if (fields.length) {
        // The ERP's own rules, shown on the field they name; start again from the first step.
        session.current = null;
        setErrors({
          ...(fields.includes("category")
            ? { category: t("ADMIN_RECORDS_UPLOAD_CATEGORY_ERROR") }
            : {}),
          ...(fields.includes("doc_type")
            ? { type: t("ADMIN_RECORDS_UPLOAD_TYPE_ERROR") }
            : {}),
          ...(fields.includes("document_name")
            ? { name: t("ADMIN_RECORDS_UPLOAD_NAME_MAX_ERROR") }
            : {}),
          ...(fields.includes("note")
            ? { note: t("ADMIN_RECORDS_UPLOAD_NOTE_MAX_ERROR") }
            : {}),
          ...(fields.includes("document_date")
            ? { date: t("ADMIN_RECORDS_UPLOAD_DATE_FUTURE_ERROR") }
            : {}),
          ...(fields.includes("file_name")
            ? {
                file: t("ADMIN_RECORDS_UPLOAD_FORMAT_ERROR", {
                  formats: formatsText,
                }),
              }
            : {}),
          ...(fields.includes("size")
            ? {
                file: t("ADMIN_RECORDS_UPLOAD_TOO_LARGE_ERROR", {
                  max: options?.maxMb ?? 0,
                }),
              }
            : {}),
        });
        return;
      }
      // A failed `complete` keeps the stored bytes and the ticket, so Upload repeats only that step.
      if (
        !(isAppError(error) && error.status === 503) &&
        !session.current?.sent
      )
        session.current = null;
      if (
        isAppError(error) &&
        !["server", "unknown", "validation", "network"].includes(error.kind)
      )
        setFailure(t(errorToLabelKey(error)));
      else setFailure(t("ADMIN_RECORDS_UPLOAD_FAILED_ERROR"));
      if (isAppError(error) && error.status !== 503 && error.status !== 0)
        session.current = null;
    } finally {
      inFlight.current = false;
      abort.current = null;
      setBusy(false);
    }
  };

  return (
    <Dialog
      footer={
        <>
          {busy ? (
            <LabelButton
              labelKey="ADMIN_RECORDS_UPLOAD_CANCEL_UPLOAD_BUTTON"
              onClick={() => abort.current?.abort()}
              type="button"
              variant="outline"
            />
          ) : (
            <LabelButton
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={onClose}
              type="button"
              variant="outline"
            />
          )}
          <LabelButton
            disabled={busy || !options}
            isLoading={busy}
            labelKey="ADMIN_RECORDS_UPLOAD_SUBMIT_BUTTON"
            onClick={() => void send()}
            type="button"
          />
        </>
      }
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      open
      title={t("ADMIN_RECORDS_UPLOAD_TITLE")}
    >
      {optionsError ? (
        <p className="text-sm text-destructive" role="alert">
          {optionsError}
        </p>
      ) : (
        <div className="grid gap-3">
          <SelectRow
            disabled={busy}
            error={errors.category}
            id="upload-category"
            labelKey="ADMIN_RECORDS_UPLOAD_CATEGORY_LABEL"
            onChange={(value) => {
              setCategory(value);
              // A new category clears the type, which only lists that category's types.
              setDocType("");
            }}
            options={UPLOAD_CATEGORY_OPTIONS.map((c) => ({
              value: c,
              text: t(CATEGORY_LABEL[c]),
            }))}
            required
            value={category}
          />
          <SelectRow
            disabled={busy || !category}
            error={errors.type}
            id="upload-type"
            labelKey="ADMIN_RECORDS_UPLOAD_TYPE_LABEL"
            onChange={(value) => {
              setDocType(value);
              // The name follows the type until the user types their own.
              if (!nameTouched) setName(value);
            }}
            options={types.map((x) => ({ value: x, text: x }))}
            required
            value={docType}
          />
          <div className="grid gap-1">
            <label className="text-sm font-medium" htmlFor="upload-file">
              {t("ADMIN_RECORDS_UPLOAD_FILE_LABEL")}
              <span aria-hidden="true"> *</span>
            </label>
            <input
              accept={(options?.formats ?? []).map((f) => `.${f}`).join(",")}
              aria-invalid={errors.file ? true : undefined}
              className="text-sm"
              disabled={busy}
              id="upload-file"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              type="file"
            />
            {options ? (
              <p className="text-xs text-muted-foreground">
                {t("ADMIN_RECORDS_UPLOAD_FILE_HELPER", {
                  formats: formatsText,
                  max: options.maxMb,
                })}
              </p>
            ) : null}
            {errors.file ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.file}
              </p>
            ) : null}
          </div>
          <TextField
            aria-required="true"
            disabled={busy}
            errorMessage={errors.name}
            labelKey="ADMIN_RECORDS_UPLOAD_NAME_LABEL"
            name="document-name"
            onChange={(e) => {
              setName(e.target.value);
              setNameTouched(true);
            }}
            placeholderKey="ADMIN_RECORDS_UPLOAD_NAME_PLACEHOLDER"
            required
            value={name}
          />
          <div className="grid gap-1">
            <label className="text-sm font-medium" htmlFor="upload-note">
              {t("ADMIN_RECORDS_UPLOAD_NOTE_LABEL")}
            </label>
            <Textarea
              aria-invalid={errors.note ? true : undefined}
              disabled={busy}
              id="upload-note"
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("ADMIN_RECORDS_UPLOAD_NOTE_PLACEHOLDER")}
              value={note}
            />
            {errors.note ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.note}
              </p>
            ) : null}
          </div>
          <DateField
            disabled={busy}
            errorMessage={errors.date}
            label={t("ADMIN_RECORDS_UPLOAD_DATE_LABEL")}
            max={today}
            onChange={setDate}
            value={date}
          />
          {busy ? (
            <div className="grid gap-1">
              <progress
                aria-label={t("ADMIN_RECORDS_UPLOAD_PROGRESS_ARIA")}
                className="w-full"
                max={100}
                value={percent}
              />
              <span className="text-xs text-muted-foreground">
                {t("ADMIN_RECORDS_UPLOAD_PROGRESS_LABEL", { percent })}
              </span>
            </div>
          ) : null}
          {failure ? (
            <p className="text-sm text-destructive" role="alert">
              {failure}
            </p>
          ) : null}
        </div>
      )}
    </Dialog>
  );
}

const UPLOAD_CATEGORY_OPTIONS: UploadCategory[] = [
  "Prescriptions",
  "Reports",
  "Bills",
];
