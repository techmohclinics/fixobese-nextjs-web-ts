"use client";

import { useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { recordDate } from "@/lib/records";
import {
  RecordOpenError,
  openRecord,
  saveBlob,
  type OpenedRecord,
} from "@/lib/records-client";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

type State =
  | { status: "loading" }
  | { status: "ready"; opened: OpenedRecord; url: string }
  | { status: "gone" | "failed" };

/**
 * Document viewer (ADM-113): header, the preview (PDF in the browser's own viewer, images
 * with zoom), the patient's note, Download and Close. Opening marks a patient's upload as
 * seen on the ERP, so `onOpened` lets the list refresh. The signed link stays on the server.
 */
export default function RecordViewer({
  documentId,
  onClose,
  onOpened,
}: {
  documentId: string;
  onClose: () => void;
  onOpened: () => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [state, setState] = useState<State>({ status: "loading" });
  const [zoom, setZoom] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    let live = true;
    let objectUrl: string | null = null;
    const go = setTimeout(() => {
      setState({ status: "loading" });
      openRecord(documentId, "view")
        .then((opened) => {
          if (!live) return;
          objectUrl = URL.createObjectURL(opened.blob);
          setState({ status: "ready", opened, url: objectUrl });
          onOpened();
        })
        .catch((failure) => {
          if (live)
            setState({
              status:
                failure instanceof RecordOpenError ? failure.kind : "failed",
            });
        });
    }, 0);
    return () => {
      live = false;
      clearTimeout(go);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // onOpened only refreshes the list; it must not reopen the document.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId, attempt]);

  const download = async () => {
    setSaving(true);
    setSaveFailed(false);
    try {
      const file = await openRecord(documentId, "download");
      saveBlob(file.blob, file.fileName);
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const record = state.status === "ready" ? state.opened.record : null;
  const previewUrl = state.status === "ready" ? state.url : "";
  const isImage = record?.format === "Image";
  return (
    <Dialog
      className="w-[min(100%,56rem)]"
      footer={
        <>
          <LabelButton
            disabled={state.status !== "ready"}
            isLoading={saving}
            labelKey="ADMIN_RECORDS_DOWNLOAD_BUTTON"
            onClick={() => void download()}
            type="button"
          />
          <LabelButton
            labelKey="ADMIN_RECORDS_CLOSE_BUTTON"
            onClick={onClose}
            type="button"
            variant="outline"
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      open
      title={record?.name ?? t("ADMIN_RECORDS_VIEW_BUTTON")}
    >
      {state.status === "loading" ? (
        <div aria-busy="true" className="min-h-40" role="status" />
      ) : state.status === "gone" ? (
        <p className="py-6 text-center text-destructive" role="alert">
          {t("ADMIN_RECORDS_UNAVAILABLE_ERROR")}
        </p>
      ) : state.status === "failed" ? (
        <div className="grid justify-items-center gap-3 py-6" role="alert">
          <p className="text-destructive">{t("ADMIN_RECORDS_OPEN_ERROR")}</p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => setAttempt((n) => n + 1)}
            type="button"
            variant="outline"
          />
        </div>
      ) : record ? (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            {t("ADMIN_RECORDS_HEADER_META_LABEL", {
              category: record.category,
              uploader:
                record.source === "app"
                  ? t("ADMIN_RECORDS_SOURCE_PATIENT_LABEL")
                  : record.source === "system"
                    ? t("ADMIN_RECORDS_SOURCE_SYSTEM_LABEL")
                    : record.uploadedBy,
              date: recordDate(record.uploadedAt),
            })}
          </p>
          {isImage ? (
            <div className="grid gap-2">
              <div className="flex gap-2">
                <LabelButton
                  aria-label={t("ADMIN_RECORDS_ZOOM_OUT_ARIA")}
                  disabled={zoom <= 1}
                  labelKey="ADMIN_RECORDS_ZOOM_OUT_BUTTON"
                  onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
                  type="button"
                  variant="outline"
                />
                <LabelButton
                  aria-label={t("ADMIN_RECORDS_ZOOM_IN_ARIA")}
                  disabled={zoom >= 3}
                  labelKey="ADMIN_RECORDS_ZOOM_IN_BUTTON"
                  onClick={() => setZoom((z) => Math.min(3, z + 0.5))}
                  type="button"
                  variant="outline"
                />
              </div>
              <div className="max-h-[60vh] overflow-auto rounded-lg border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt={record.name}
                  src={previewUrl}
                  style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
                />
              </div>
            </div>
          ) : (
            <iframe
              className="h-[60vh] w-full rounded-lg border"
              src={previewUrl}
              title={record.name}
            />
          )}
          {record.note ? (
            <section className="grid gap-1">
              <h3 className="text-sm font-medium">
                {t("ADMIN_RECORDS_PATIENT_NOTE_LABEL")}
              </h3>
              <p className="text-sm whitespace-pre-line">{record.note}</p>
            </section>
          ) : null}
          {saveFailed ? (
            <p className="text-sm text-destructive" role="alert">
              {t("ADMIN_RECORDS_OPEN_ERROR")}
            </p>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
