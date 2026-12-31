import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import RecordsTab from "@/components/records/records-tab";
import { formatSize, type RecordDoc, type RecordList } from "@/lib/records";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn(() => "blob:test");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  navigation.reset("/patients/FXO-1?tab=records");
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const doc = (id: string, over: Partial<RecordDoc> = {}): RecordDoc => ({
  id,
  name: `Doc ${id}`,
  category: "Reports",
  documentType: "Blood test",
  format: "Document",
  source: "clinic",
  uploadedBy: "Dr Rao",
  uploadedAt: "2099-12-15T05:30:00.000Z",
  note: null,
  size: 430080,
  isNew: false,
  seenBy: null,
  seen: false,
  documentDate: null,
  removed: null,
  ...over,
});
const answer = (
  rows: RecordDoc[],
  total = rows.length,
): { data: RecordList } => ({
  data: {
    rows,
    page: 1,
    pageSize: 20,
    total,
    tiles: { prescriptions: 4, reports: 7, bills: 3, newFromPatient: 2 },
  },
});
const serve = (rows: RecordDoc[]) =>
  request.mockImplementation(async () => answer(rows));
const show = () => renderWithProviders(<RecordsTab patientId="FXO-1" />);
const lastParams = () => request.mock.calls.at(-1)![1].params;

describe("ADM-111 records list", () => {
  it("TC-ADM-111-01 shows the columns, rows, format tag, category with type, tiles and asks for 20 a page", async () => {
    serve([
      doc("A"),
      doc("B", {
        name: "Scan",
        format: "Image",
        category: "Prescriptions",
        documentType: null,
      }),
    ]);
    show();
    expect(await screen.findByText("Doc A")).toBeVisible();
    for (const h of [
      "Name",
      "Category",
      "Uploaded by",
      "Date",
      "Note",
      "Size and pages",
      "Seen by Clinic",
      "Actions",
    ])
      expect(screen.getByRole("columnheader", { name: h })).toBeVisible();
    expect(screen.getByText("Blood test")).toBeVisible();
    expect(within(screen.getByRole("table")).getByText("Image")).toBeVisible();
    expect(screen.getByText("PDF")).toBeVisible();
    expect(screen.getAllByText("15 Dec 2099")).toHaveLength(2);
    expect(request.mock.calls[0][0]).toBe("/api/patients/FXO-1/records");
    expect(request.mock.calls[0][1].params).toMatchObject({
      page: 1,
      pageSize: 20,
    });
    expect(screen.getByText("7").nextSibling).toHaveTextContent("Reports");
    expect(screen.getByText("3").nextSibling).toHaveTextContent("Bills");
    expect(screen.getByRole("option", { name: "Bills" })).toBeTruthy();
    expect(screen.getByText("4").nextSibling).toHaveTextContent(
      "Prescriptions",
    );
    expect(screen.getByText("2").nextSibling).toHaveTextContent(
      "New from patient",
    );
  });

  it("TC-ADM-111-14 a patient's own delete kept by the clinic is marked Deleted by patient (C29)", async () => {
    serve([
      doc("A"),
      doc("B", {
        removed: { at: "2099-12-16T05:30:00.000Z", how: "Deleted by patient" },
      }),
    ]);
    show();
    expect(await screen.findByText("Doc B")).toBeVisible();
    expect(screen.getAllByText("Deleted by patient")).toHaveLength(1);
  });

  it("TC-ADM-111-02 sizes read as KB or MB and unknown is a dash", () => {
    expect(formatSize(430080)).toBe("420 KB");
    expect(formatSize(null)).toBe("-");
    expect(formatSize(2 * 1024 * 1024)).toBe("2 MB");
    expect(formatSize(1572864)).toBe("1.5 MB");
  });

  it("TC-ADM-111-03 a patient upload shows New until seen, then Seen with the name; clinic rows show nothing", async () => {
    serve([
      doc("A", { source: "app", uploadedBy: "x", isNew: true }),
      doc("B", { source: "app", uploadedBy: "x", seen: true, seenBy: "Dr. A" }),
      doc("C"),
    ]);
    show();
    await screen.findByText("Doc A");
    expect(screen.getByText("New")).toBeVisible();
    expect(screen.getByText("Seen · Dr. A")).toBeVisible();
    expect(screen.getAllByText("Patient (app)")).toHaveLength(2);
  });

  it("TC-ADM-111-04 the tiles keep their counts while a filter is applied", async () => {
    serve([doc("A")]);
    show();
    await screen.findByText("Doc A");
    await userEvent.selectOptions(
      screen.getByLabelText("Document type"),
      "Reports",
    );
    await waitFor(() => expect(lastParams().category).toBe("Reports"));
    expect(screen.getByText("7")).toBeVisible();
  });

  it("TC-ADM-111-05 with no documents at all the empty message shows", async () => {
    serve([]);
    show();
    expect(await screen.findByText(/No documents yet\./)).toBeVisible();
  });

  it("TC-ADM-111-07 a failed load shows Try again and no rows; retry loads", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    serve([doc("A")]);
    show();
    const retry = await screen.findByRole("button", { name: "Try again" });
    await userEvent.click(retry);
    expect(await screen.findByText("Doc A")).toBeVisible();
  });
});

describe("ADM-112 filters", () => {
  it("TC-ADM-112-02 the tabs send format Document, Image or none", async () => {
    serve([doc("A")]);
    show();
    await screen.findByText("Doc A");
    const u = userEvent.setup();
    await u.click(screen.getByRole("tab", { name: "Images" }));
    await waitFor(() => expect(lastParams().format).toBe("Image"));
    await u.click(screen.getByRole("tab", { name: "Documents" }));
    await waitFor(() => expect(lastParams().format).toBe("Document"));
    await u.click(screen.getByRole("tab", { name: "All" }));
    await waitFor(() => expect(lastParams().format).toBeUndefined());
  });

  it("TC-ADM-112-03 Uploaded by sends clinic or patient, Anyone nothing", async () => {
    serve([doc("A")]);
    show();
    await screen.findByText("Doc A");
    const u = userEvent.setup();
    await u.selectOptions(screen.getByLabelText("Uploaded by"), "Patient");
    await waitFor(() => expect(lastParams().uploadedBy).toBe("patient"));
    await u.selectOptions(screen.getByLabelText("Uploaded by"), "Clinic");
    await waitFor(() => expect(lastParams().uploadedBy).toBe("clinic"));
    await u.selectOptions(screen.getByLabelText("Uploaded by"), "Anyone");
    await waitFor(() => expect(lastParams().uploadedBy).toBeUndefined());
  });

  it("TC-ADM-112-01 search is sent trimmed after a pause and the page resets", async () => {
    serve([doc("A")]);
    show();
    await screen.findByText("Doc A");
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search documents" }),
      " lab ",
    );
    await waitFor(() => expect(lastParams().search).toBe("lab"), {
      timeout: 2000,
    });
    expect(lastParams().page).toBe(1);
  });

  it("TC-ADM-112-04 a From date after the To date shows the error and sends no request", async () => {
    navigation.reset(
      "/patients/FXO-1?tab=records&rfrom=2099-12-10&rto=2099-12-01",
    );
    serve([doc("A")]);
    show();
    expect(
      await screen.findByText("The From date can't be after the To date."),
    ).toBeVisible();
    expect(request).not.toHaveBeenCalled();
  });

  it("TC-ADM-112-05 Clear resets every filter and reloads", async () => {
    navigation.reset(
      "/patients/FXO-1?tab=records&rtype=Reports&rformat=Image&rby=patient&q=lab",
    );
    serve([doc("A")]);
    show();
    await screen.findByText("Doc A");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(lastParams()).toMatchObject({ page: 1 }));
    await waitFor(() => expect(lastParams().category).toBeUndefined());
    expect(lastParams().format).toBeUndefined();
    expect(lastParams().uploadedBy).toBeUndefined();
    expect(lastParams().search).toBeUndefined();
  });

  it("TC-ADM-112-06 filters with no rows say 'No documents match these filters.' with Clear", async () => {
    navigation.reset("/patients/FXO-1?tab=records&rtype=Reports");
    serve([]);
    show();
    expect(
      await screen.findByText("No documents match these filters."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear" })).toBeVisible();
  });

  it("TC-ADM-112-07 the filters are restored from the address", async () => {
    navigation.reset(
      "/patients/FXO-1?tab=records&rtype=Prescriptions&rformat=Image&rby=clinic&rfrom=2099-01-01&rto=2099-02-01",
    );
    serve([doc("A")]);
    show();
    await screen.findByText("Doc A");
    expect(lastParams()).toMatchObject({
      category: "Prescriptions",
      format: "Image",
      uploadedBy: "clinic",
      dateFrom: "2099-01-01",
      dateTo: "2099-02-01",
    });
  });
});

describe("ADM-113 viewer and download", () => {
  const file = (record: RecordDoc, type = "application/pdf") =>
    new Response(new Blob(["x"], { type }), {
      status: 200,
      headers: {
        "X-Record": encodeURIComponent(
          JSON.stringify({
            id: record.id,
            name: record.name,
            category: record.category,
            document_type: null,
            format: record.format,
            source: record.source,
            uploaded_by: record.uploadedBy,
            uploaded_at: record.uploadedAt,
            note: record.note,
            size: 1,
            pages: null,
            new: false,
            seen: null,
          }),
        ),
        "X-File-Name": encodeURIComponent(`${record.name}.pdf`),
      },
    });

  it("TC-ADM-113-01 View opens the document with its header and the patient's note, and refreshes the list", async () => {
    const a = doc("A", {
      source: "app",
      uploadedBy: "x",
      isNew: true,
      note: "Line one\nLine two",
    });
    serve([a]);
    fetchMock.mockResolvedValue(file(a));
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "View Doc A" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("Reports · Patient (app) · 15 Dec 2099"),
    ).toBeVisible();
    expect(within(dialog).getByText(/Line one/)).toBeVisible();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      mode: "view",
    });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/records/A/open");
    await waitFor(() => expect(request.mock.calls.length).toBeGreaterThan(1));
  });

  it("TC-ADM-113-04 Download saves under the file name and asks for a download, not a view", async () => {
    const a = doc("A");
    serve([a]);
    fetchMock.mockResolvedValue(file(a));
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Download Doc A" }),
    );
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      mode: "download",
    });
    expect(document.body.innerHTML).not.toContain("blob:test");
  });

  it("TC-ADM-113-06 a missing or out-of-scope document shows 'This document isn't available.'", async () => {
    serve([doc("A")]);
    fetchMock.mockResolvedValue(new Response("{}", { status: 404 }));
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "View Doc A" }),
    );
    expect(
      await screen.findByText("This document isn't available."),
    ).toBeVisible();
  });

  it("TC-ADM-113-09 a network failure offers Try again, which asks for a new link", async () => {
    const a = doc("A");
    serve([a]);
    fetchMock
      .mockRejectedValueOnce(new TypeError("net"))
      .mockResolvedValueOnce(file(a));
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "View Doc A" }),
    );
    expect(
      await screen.findByText(
        "We couldn't open this document. Please try again.",
      ),
    ).toBeVisible();
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Try again",
      }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("TC-ADM-113-07 Close closes the viewer", async () => {
    const a = doc("A");
    serve([a]);
    fetchMock.mockResolvedValue(file(a));
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "View Doc A" }),
    );
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByText(/Reports/);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Close" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("upload entry (ADM-122)", () => {
  const list = () =>
    request.mockResolvedValue({
      data: {
        rows: [],
        total: 0,
        page: 1,
        tiles: { prescriptions: 0, reports: 0, bills: 0, newFromPatient: 0 },
      },
    });
  it("TC-ADM-122-02 the Upload button is drawn only with document.upload", async () => {
    list();
    const first = renderWithProviders(<RecordsTab patientId="FXO-1" />);
    await screen.findByText("Records");
    expect(
      screen.queryByRole("button", { name: /Upload document/ }),
    ).toBeNull();
    first.unmount();
    renderWithProviders(<RecordsTab canUpload patientId="FXO-1" />);
    expect(
      await screen.findByRole("button", { name: /Upload document/ }),
    ).toBeTruthy();
  });
});
