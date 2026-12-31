"use client";

import { useId, useRef, type ReactNode } from "react";
import { FileText, X } from "lucide-react";
import useUiLabels from "@/hooks/use-ui-label";
import LabelButton from "@/components/ui/label-button";
import { formatFileSize, safeDisplayName } from "@/lib/files";

export type SelectedFile = { name: string; size: number };

type FileUploadProps = {
  label: ReactNode;
  file: SelectedFile | null;
  /** Called with the chosen files; validation is the caller's job (see FileUploadField). */
  onSelect: (files: File[]) => void;
  onRemove: () => void;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  /** Error passed in by the caller; announced with `role="alert"`. */
  error?: string;
  /** Extra state under the file row, for example progress or retry. */
  children?: ReactNode;
};

/**
 * Presentational file picker (FND-004 AC-9): button activation by click or
 * keyboard, selected name and size, remove control, caller-supplied error.
 */
export default function FileUpload({
  accept,
  children,
  disabled,
  error,
  file,
  label,
  multiple,
  onRemove,
  onSelect,
}: FileUploadProps) {
  const { getUiLabel } = useUiLabels();
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium text-foreground" id={`${id}-label`}>
        {label}
      </span>
      <input
        accept={accept}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-labelledby={`${id}-label`}
        className="sr-only"
        disabled={disabled}
        multiple={multiple}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length) onSelect(files);
        }}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      {file ? (
        <div className="flex items-center gap-3 rounded-lg border bg-card p-3 text-sm">
          <FileText
            aria-hidden="true"
            className="size-4 text-muted-foreground"
          />
          <span className="min-w-0 flex-1 truncate">
            <span className="font-medium">{safeDisplayName(file.name)}</span>{" "}
            <span className="text-muted-foreground">
              ({formatFileSize(file.size)})
            </span>
          </span>
          <button
            aria-label={getUiLabel("COMMON_UPLOAD_REMOVE_ARIA")}
            className="inline-flex size-11 items-center justify-center rounded-md hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            onClick={onRemove}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : (
        <LabelButton
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-fit"
          disabled={disabled}
          labelKey="COMMON_UPLOAD_CHOOSE_BUTTON"
          onClick={() => inputRef.current?.click()}
          variant="outline"
        />
      )}
      {children}
      {error ? (
        <p className="text-sm text-destructive" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
