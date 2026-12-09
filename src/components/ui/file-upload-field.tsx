"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { errorToLabelKey, isAppError } from "@/lib/errors/app-error";
import {
  MAX_UPLOAD_MB,
  validateUpload,
  type UploadRejection,
} from "@/lib/file-validation";
import FileUpload from "@/components/ui/file-upload";
import LabelButton from "@/components/ui/label-button";

export type UploadContext = {
  signal: AbortSignal;
  onProgress: (percent: number) => void;
};

type FileUploadFieldProps<R> = {
  label: ReactNode;
  /** Does the transfer (for example `uploadWithProgress`). Must honour `signal`. */
  upload: (file: File, context: UploadContext) => Promise<R>;
  /** The only moment a form may take the attachment reference. */
  onUploaded: (result: R, file: File) => void;
  /** The attachment was removed or replaced; drop the reference. */
  onCleared?: () => void;
  /** True while a transfer runs or has failed; use it to block form submit. */
  onBusyChange?: (busy: boolean) => void;
  /** External error, for example from the server on submit. */
  error?: string;
  accept?: string;
};

type State =
  | { status: "idle" }
  | { status: "uploading"; file: File; percent: number }
  | { status: "done"; file: File }
  | { status: "failed"; file: File; interrupted: boolean; message: string };

const REJECTION_KEY = {
  single: "COMMON_UPLOAD_SINGLE_ERROR",
  size: "COMMON_UPLOAD_SIZE_ERROR",
  type: "COMMON_UPLOAD_TYPE_ERROR",
} as const satisfies Record<UploadRejection, string>;

/**
 * Single-file attachment field (FND-016): validates type, size, count and magic
 * bytes before any request; shows progress; an interrupted transfer becomes
 * "Upload interrupted" with Retry (restarts from zero) and Remove; removing or
 * cancelling aborts the request. No reference is reported until the upload ends.
 */
export default function FileUploadField<R>({
  accept = ".pdf,.jpg,.jpeg,.png",
  error,
  label,
  onBusyChange,
  onCleared,
  onUploaded,
  upload,
}: FileUploadFieldProps<R>) {
  const { getUiLabel } = useUiLabels();
  const [state, setState] = useState<State>({ status: "idle" });
  const [rejection, setRejection] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  const busy = state.status === "uploading" || state.status === "failed";
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  useEffect(() => () => controller.current?.abort(), []);

  async function start(file: File) {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ status: "uploading", file, percent: 0 });
    try {
      const result = await upload(file, {
        signal: current.signal,
        onProgress: (percent) => {
          if (!current.signal.aborted)
            setState({ status: "uploading", file, percent });
        },
      });
      if (current.signal.aborted) return;
      setState({ status: "done", file });
      onUploaded(result, file);
    } catch (failure) {
      if (current.signal.aborted) return;
      const interrupted =
        !isAppError(failure) ||
        failure.kind === "network" ||
        failure.kind === "timeout";
      setState({
        status: "failed",
        file,
        interrupted,
        message: interrupted
          ? getUiLabel("COMMON_UPLOAD_INTERRUPTED")
          : getUiLabel(errorToLabelKey(failure)),
      });
    }
  }

  async function handleSelect(files: File[]) {
    const check = await validateUpload(files);
    if (!check.ok) {
      const key = REJECTION_KEY[check.reason];
      setRejection(
        key === "COMMON_UPLOAD_SIZE_ERROR"
          ? getUiLabel(key, { maxSize: MAX_UPLOAD_MB })
          : getUiLabel(key),
      );
      return;
    }
    setRejection(null);
    if (state.status === "done") onCleared?.();
    await start(check.file);
  }

  function handleRemove() {
    controller.current?.abort();
    controller.current = null;
    if (state.status === "done") onCleared?.();
    setState({ status: "idle" });
    setRejection(null);
  }

  const file = state.status === "idle" ? null : state.file;
  const shownError =
    rejection ??
    (state.status === "failed" ? state.message : undefined) ??
    error;

  return (
    <FileUpload
      accept={accept}
      disabled={state.status === "uploading"}
      error={shownError}
      file={file ? { name: file.name, size: file.size } : null}
      label={label}
      onRemove={handleRemove}
      onSelect={(files) => void handleSelect(files)}
    >
      {state.status === "uploading" ? (
        <progress
          aria-label={getUiLabel("COMMON_UPLOAD_PROGRESS_ARIA", {
            fileName: state.file.name,
            percent: state.percent,
          })}
          className="h-2 w-full overflow-hidden rounded-full accent-primary"
          max={100}
          value={state.percent}
        />
      ) : null}
      {state.status === "failed" && state.interrupted ? (
        <LabelButton
          className="w-fit"
          labelKey="COMMON_UPLOAD_RETRY_BUTTON"
          onClick={() => void start(state.file)}
          variant="outline"
        />
      ) : null}
    </FileUpload>
  );
}
