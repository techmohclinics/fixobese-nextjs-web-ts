import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import PackagesMaster from "@/components/masters/packages-master";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/packages");
  cleanup();
  vi.clearAllMocks();
});

const pkg = (over: object = {}) => ({
  id: "FXP-00001",
  name: "Basic package",
  months: 3,
  active: true,
  canEdit: true,
  clinics: [{ id: "T1", name: "Fixobese Surat" }],
  otherClinics: 0,
  services: [
    {
      service: "endocrinologist",
      label: "Endocrinologist",
      sessions: 2,
      freeTrials: 1,
    },
    {
      service: "nutritionist",
      label: "Nutritionist",
      sessions: 4,
      freeTrials: 0,
    },
  ],
  modified: "2026-12-10 10:00:00.000000",
  updated: "2026-12-10T10:00:00Z",
  ...over,
});
const options = {
  clinics: [
    {
      id: "T1",
      name: "Fixobese Surat",
      services: ["endocrinologist", "nutritionist"],
    },
    {
      id: "T2",
      name: "Fixobese Pune",
      services: ["endocrinologist", "nutritionist", "gym_trainer"],
    },
  ],
  services: [],
};
const serve = (
  rows: object[],
  post?: (body: Record<string, unknown>) => unknown,
) =>
  request.mockImplementation(
    async (
      _p: string,
      init?: { method?: string; body?: Record<string, unknown> },
    ) =>
      init?.method === "POST"
        ? post
          ? post(init.body ?? {})
          : { data: {} }
        : { data: { rows, options } },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");
const openNew = async () => {
  const u = userEvent.setup();
  renderWithProviders(<PackagesMaster />);
  await u.click(await screen.findByRole("button", { name: "+ New package" }));
  return { u, dialog: await screen.findByRole("dialog") };
};

describe("ADM-076 packages list", () => {
  it("TC-ADM-076-01 each package shows name, clinics, months, services with sessions and trials, and status", async () => {
    serve([pkg({ otherClinics: 2 })]);
    renderWithProviders(<PackagesMaster />);
    const row = (await screen.findByText("Basic package")).closest("tr")!;
    expect(row).toHaveTextContent("Fixobese Surat · +2 other clinics");
    expect(row).toHaveTextContent("3 months");
    expect(row).toHaveTextContent("Endocrinologist × 2 · 1 free trial");
    expect(row).toHaveTextContent("Nutritionist × 4");
    expect(row).toHaveTextContent("Active");
  });

  it("TC-ADM-076-05 no packages says 'No packages yet' and keeps the New package button", async () => {
    serve([]);
    renderWithProviders(<PackagesMaster />);
    expect(await screen.findByText("No packages yet")).toBeVisible();
    expect(screen.getByRole("button", { name: "+ New package" })).toBeVisible();
  });

  it("TC-ADM-076-07 a failed read shows the shared error with Try again", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    renderWithProviders(<PackagesMaster />);
    expect(
      await screen.findByRole("button", { name: /try again/i }),
    ).toBeVisible();
  });
});

describe("ADM-077 package builder", () => {
  it("TC-ADM-077-01 name is required, up to 60 characters", async () => {
    serve([]);
    const { u, dialog } = await openNew();
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "Enter a unique package name of up to 60 characters.",
      ),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-077-02 only the clinics the options list are offered", async () => {
    serve([]);
    const { dialog } = await openNew();
    expect(
      within(dialog)
        .getAllByRole("checkbox")
        .map((c) => c.closest("label")?.textContent),
    ).toEqual(["Fixobese Surat", "Fixobese Pune"]);
  });

  it("TC-ADM-077-03 the duration must be a whole number from 1 to 24", async () => {
    serve([]);
    const { u, dialog } = await openNew();
    const months = within(dialog).getByLabelText(/Duration/);
    for (const bad of ["0", "25", "1.5"]) {
      await u.clear(months);
      await u.type(months, bad);
      await u.click(within(dialog).getByRole("button", { name: "Save" }));
      expect(
        await within(dialog).findByText("Enter a whole number from 1 to 24."),
      ).toBeVisible();
    }
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-077-04 sessions 0-50 and trials 0-3; at least one service needs a session or trial", async () => {
    serve([]);
    const { u, dialog } = await openNew();
    await u.type(within(dialog).getByLabelText(/Package name/), "Gold");
    await u.click(
      within(dialog).getByRole("checkbox", { name: "Fixobese Surat" }),
    );
    await u.type(within(dialog).getByLabelText(/Duration/), "6");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "Add at least one service with 1 or more sessions or trials.",
      ),
    ).toBeVisible();
    const [sessions] = within(dialog).getAllByLabelText("Sessions");
    await u.type(sessions, "51");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "Sessions are 0 to 50 and free trials 0 to 3, whole numbers.",
      ),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-077-05 a service with no practitioner in the chosen clinics cannot be filled, and says why", async () => {
    serve([]);
    const { u, dialog } = await openNew();
    await u.click(
      within(dialog).getByRole("checkbox", { name: "Fixobese Surat" }),
    );
    const [, , gym] = within(dialog).getAllByLabelText("Sessions");
    expect(gym).toBeDisabled();
    expect(
      within(dialog).getByText(
        "No practitioner of this role is linked to the selected clinics.",
      ),
    ).toBeVisible();
    await u.click(
      within(dialog).getByRole("checkbox", { name: "Fixobese Pune" }),
    );
    expect(within(dialog).getAllByLabelText("Sessions")[2]).toBeEnabled();
  });

  it("TC-ADM-077-06 a valid package is sent with the three service rows; an edit sends the token", async () => {
    serve([pkg()]);
    const { u, dialog } = await openNew();
    await u.type(within(dialog).getByLabelText(/Package name/), "Gold");
    await u.click(
      within(dialog).getByRole("checkbox", { name: "Fixobese Surat" }),
    );
    await u.type(within(dialog).getByLabelText(/Duration/), "6");
    await u.type(within(dialog).getAllByLabelText("Sessions")[0], "4");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      name: "Gold",
      months: 6,
      clinics: ["T1"],
      active: true,
      services: [
        { service: "endocrinologist", sessions: 4, freeTrials: 0 },
        { service: "nutritionist", sessions: 0, freeTrials: 0 },
        { service: "gym_trainer", sessions: 0, freeTrials: 0 },
      ],
    });
    cleanup();
    vi.clearAllMocks();
    serve([pkg()]);
    const u2 = userEvent.setup();
    renderWithProviders(<PackagesMaster />);
    await u2.click(await screen.findByText("Basic package"));
    const edit = await screen.findByRole("dialog");
    expect(within(edit).queryByRole("button", { name: "Delete" })).toBeNull();
    await u2.click(within(edit).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toMatchObject({
      id: "FXP-00001",
      modified: "2026-12-10 10:00:00.000000",
      name: "Basic package",
    });
  });

  it("TC-ADM-077-08 a package that also belongs to other clinics is read only with an explanation", async () => {
    serve([pkg({ canEdit: false, otherClinics: 1 })]);
    const u = userEvent.setup();
    renderWithProviders(<PackagesMaster />);
    await u.click(await screen.findByText("Basic package"));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/only a Business Admin can change it/),
    ).toBeVisible();
    expect(within(dialog).getByLabelText(/Package name/)).toBeDisabled();
  });
});
