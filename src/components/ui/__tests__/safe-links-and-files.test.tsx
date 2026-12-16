import { readFileSync } from "node:fs";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { axe } from "vitest-axe";
import { UI_LABEL } from "@/constants/uiLabels";
import { renderWithProviders } from "@/test/render";
import { server } from "@/test/msw/server";
import { AppError } from "@/lib/errors/app-error";
import { validateMeetingLink } from "@/lib/meeting-link";
import {
  MAX_UPLOAD_BYTES,
  isPrescriptionFileName,
  prescriptionFileName,
  validateUpload,
} from "@/lib/file-validation";
import MeetingLinkButton from "@/components/ui/meeting-link-button";
import PdfViewer from "@/components/ui/pdf-viewer";
import FileUploadField from "@/components/ui/file-upload-field";
import FileUpload from "@/components/ui/file-upload";

afterEach(cleanup);

const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34];
const makeFile = (
  name: string,
  bytes: number[],
  type = "",
  size = bytes.length,
) => {
  const data = new Uint8Array(Math.max(size, bytes.length));
  data.set(bytes);
  return new File([data], name, { type });
};

describe("TC-FND-016-01 valid links", () => {
  it("TC-FND-016-01 accepts Meet and Zoom (including subdomains)", () => {
    expect(validateMeetingLink("https://meet.google.com/abc-defg-hij").ok).toBe(
      true,
    );
    expect(validateMeetingLink("https://us02web.zoom.us/j/123456789").ok).toBe(
      true,
    );
    expect(validateMeetingLink("https://zoom.us/j/1").ok).toBe(true);
  });
});

describe("TC-FND-016-02 hostile links", () => {
  it("TC-FND-016-02 rejects every unsafe form with a reason", () => {
    const cases: [string, string][] = [
      ["http://meet.google.com/x", "protocol"],
      ["https://evil.example.com/meet.google.com", "host"],
      ["https://meet.google.com.evil.example/x", "host"],
      ["javascript:alert(1)", "protocol"],
      ["data:text/html,x", "protocol"],
      ["https://user:pass@zoom.us/j/1", "credentials"],
      ["", "empty"],
      [`https://zoom.us/j/${"1".repeat(2100)}`, "too_long"],
      ["https://zoom.us:8443/j/1", "host"],
      ["not a url", "invalid"],
    ];
    for (const [url, reason] of cases) {
      expect(validateMeetingLink(url), url.slice(0, 40)).toEqual({
        ok: false,
        reason,
      });
    }
  });

  it("TC-FND-016-02 honours a configured allow-list", () => {
    expect(
      validateMeetingLink("https://teams.example.org/x", ["teams.example.org"])
        .ok,
    ).toBe(true);
    expect(
      validateMeetingLink("https://meet.google.com/x", ["teams.example.org"])
        .ok,
    ).toBe(false);
  });
});

describe("TC-FND-016-03 opening a link", () => {
  it("TC-FND-016-03 opens valid links with noopener,noreferrer and rejects invalid ones with a message", async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const view = renderWithProviders(
      <MeetingLinkButton
        labelKey="COMMON_BUTTON_CONTINUE"
        url="https://meet.google.com/abc-defg-hij"
      />,
    );
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    expect(open).toHaveBeenCalledWith(
      "https://meet.google.com/abc-defg-hij",
      "_blank",
      "noopener,noreferrer",
    );
    view.unmount();
    open.mockClear();
    renderWithProviders(
      <MeetingLinkButton
        labelKey="COMMON_BUTTON_CONTINUE"
        url="https://evil.example/x"
      />,
    );
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This meeting link can't be opened.",
    );
    open.mockRestore();
  });
});

describe("TC-FND-016-04 PDF viewer", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "URL",
      Object.assign(URL, {
        createObjectURL: vi.fn(() => "blob:test"),
        revokeObjectURL: vi.fn(),
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("TC-FND-016-04 shows the PDF with Download named RX-2026-0042.pdf and Close restores focus", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(
        "http://localhost:3000/api/rx/42/pdf",
        () =>
          new HttpResponse(new Uint8Array(PDF), {
            headers: { "content-type": "application/pdf" },
          }),
      ),
    );
    const name = prescriptionFileName(2026, 42);
    expect(name).toBe("RX-2026-0042.pdf");
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>opener</button>
          <PdfViewer
            fileName={name}
            onOpenChange={setOpen}
            open={open}
            src="/api/rx/42/pdf"
          />
        </>
      );
    }
    renderWithProviders(<Harness />);
    await user.click(screen.getByText("opener"));
    const download = await screen.findByRole("link", { name: "Download" });
    expect(download).toHaveAttribute("download", "RX-2026-0042.pdf");
    expect(download).toHaveAttribute("href", "blob:test");
    expect(screen.getByTitle("PDF viewer: RX-2026-0042.pdf")).toHaveAttribute(
      "src",
      "blob:test",
    );
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("opener")).toHaveFocus();
  });

  it("TC-FND-016-05 shows the load error with Try again, disables Download and renders no frame", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get("http://localhost:3000/api/rx/42/pdf", () => {
        calls += 1;
        return calls === 1
          ? new HttpResponse(null, { status: 503 })
          : new HttpResponse("not a pdf", { status: 200 });
      }),
    );
    renderWithProviders(
      <PdfViewer
        fileName="RX-2026-0042.pdf"
        onOpenChange={vi.fn()}
        open
        src="/api/rx/42/pdf"
      />,
    );
    expect(
      await screen.findByText("The PDF could not be loaded."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled();
    expect(document.querySelector("iframe")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(calls).toBe(2));
    expect(
      await screen.findByText("The PDF could not be loaded."),
    ).toBeInTheDocument();
  });

  it("TC-FND-016-04 disables Download when the file name is not RX-YYYY-NNNN.pdf", async () => {
    server.use(
      http.get(
        "http://localhost:3000/api/rx/1/pdf",
        () => new HttpResponse(new Uint8Array(PDF)),
      ),
    );
    renderWithProviders(
      <PdfViewer
        fileName="../evil.pdf"
        onOpenChange={vi.fn()}
        open
        src="/api/rx/1/pdf"
      />,
    );
    await screen.findByTitle(/PDF viewer/);
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled();
    expect(isPrescriptionFileName("RX-2026-0042.pdf")).toBe(true);
    expect(isPrescriptionFileName("RX-2026-42.pdf")).toBe(false);
  });
});

describe("TC-FND-016-07 upload validation", () => {
  it("TC-FND-016-07 accepts exactly 10 MiB and rejects the rest before any request", async () => {
    const limit = makeFile("ok.pdf", PDF, "application/pdf", MAX_UPLOAD_BYTES);
    expect(limit.size).toBe(10_485_760);
    expect((await validateUpload([limit])).ok).toBe(true);
    const over = makeFile(
      "big.pdf",
      PDF,
      "application/pdf",
      MAX_UPLOAD_BYTES + 1,
    );
    expect(await validateUpload([over])).toEqual({ ok: false, reason: "size" });
    expect(await validateUpload([makeFile("a.exe", [0x4d, 0x5a])])).toEqual({
      ok: false,
      reason: "type",
    });
    expect(await validateUpload([makeFile("fake.pdf", [0x68, 0x69])])).toEqual({
      ok: false,
      reason: "type",
    });
    expect(await validateUpload([makeFile("x.pdf.exe", PDF)])).toEqual({
      ok: false,
      reason: "type",
    });
    expect(
      await validateUpload([makeFile("a.pdf", PDF), makeFile("b.pdf", PDF)]),
    ).toEqual({ ok: false, reason: "single" });
    expect(await validateUpload([])).toEqual({ ok: false, reason: "single" });
    expect(
      (
        await validateUpload([
          makeFile("p.png", [0x89, 0x50, 0x4e, 0x47, 0x0d]),
        ])
      ).ok,
    ).toBe(true);
    expect(
      (
        await validateUpload([
          makeFile("p.JPG", [0xff, 0xd8, 0xff, 0xe0], "image/jpeg"),
        ])
      ).ok,
    ).toBe(true);
    expect(
      await validateUpload([
        makeFile("p.png", [0x89, 0x50, 0x4e, 0x47], "application/pdf"),
      ]),
    ).toEqual({ ok: false, reason: "type" });
  });

  it("TC-FND-016-07 shows the matching message in the field and never calls upload", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const upload = vi.fn();
    const view = renderWithProviders(
      <FileUploadField
        label="Attachment"
        onUploaded={vi.fn()}
        upload={upload}
      />,
    );
    const input = view.container.querySelector(
      "input[type=file]",
    ) as HTMLInputElement;
    await user.upload(input, makeFile("a.exe", [0x4d, 0x5a]));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only PDF, JPG or PNG files are allowed.",
    );
    await user.upload(
      input,
      makeFile("big.pdf", PDF, "application/pdf", MAX_UPLOAD_BYTES + 1),
    );
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "File must be 10 MB or smaller.",
      ),
    );
    expect(upload).not.toHaveBeenCalled();
  });
});

describe("TC-FND-016-08 interrupted upload", () => {
  it("TC-FND-016-08 fails at 40%, reports no reference, offers Retry and Remove, and a retry restarts", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const onUploaded = vi.fn();
    const onBusyChange = vi.fn();
    let attempts = 0;
    const upload = vi.fn(
      async (_file: File, context: { onProgress: (p: number) => void }) => {
        attempts += 1;
        context.onProgress(40);
        if (attempts === 1) throw new AppError({ kind: "network" });
        return "ref-1";
      },
    );
    const view = renderWithProviders(
      <FileUploadField
        label="Attachment"
        onBusyChange={onBusyChange}
        onUploaded={onUploaded}
        upload={upload}
      />,
    );
    const input = view.container.querySelector(
      "input[type=file]",
    ) as HTMLInputElement;
    await user.upload(input, makeFile("rx.pdf", PDF, "application/pdf"));
    expect(await screen.findByText("Upload interrupted.")).toBeInTheDocument();
    expect(onUploaded).not.toHaveBeenCalled();
    expect(onBusyChange).toHaveBeenLastCalledWith(true);
    expect(
      screen.getByRole("button", { name: "Remove file" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry upload" }));
    await waitFor(() =>
      expect(onUploaded).toHaveBeenCalledWith("ref-1", expect.any(File)),
    );
    expect(upload).toHaveBeenCalledTimes(2);
    expect(onBusyChange).toHaveBeenLastCalledWith(false);
  });
});

describe("TC-FND-016-09 cancel", () => {
  it("TC-FND-016-09 Remove aborts the in-flight request and empties the field", async () => {
    const user = userEvent.setup({ applyAccept: false });
    let signal: AbortSignal | undefined;
    const upload = vi.fn((_file: File, context: { signal: AbortSignal }) => {
      signal = context.signal;
      return new Promise<string>(() => undefined);
    });
    const onUploaded = vi.fn();
    const view = renderWithProviders(
      <FileUploadField
        label="Attachment"
        onUploaded={onUploaded}
        upload={upload}
      />,
    );
    const input = view.container.querySelector(
      "input[type=file]",
    ) as HTMLInputElement;
    await user.upload(input, makeFile("rx.pdf", PDF, "application/pdf"));
    expect(
      await screen.findByRole("progressbar", { name: "Uploading rx.pdf, 0%" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove file" }));
    expect(signal?.aborted).toBe(true);
    expect(
      screen.getByRole("button", { name: "Choose file" }),
    ).toBeInTheDocument();
    expect(onUploaded).not.toHaveBeenCalled();
  });
});

describe("TC-FND-016-10 accessibility", () => {
  it("TC-FND-016-10 announces the file name, size and error and has no axe violations", async () => {
    const view = renderWithProviders(
      <FileUpload
        error="Bad file"
        file={{ name: "rx.pdf", size: 2048 }}
        label="Attachment"
        onRemove={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText("rx.pdf")).toBeInTheDocument();
    expect(screen.getByText("(2.0 KB)")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Bad file");
    const results = await axe(view.container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("TC-FND-016-11 file names are text", () => {
  it("TC-FND-016-11 renders a hostile name escaped with no injected element", () => {
    const name = "<img src=x onerror=alert(1)>.pdf";
    const view = renderWithProviders(
      <FileUpload
        file={{ name, size: 10 }}
        label="Attachment"
        onRemove={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    expect(view.container.querySelector("img")).toBeNull();
    expect(screen.getByText(name)).toBeInTheDocument();
  });
});

describe("TC-FND-016-LBL labels", () => {
  it("TC-FND-016-LBL has every key in the catalogue and the JSON", () => {
    const json = JSON.parse(readFileSync("public/ui-labels-en.json", "utf8"));
    for (const key of [
      "COMMON_MEETING_LINK_INVALID",
      "COMMON_MEETING_OPENS_ARIA",
      "COMMON_PDF_DOWNLOAD_BUTTON",
      "COMMON_PDF_VIEWER_ARIA",
      "COMMON_PDF_LOAD_ERROR",
      "COMMON_UPLOAD_TYPE_ERROR",
      "COMMON_UPLOAD_SIZE_ERROR",
      "COMMON_UPLOAD_SINGLE_ERROR",
      "COMMON_UPLOAD_INTERRUPTED",
      "COMMON_UPLOAD_RETRY_BUTTON",
      "COMMON_UPLOAD_PROGRESS_ARIA",
    ]) {
      expect(UI_LABEL).toHaveProperty(key);
      expect(json).toHaveProperty(key);
    }
  });
});

describe("TC-FND-016-08 transfer helper", () => {
  class FakeXhr {
    static last: FakeXhr;
    upload: {
      onprogress?: (e: {
        lengthComputable: boolean;
        loaded: number;
        total: number;
      }) => void;
    } = {};
    status = 0;
    response: unknown = null;
    responseType = "";
    timeout = 0;
    onload?: () => void;
    onerror?: () => void;
    ontimeout?: () => void;
    onabort?: () => void;
    constructor() {
      FakeXhr.last = this;
    }
    open() {}
    send() {}
    abort() {
      this.onabort?.();
    }
  }

  it("TC-FND-016-08 reports progress, maps a network drop to kind network and abort to AbortError", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    const { uploadWithProgress } = await import("@/lib/api/upload");
    const file = makeFile("rx.pdf", PDF);
    const progress = vi.fn();
    const ok = uploadWithProgress("/api/files", file, { onProgress: progress });
    FakeXhr.last.upload.onprogress?.({
      lengthComputable: true,
      loaded: 40,
      total: 100,
    });
    FakeXhr.last.status = 200;
    FakeXhr.last.response = { name: "f1" };
    FakeXhr.last.onload?.();
    await expect(ok).resolves.toEqual({ name: "f1" });
    expect(progress).toHaveBeenCalledWith(40);

    const dropped = uploadWithProgress("/api/files", file);
    FakeXhr.last.onerror?.();
    await expect(dropped).rejects.toMatchObject({ kind: "network" });

    const controller = new AbortController();
    const cancelled = uploadWithProgress("/api/files", file, {
      signal: controller.signal,
    });
    controller.abort();
    await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
    vi.unstubAllGlobals();
  });
});
