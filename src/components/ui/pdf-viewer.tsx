"use client";

import { useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { isPrescriptionFileName } from "@/lib/file-validation";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import { Loader2 } from "lucide-react";

type PdfViewerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Same-origin proxy URL that streams the PDF after the server's scope check. Never an ERPNext URL. */
  src: string;
  /** Must match `RX-YYYY-NNNN.pdf`; anything else disables Download. */
  fileName: string;
  /** Shown above the document, e.g. "Rohan Desai · 22 Dec 2026" (FRD 6.6: file name, patient and date). */
  details?: string;
};

type Loaded =
  | { key: string; status: "ready"; url: string }
  | { key: string; status: "error" }
  | { key: string; status: "unavailable" };

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d];

/**
 * Dialog viewer for a generated PDF (FND-016 AC-3/AC-4): fetches the bytes from
 * the same-origin proxy, checks they really are a PDF, shows them in a frame
 * with Download and Close; on failure shows an error with Try again and no frame.
 */
export default function PdfViewer({
  details,
  fileName,
  onOpenChange,
  open,
  src,
}: PdfViewerProps) {
  const { getUiLabel } = useUiLabels();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${src}#${attempt}`;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    fetch(src, { credentials: "same-origin", signal: controller.signal })
      .then(async (response) => {
        if (response.status === 404 || response.status === 403)
          throw new Error("unavailable");
        if (!response.ok) throw new Error("status");
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (!PDF_MAGIC.every((byte, index) => bytes[index] === byte))
          throw new Error("corrupt");
        objectUrl = URL.createObjectURL(
          new Blob([bytes], { type: "application/pdf" }),
        );
        setLoaded({ key, status: "ready", url: objectUrl });
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted)
          setLoaded({
            key,
            status: failure.message === "unavailable" ? "unavailable" : "error",
          });
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setLoaded(null);
    };
  }, [open, src, key]);

  const current = loaded?.key === key ? loaded : null;
  const canDownload =
    current?.status === "ready" && isPrescriptionFileName(fileName);

  return (
    <Dialog
      className="w-[min(100%,56rem)]"
      footer={
        <>
          {canDownload && current?.status === "ready" ? (
            <a
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
              download={fileName}
              href={current.url}
            >
              {getUiLabel("COMMON_PDF_DOWNLOAD_BUTTON")}
            </a>
          ) : (
            <Button disabled>{getUiLabel("COMMON_PDF_DOWNLOAD_BUTTON")}</Button>
          )}
          <LabelButton
            labelKey="COMMON_BUTTON_CLOSE"
            onClick={() => onOpenChange(false)}
            variant="outline"
          />
        </>
      }
      onOpenChange={onOpenChange}
      open={open}
      title={getUiLabel("COMMON_PDF_VIEWER_ARIA", { fileName })}
    >
      {details ? (
        <p className="mb-2 text-sm text-muted-foreground">{details}</p>
      ) : null}
      {current === null ? (
        <div className="flex h-40 items-center justify-center" role="status">
          <Loader2
            aria-hidden="true"
            className="size-6 animate-spin motion-reduce:animate-none"
          />
          <span className="sr-only">{getUiLabel("COMMON_LOADING_ARIA")}</span>
        </div>
      ) : current.status === "unavailable" ? (
        <p className="py-8 text-center text-sm text-destructive" role="alert">
          {getUiLabel("ADMIN_RX_PDF_UNAVAILABLE_ERROR")}
        </p>
      ) : current.status === "error" ? (
        <div
          className="grid justify-items-center gap-3 py-8 text-center"
          role="alert"
        >
          <p className="text-sm text-destructive">
            {getUiLabel("COMMON_PDF_LOAD_ERROR")}
          </p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => setAttempt((value) => value + 1)}
            variant="outline"
          />
        </div>
      ) : (
        <iframe
          className="h-[70vh] w-full rounded-md border"
          src={current.url}
          title={getUiLabel("COMMON_PDF_VIEWER_ARIA", { fileName })}
        />
      )}
    </Dialog>
  );
}
