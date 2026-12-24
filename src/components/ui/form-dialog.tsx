"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { useConfirm } from "@/providers/confirm-provider";
import { errorToLabelKey, isAppError } from "@/lib/errors/app-error";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import Dialog from "@/components/ui/dialog";
import InlineFeedback from "@/components/ui/inline-feedback";
import LabelButton from "@/components/ui/label-button";

export type FieldErrors = Record<string, string>;

type FormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titleKey: PlainUiLabelKey;
  /** `edit` shows Delete (left); `add` does not. */
  mode: "add" | "edit";
  /** Fields. Pass `errors[name]` to each field's `errorMessage`; mark mandatory ones `required`. */
  children: (state: { errors: FieldErrors; busy: boolean }) => ReactNode;
  /** Client validation; return field errors to keep the dialog open without sending a request. */
  validate?: () => FieldErrors | null;
  /** Send the save. Throw an `AppError` to show server `fieldErrors` or a mapped message. */
  onSave: () => Promise<void>;
  /** Send the delete (edit mode). Confirmed first via the confirmation dialog. */
  onDelete?: () => Promise<void>;
  /** True when the fields differ from what the dialog opened with: closing then asks to discard (opt-in). */
  dirty?: boolean;
  /** The text of the discard question (with `dirty`). */
  discardMessageKey?: PlainUiLabelKey;
  /** Replaces the generic delete confirmation text (opt-in). */
  deleteMessageKey?: PlainUiLabelKey;
  /** Called after a successful save or delete, after the dialog closes. */
  onDone?: () => void;
};

/**
 * Add/edit dialog (FND-013): title, close icon, Delete (left, edit only), Cancel
 * and Save (right), inline validation, server `fieldErrors`, confirm-before-delete,
 * busy state with a double-submit guard. The dialog stays open on any failure.
 */
export default function FormDialog({
  children,
  deleteMessageKey,
  dirty = false,
  discardMessageKey = "DIET_TEMPLATE_DISCARD_BODY",
  mode,
  onDelete,
  onDone,
  onOpenChange,
  onSave,
  open,
  titleKey,
  validate,
}: FormDialogProps) {
  const { getUiLabel } = useUiLabels();
  const confirm = useConfirm();
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const inFlight = useRef(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Object.keys(errors).length) focusFirstInvalid(formRef.current);
  }, [errors]);

  function close() {
    setErrors({});
    setFormError(null);
    onOpenChange(false);
  }

  /** Cancel, the close icon and Esc: with unsaved edits, ask before throwing them away. */
  async function requestClose() {
    if (busy) return;
    if (dirty) {
      const answer = await confirm({
        confirmKey: "DIET_MACRO_DISCARD_CONFIRM",
        destructive: true,
        messageKey: discardMessageKey,
        titleKey: "DIET_MACRO_DISCARD_TITLE",
      });
      if (answer !== "confirmed") return;
    }
    close();
  }

  function fail(error: unknown) {
    if (isAppError(error) && error.fieldErrors) {
      const mapped: FieldErrors = {};
      for (const [name, messages] of Object.entries(error.fieldErrors)) {
        if (messages[0]) mapped[name] = messages[0];
      }
      if (Object.keys(mapped).length) {
        setErrors(mapped);
        setFormError(null);
        return;
      }
    }
    setErrors({});
    setFormError(getUiLabel(errorToLabelKey(error)));
  }

  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setFormError(null);
    try {
      await action();
      close();
      onDone?.();
    } catch (error) {
      fail(error);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate?.();
    if (found && Object.keys(found).length) {
      setErrors(found);
      setFormError(null);
      return;
    }
    setErrors({});
    void run(onSave);
  }

  async function handleDelete() {
    if (!onDelete) return;
    const answer = await confirm({
      confirmKey: "COMMON_BUTTON_DELETE",
      destructive: true,
      messageKey: deleteMessageKey ?? "COMMON_DELETE_CONFIRM_BODY",
      titleKey: "COMMON_DELETE_CONFIRM_TITLE",
    });
    if (answer === "confirmed") await run(onDelete);
  }

  return (
    <Dialog
      footer={
        <>
          {mode === "edit" && onDelete ? (
            <LabelButton
              className="mr-auto"
              disabled={busy}
              labelKey="COMMON_BUTTON_DELETE"
              onClick={() => void handleDelete()}
              variant="destructive"
            />
          ) : null}
          <LabelButton
            disabled={busy}
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={() => void requestClose()}
            variant="outline"
          />
          <LabelButton
            form={formId}
            isLoading={busy}
            labelKey="COMMON_BUTTON_SAVE"
            type="submit"
          />
        </>
      }
      onOpenChange={(next) => (next ? onOpenChange(true) : void requestClose())}
      open={open}
      title={getUiLabel(titleKey)}
    >
      <form
        className="grid gap-4"
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        ref={formRef}
      >
        {formError ? (
          <InlineFeedback tone="error">{formError}</InlineFeedback>
        ) : null}
        {children({ busy, errors })}
        <p className="text-xs text-muted-foreground">
          {getUiLabel("COMMON_DIALOG_REQUIRED_NOTE")}
        </p>
      </form>
    </Dialog>
  );
}
