import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import RecordsTab from "@/components/records/records-tab";
import type { RecordDoc, RecordList } from "@/lib/records";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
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
  documentType: "Lab report",
  format: "Document",
  source: "clinic",
  uploadedBy: "Dr Rao",
  uploadedAt: "2099-12-15T05:30:00.000Z",
  note: null,
  size: 1000,
  isNew: false,
  seenBy: null,
  seen: false,
  documentDate: null,
  removed: null,
  ...over,
});
const list = (rows: RecordDoc[]): { data: RecordList } => ({
  data: {
    rows,
    page: 1,
    pageSize: 20,
    total: rows.length,
    tiles: { prescriptions: 1, reports: 2, bills: 0, newFromPatient: 0 },
  },
});
const options = {
  data: {
    categories: [
      { category: "Prescriptions", types: ["Prescription", "Other Rx"] },
      { category: "Reports", types: ["Lab report", "Other"] },
    ],
    formats: ["pdf"],
    maxMb: 10,
  },
};
type Handler = (
  path: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string> },
) => unknown;
const serve = (rows: RecordDoc[], write?: Handler) =>
  request.mockImplementation(
    async (
      path: string,
      init: {
        method?: string;
        body?: unknown;
        headers?: Record<string, string>;
      } = {},
    ) => {
      if (init.method === "POST")
        return write ? write(path, init) : { data: {} };
      if (path === "/api/records/upload-options") return options;
      return list(rows);
    },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");
const show = (canManage = true) =>
  renderWithProviders(<RecordsTab canManage={canManage} patientId="FXO-1" />);
const openMenu = async (
  u: ReturnType<typeof userEvent.setup>,
  name: string,
) => {
  await u.click(
    await screen.findByRole("button", { name: `More actions for ${name}` }),
  );
  return screen.getByRole("menu");
};

describe("ADM-116 to ADM-119 row actions", () => {
  it("TC-ADM-116-05 without document.manage there is no menu", async () => {
    serve([doc("A")]);
    show(false);
    await screen.findByText("Doc A");
    expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull();
  });

  it("TC-ADM-118-04 the menu offers Rename and Move for all, Delete for a clinic document, Remove for a patient upload", async () => {
    serve([
      doc("A"),
      doc("B", { source: "app" }),
      doc("C", { source: "system" }),
    ]);
    const u = userEvent.setup();
    show();
    const names = async (docName: string) => {
      const menu = await openMenu(u, docName);
      const items = within(menu)
        .getAllByRole("menuitem")
        .map((i) => i.textContent);
      await u.keyboard("{Escape}");
      return items;
    };
    expect(await names("Doc A")).toEqual([
      "Rename",
      "Move to another category",
      "Delete",
    ]);
    expect(await names("Doc B")).toEqual([
      "Rename",
      "Move to another category",
      "Remove from the patient's records",
    ]);
    expect(await names("Doc C")).toEqual([
      "Rename",
      "Move to another category",
    ]);
  });

  it("TC-ADM-116-01 Rename opens pre-filled; empty and 61 characters are refused with no request; 60 is accepted and the list reloads after the answer", async () => {
    serve([doc("A")]);
    const u = userEvent.setup();
    show();
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Rename",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    const field = within(dialog).getByLabelText("Document name");
    expect(field).toHaveValue("Doc A");
    await u.clear(field);
    await u.click(within(dialog).getByRole("button", { name: "Save name" }));
    expect(
      within(dialog).getByText("Please enter Document name"),
    ).toBeVisible();
    await u.type(field, "x".repeat(61));
    await u.click(within(dialog).getByRole("button", { name: "Save name" }));
    expect(
      within(dialog).getByText("Document name can be at most 60 characters."),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
    await u.clear(field);
    await u.type(field, "y".repeat(60));
    const listCalls = request.mock.calls.length;
    await u.click(within(dialog).getByRole("button", { name: "Save name" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/records/A/rename");
    expect(posts()[0][1].body).toEqual({ name: "y".repeat(60) });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(request.mock.calls.length).toBeGreaterThan(listCalls + 1);
  });

  it("TC-ADM-116-04 a refused rename keeps the dialog and the typed value with a message", async () => {
    serve([doc("A")], () => {
      throw new AppError({ kind: "server", status: 500, code: "server" });
    });
    const u = userEvent.setup();
    show();
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Rename",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByRole("button", { name: "Save name" }));
    expect(
      await within(dialog).findByText(
        "The document couldn't be renamed. Try again.",
      ),
    ).toBeVisible();
    expect(within(dialog).getByLabelText("Document name")).toHaveValue("Doc A");
  });

  it("TC-ADM-117-01 Move marks where the document is now, disables it, and keeps Move disabled until the other category is chosen; the type is pre-set to the first active one", async () => {
    serve([doc("A")]);
    const u = userEvent.setup();
    show();
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Move to another category",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Doc A · now in Reports")).toBeVisible();
    expect(within(dialog).getByText("Where it is now")).toBeVisible();
    expect(
      within(dialog).getByRole("radio", { name: "Reports" }),
    ).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Move" })).toBeDisabled();
    await u.click(within(dialog).getByRole("radio", { name: "Prescriptions" }));
    expect(await within(dialog).findByRole("combobox")).toHaveValue(
      "Prescription",
    );
    expect(
      within(dialog)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Prescription", "Other Rx"]);
    await u.selectOptions(within(dialog).getByRole("combobox"), "Other Rx");
    await u.click(within(dialog).getByRole("button", { name: "Move" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/records/A/move");
    expect(posts()[0][1].body).toEqual({
      category: "Prescriptions",
      documentType: "Other Rx",
    });
  });

  it("TC-ADM-117-04 a refused type shows its message and the dialog stays", async () => {
    serve([doc("A", { source: "app" })], () => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: ["document_type"] },
      });
    });
    const u = userEvent.setup();
    show();
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Move to another category",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByRole("radio", { name: "Prescriptions" }));
    await u.click(within(dialog).getByRole("button", { name: "Move" }));
    expect(
      await within(dialog).findByText(/can only go to a type the patient sees/),
    ).toBeVisible();
  });

  it("TC-ADM-118-01 Delete shows the confirmation text, Cancel sends nothing, Delete sends once with an Idempotency-Key", async () => {
    serve([doc("A")]);
    const u = userEvent.setup();
    show();
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Delete",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Delete this document?")).toBeVisible();
    expect(
      within(dialog).getByText(
        "It will be removed from the patient's records. You can't undo this.",
      ),
    ).toBeVisible();
    await u.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(posts()).toHaveLength(0);
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Delete",
      }),
    );
    await u.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/records/A/delete");
    expect(posts()[0][1].headers["Idempotency-Key"]).toMatch(/\S+/);
  });

  it("TC-ADM-118-05 a refused delete keeps the row and the dialog with a message", async () => {
    serve([doc("A")], () => {
      throw new AppError({ kind: "conflict", status: 409, code: "conflict" });
    });
    const u = userEvent.setup();
    show();
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Delete",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() =>
      expect(within(dialog).getByRole("alert")).toBeVisible(),
    );
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getAllByText("Doc A").length).toBeGreaterThan(1);
  });

  it("TC-ADM-119-01 Remove needs a reason, Other needs text of at most 300, and the text goes only with Other", async () => {
    serve([doc("A", { source: "app" })]);
    const u = userEvent.setup();
    show();
    await u.click(
      within(await openMenu(u, "Doc A")).getByRole("menuitem", {
        name: "Remove from the patient's records",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog)
        .getAllByRole("radio")
        .map((r) => (r as HTMLInputElement).labels?.[0]?.textContent),
    ).toEqual(["Duplicate", "Wrong patient", "Not readable", "Other"]);
    await u.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(within(dialog).getByText("Choose a reason.")).toBeVisible();
    await u.click(within(dialog).getByRole("radio", { name: "Other" }));
    await u.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(within(dialog).getByText("Describe the reason.")).toBeVisible();
    await u.click(within(dialog).getByLabelText("Describe the reason"));
    await u.paste("z".repeat(301));
    await u.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(
      within(dialog).getByText("The reason can be at most 300 characters."),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
    await u.click(within(dialog).getByRole("radio", { name: "Duplicate" }));
    await u.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      reason: "Duplicate",
      reasonText: null,
    });
    expect(posts()[0][1].headers["Idempotency-Key"]).toMatch(/\S+/);
  });
});
