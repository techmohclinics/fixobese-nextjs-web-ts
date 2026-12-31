import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import MasterListScreen from "@/components/masters/master-list-screen";
import { DOSAGE_FORMS } from "@/components/masters/descriptors";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/masters");
  cleanup();
  vi.clearAllMocks();
});

const NOW = new Date("2026-12-14T10:00:00Z");
const rows = [
  {
    id: "Tablet",
    name: "Tablet",
    modified: "2026-12-01 10:00:00.000000",
    updated: "2026-12-01T10:00:00Z",
  },
  {
    id: "Injection",
    name: "Injection",
    modified: "2026-12-13 09:00:00.000000",
    updated: "2026-12-13T09:00:00Z",
  },
];
const show = () =>
  renderWithProviders(
    <MasterListScreen descriptor={DOSAGE_FORMS} now={() => NOW} />,
  );
const serve = (post?: (path: string, body: unknown) => unknown) =>
  request.mockImplementation(
    async (path: string, options?: { method?: string; body?: unknown }) => {
      if (options?.method === "POST") {
        const out = post?.(path, options.body);
        if (out instanceof Error) throw out;
        return { data: out ?? {} };
      }
      return { data: rows };
    },
  );

describe("END-002 master list framework", () => {
  it("TC-END-002-01 lists records, newest update first, with the age and the Used in note", async () => {
    serve();
    show();
    const cells = await screen.findAllByRole("row");
    expect(within(cells[1]).getAllByText("Injection")[0]).toBeVisible();
    expect(within(cells[1]).getByText(/1 day/)).toBeVisible();
    expect(screen.getByText(/Used in: Medications\./)).toBeVisible();
    expect(request).toHaveBeenCalledWith("/api/masters/dosage-forms");
  });

  it("TC-END-002-02 the search box filters as you type, ignoring case", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findAllByText("Tablet");
    await u.type(screen.getByRole("searchbox"), "TAB");
    await waitFor(() => expect(screen.queryByText("Injection")).toBeNull());
    expect(screen.getAllByText("Tablet")[0]).toBeVisible();
  });

  it("TC-END-002-03 Add opens an empty dialog without Delete; an empty name shows the error and sends nothing", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "+ Add Dosage form" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("button", { name: "Delete" })).toBeNull();
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Please enter Dosage form"),
    ).toBeVisible();
    expect(request.mock.calls.some((c) => c[1]?.method === "POST")).toBe(false);
  });

  it("TC-END-002-07 a save sends the trimmed name, closes the dialog and reloads the list", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "+ Add Dosage form" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.type(within(dialog).getByLabelText(/Dosage form/), "  Patch  ");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const post = request.mock.calls.find((c) => c[1]?.method === "POST")!;
    expect(post[1].body).toEqual({ id: null, modified: null, name: "Patch" });
    expect(
      request.mock.calls.filter((c) => !c[1]).length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("TC-END-002-06 a duplicate name is shown on the field and the dialog stays open", async () => {
    serve(
      () =>
        new AppError({
          kind: "validation",
          status: 422,
          fieldErrors: { name: ["A record with this name already exists."] },
        }),
    );
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "+ Add Dosage form" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.type(within(dialog).getByLabelText(/Dosage form/), "tablet");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "A record with this name already exists.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("TC-END-002-04 a row opens the dialog filled in, with Delete, and an edit sends id and modified", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await u.click((await screen.findAllByText("Tablet"))[0]);
    const dialog = await screen.findByRole("dialog");
    const field = within(dialog).getByLabelText(/Dosage form/);
    expect(field).toHaveValue("Tablet");
    expect(
      within(dialog).getByRole("button", { name: "Delete" }),
    ).toBeVisible();
    await u.clear(field);
    await u.type(field, "Tablets");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const post = request.mock.calls.find((c) => c[1]?.method === "POST")!;
    expect(post[1].body).toEqual({
      id: "Tablet",
      modified: "2026-12-01 10:00:00.000000",
      name: "Tablets",
    });
  });

  it("TC-END-002-10 deleting a record that is in use says to rename it, and keeps the dialog", async () => {
    serve(
      () =>
        new AppError({ kind: "conflict", code: "master_in_use", status: 409 }),
    );
    const u = userEvent.setup();
    show();
    await u.click((await screen.findAllByText("Tablet"))[0]);
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByRole("button", { name: "Delete" }));
    const confirm = await screen.findAllByRole("button", { name: "Delete" });
    await u.click(confirm[confirm.length - 1]);
    expect(
      await screen.findByText(
        "Tablet is in use, so it can't be deleted. Rename it instead.",
      ),
    ).toBeVisible();
  });

  it("TC-END-002-12 an empty master shows the empty message; a failed load shows Try again", async () => {
    request.mockResolvedValueOnce({ data: [] });
    const { unmount } = show();
    expect(await screen.findByText("No dosage forms yet.")).toBeVisible();
    unmount();
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    request.mockResolvedValueOnce({ data: rows });
    const u = userEvent.setup();
    show();
    await screen.findByRole("alert");
    await u.click(screen.getByRole("button", { name: /try again/i }));
    expect((await screen.findAllByText("Tablet"))[0]).toBeVisible();
  });
});
