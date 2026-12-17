"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey, isAppError } from "@/lib/errors/app-error";
import { RECORD_CATEGORIES, type RecordDoc } from "@/lib/records";
import {
  REASON_TEXT_MAX,
  REMOVE_REASONS,
  RENAME_MAX,
  type RemoveReason,
} from "@/lib/records-manage-rules";
import type { LabelTranslator, PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import Badge from "@/components/ui/badge";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Radio from "@/components/ui/radio";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";

export type RecordAction = "rename" | "move" | "delete" | "remove";

/** Which actions a row offers: rename for all, move for all, delete for clinic documents, remove for patient uploads. */
export const actionsFor = (row: RecordDoc): RecordAction[] => [
  "rename",
  "move",
  ...(row.source === "clinic" ? (["delete"] as const) : []),
  ...(row.source === "app" ? (["remove"] as const) : []),
];

const ACTION_LABEL: Record<RecordAction, PlainUiLabelKey> = {
  rename: "ADMIN_RECORDS_RENAME_ACTION",
  move: "ADMIN_RECORDS_MOVE_ACTION",
  delete: "ADMIN_RECORDS_DELETE_ACTION",
  remove: "ADMIN_RECORDS_REMOVE_ACTION",
};

/** The "more" menu of a row (ADM-116 to ADM-119): only the actions this row allows. */
export function RecordRowMenu({
  onChoose,
  row,
}: {
  row: RecordDoc;
  onChoose: (action: RecordAction) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <span className="relative" ref={root}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("ADMIN_RECORDS_MENU_ARIA", { name: row.name })}
        className="min-h-9 rounded-md border px-3 text-sm hover:bg-muted"
        onClick={() => setOpen(!open)}
        type="button"
      >
        {t("ADMIN_RECORDS_MENU_BUTTON")}
      </button>
      {open ? (
        <ul
          className="absolute right-0 z-20 mt-1 grid min-w-56 rounded-md border bg-card p-1 shadow-md"
          role="menu"
        >
          {actionsFor(row).map((a) => (
            <li key={a} role="none">
              <button
                className="w-full rounded px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => {
                  setOpen(false);
                  onChoose(a);
                }}
                role="menuitem"
                type="button"
              >
                {t(ACTION_LABEL[a])}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </span>
  );
}

/** Shared frame: a dialog that closes only after the ERP confirmed; failures stay inside it. */
export function ActionDialog({
  busy,
  children,
  confirmKey,
  confirmDisabled,
  error,
  onClose,
  onConfirm,
  title,
}: {
  title: string;
  busy: boolean;
  error: string | null;
  confirmKey: PlainUiLabelKey;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      footer={
        <>
          <LabelButton
            disabled={busy}
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            type="button"
            variant="outline"
          />
          <LabelButton
            disabled={confirmDisabled}
            isLoading={busy}
            labelKey={confirmKey}
            onClick={onConfirm}
            type="button"
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open
      title={title}
    >
      <div className="grid gap-3">
        {children}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

type Props = {
  row: RecordDoc;
  onClose: () => void;
  /** After the ERP confirmed: the list reloads. */
  onDone: () => void;
};

/** Refusals (forbidden, not found, conflict, rate limit) read as such; anything else gets the action's own sentence. */
export const failText = (
  t: LabelTranslator,
  failure: unknown,
  fallback: PlainUiLabelKey,
) =>
  isAppError(failure) &&
  !["server", "unknown", "validation"].includes(failure.kind)
    ? t(errorToLabelKey(failure))
    : t(fallback);

const idOf = (row: RecordDoc) => encodeURIComponent(row.id);
const fieldsOf = (failure: unknown) =>
  (failure as { details?: { fields?: string[] } }).details?.fields ?? [];

export function RenameDialog({ onClose, onDone, row }: Props) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [name, setName] = useState(row.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const clean = name.replace(/\s+/g, " ").trim();
  const problem =
    clean === ""
      ? t("ADMIN_RECORDS_RENAME_REQUIRED_ERROR")
      : clean.length > RENAME_MAX
        ? t("ADMIN_RECORDS_RENAME_MAX_ERROR")
        : null;
  const save = async () => {
    if (busy) return;
    setTried(true);
    if (problem) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/records/${idOf(row)}/rename`, {
        method: "POST",
        body: { name: clean },
      });
      toast({ message: t("ADMIN_RECORDS_RENAME_DONE_TOAST"), tone: "success" });
      onDone();
    } catch (failure) {
      setError(
        fieldsOf(failure).includes("name")
          ? t("ADMIN_RECORDS_RENAME_MAX_ERROR")
          : failText(t, failure, "ADMIN_RECORDS_RENAME_ERROR"),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionDialog
      busy={busy}
      confirmKey="ADMIN_RECORDS_RENAME_SAVE_BUTTON"
      error={error}
      onClose={onClose}
      onConfirm={() => void save()}
      title={t("ADMIN_RECORDS_RENAME_TITLE")}
    >
      <label className="grid gap-1">
        <span className="font-medium">
          {t("ADMIN_RECORDS_RENAME_NAME_LABEL")}
        </span>
        <Input
          aria-invalid={tried && problem ? true : undefined}
          autoFocus
          disabled={busy}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("ADMIN_RECORDS_RENAME_NAME_LABEL")}
          value={name}
        />
      </label>
      {tried && problem ? (
        <p className="text-sm text-destructive" role="alert">
          {problem}
        </p>
      ) : null}
    </ActionDialog>
  );
}

export function MoveDialog({ onClose, onDone, row }: Props) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [types, setTypes] = useState<Record<string, string[]> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [target, setTarget] = useState("");
  const [type, setType] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    apiRequest<{ categories: { category: string; types: string[] }[] }>(
      "/api/records/upload-options",
    )
      .then(({ data }) => {
        if (!live) return;
        setTypes(
          Object.fromEntries(data.categories.map((c) => [c.category, c.types])),
        );
      })
      .catch(() => live && setLoadFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const choose = (category: string) => {
    setTarget(category);
    setType(types?.[category]?.[0] ?? "");
    setError(null);
  };
  const options = target ? (types?.[target] ?? []) : [];
  const save = async () => {
    if (busy || !target) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/records/${idOf(row)}/move`, {
        method: "POST",
        body: { category: target, documentType: type || null },
      });
      toast({ message: t("ADMIN_RECORDS_MOVE_DONE_TOAST"), tone: "success" });
      onDone();
    } catch (failure) {
      const fields = fieldsOf(failure);
      setError(
        fields.includes("document_type")
          ? t("ADMIN_RECORDS_MOVE_TYPE_ERROR")
          : failText(t, failure, "ADMIN_RECORDS_MOVE_ERROR"),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionDialog
      busy={busy}
      confirmDisabled={!target || (loadFailed && !types)}
      confirmKey="ADMIN_RECORDS_MOVE_BUTTON"
      error={error}
      onClose={onClose}
      onConfirm={() => void save()}
      title={t("ADMIN_RECORDS_MOVE_TITLE")}
    >
      <p className="text-sm text-muted-foreground">
        {t("ADMIN_RECORDS_MOVE_NOW_IN_LABEL", {
          name: row.name,
          category: row.category,
        })}
      </p>
      <fieldset className="grid gap-2 border-0 p-0">
        {RECORD_CATEGORIES.map((c) => (
          <div className="flex items-center gap-2" key={c}>
            <Radio
              checked={target === c}
              disabled={busy || c === row.category}
              label={c}
              name="move-category"
              onChange={() => choose(c)}
            />
            {c === row.category ? (
              <Badge variant="neutral">
                {t("ADMIN_RECORDS_MOVE_WHERE_NOW_BADGE")}
              </Badge>
            ) : null}
          </div>
        ))}
      </fieldset>
      {loadFailed ? (
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_RECORDS_MOVE_TYPES_ERROR")}
        </p>
      ) : null}
      {target && options.length ? (
        <label className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_RECORDS_MOVE_TYPE_LABEL")}
          </span>
          <Select
            disabled={busy}
            onChange={(e) => setType(e.target.value)}
            value={type}
          >
            {options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </label>
      ) : null}
    </ActionDialog>
  );
}

export function DeleteDialog({ onClose, onDone, row }: Props) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const key = useRef(crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/records/${idOf(row)}/delete`, {
        method: "POST",
        headers: { "Idempotency-Key": key.current },
        body: {},
      });
      toast({ message: t("ADMIN_RECORDS_DELETE_DONE_TOAST"), tone: "success" });
      onDone();
    } catch (failure) {
      setError(failText(t, failure, "ADMIN_RECORDS_DELETE_ERROR"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionDialog
      busy={busy}
      confirmKey="ADMIN_RECORDS_DELETE_ACTION"
      error={error}
      onClose={onClose}
      onConfirm={() => void confirm()}
      title={t("ADMIN_RECORDS_DELETE_TITLE")}
    >
      <p className="rounded-md border p-3 text-sm font-medium">{row.name}</p>
      <p className="text-sm">{t("ADMIN_RECORDS_DELETE_BODY")}</p>
    </ActionDialog>
  );
}

const REASON_LABEL: Record<RemoveReason, PlainUiLabelKey> = {
  Duplicate: "ADMIN_RECORDS_REMOVE_REASON_DUPLICATE",
  "Wrong patient": "ADMIN_RECORDS_REMOVE_REASON_WRONG_PATIENT",
  "Not readable": "ADMIN_RECORDS_REMOVE_REASON_NOT_READABLE",
  Other: "ADMIN_RECORDS_REMOVE_REASON_OTHER",
};

export function RemoveDialog({ onClose, onDone, row }: Props) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const key = useRef(crypto.randomUUID());
  const [reason, setReason] = useState<RemoveReason | "">("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const clean = text.replace(/\s+/g, " ").trim();
  const problem = !reason
    ? t("ADMIN_RECORDS_REMOVE_REASON_ERROR")
    : reason === "Other" && clean === ""
      ? t("ADMIN_RECORDS_REMOVE_OTHER_ERROR")
      : reason === "Other" && clean.length > REASON_TEXT_MAX
        ? t("ADMIN_RECORDS_REMOVE_OTHER_MAX_ERROR")
        : null;
  const confirm = async () => {
    if (busy) return;
    setTried(true);
    if (problem || !reason) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/records/${idOf(row)}/remove`, {
        method: "POST",
        headers: { "Idempotency-Key": key.current },
        body: { reason, reasonText: reason === "Other" ? clean : null },
      });
      toast({ message: t("ADMIN_RECORDS_REMOVE_DONE_TOAST"), tone: "success" });
      onDone();
    } catch (failure) {
      setError(failText(t, failure, "ADMIN_RECORDS_REMOVE_ERROR"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionDialog
      busy={busy}
      confirmKey="ADMIN_RECORDS_REMOVE_BUTTON"
      error={error}
      onClose={onClose}
      onConfirm={() => void confirm()}
      title={t("ADMIN_RECORDS_REMOVE_TITLE")}
    >
      <p className="rounded-md border p-3 text-sm font-medium">{row.name}</p>
      <fieldset className="grid gap-2 border-0 p-0">
        <legend className="font-medium">
          {t("ADMIN_RECORDS_REMOVE_REASON_LABEL")}
        </legend>
        {REMOVE_REASONS.map((r) => (
          <Radio
            checked={reason === r}
            disabled={busy}
            key={r}
            label={t(REASON_LABEL[r])}
            name="remove-reason"
            onChange={() => setReason(r)}
          />
        ))}
      </fieldset>
      {reason === "Other" ? (
        <Textarea
          aria-label={t("ADMIN_RECORDS_REMOVE_OTHER_PLACEHOLDER")}
          disabled={busy}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("ADMIN_RECORDS_REMOVE_OTHER_PLACEHOLDER")}
          value={text}
        />
      ) : null}
      {tried && problem ? (
        <p className="text-sm text-destructive" role="alert">
          {problem}
        </p>
      ) : null}
    </ActionDialog>
  );
}
