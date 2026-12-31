import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import { clinicToday } from "@/lib/appointments";
import AssignTrainerDialog from "@/components/patient/assign-trainer-dialog";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const choices = [
  { id: "S1", name: "Asha Rao" },
  { id: "S2", name: "Meena Joshi" },
];
const serve = (
  list = choices,
  post: () => unknown = () => ({
    data: {
      current: null,
      upcoming: { id: "S2", name: "Meena Joshi", effectiveFrom: clinicToday() },
    },
  }),
) =>
  request.mockImplementation(
    async (path: string, init?: { method?: string }) =>
      init?.method === "POST" ? post() : { data: { choices: list } },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");
const open = async (onDone = vi.fn()) => {
  const u = userEvent.setup();
  renderWithProviders(
    <AssignTrainerDialog
      change={false}
      onClose={() => undefined}
      onDone={onDone}
      patientId="FXO-1"
    />,
  );
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByRole("option", { name: "Asha Rao" });
  return { u, dialog, onDone };
};

describe("ADM-082 assign personal trainer", () => {
  it("TC-ADM-082-01 lists the trainers the ERP returned, in that order, and says so when there are none", async () => {
    serve();
    const { dialog } = await open();
    expect(
      within(dialog)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Choose a personal trainer", "Asha Rao", "Meena Joshi"]);
    cleanup();
    serve([]);
    renderWithProviders(
      <AssignTrainerDialog
        change={false}
        onClose={() => undefined}
        onDone={() => undefined}
        patientId="FXO-1"
      />,
    );
    expect(
      await screen.findByText("No active personal trainers at this clinic"),
    ).toBeVisible();
  });

  it("TC-ADM-082-02 Save stays disabled until a trainer is chosen", async () => {
    serve();
    const { u, dialog } = await open();
    const save = within(dialog).getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await u.selectOptions(within(dialog).getByRole("combobox"), "S2");
    expect(save).toBeEnabled();
  });

  it("TC-ADM-082-04 Keep the current plan is the default and sends keepPlan true", async () => {
    serve();
    const { u, dialog } = await open();
    expect(
      within(dialog).getByLabelText("End the current plan today"),
    ).toBeEnabled();
    expect(
      within(dialog).getByLabelText("Keep the current plan"),
    ).toBeChecked();
    expect(
      within(dialog).getByText(/The plan running today ends today/),
    ).toBeVisible();
    await u.selectOptions(within(dialog).getByRole("combobox"), "S2");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      trainer: "S2",
      effectiveFrom: clinicToday(),
      keepPlan: true,
    });
  });

  it("TC-ADM-082-12 End the current plan today sends keepPlan false", async () => {
    serve();
    const { u, dialog } = await open();
    await u.click(within(dialog).getByLabelText("End the current plan today"));
    await u.selectOptions(within(dialog).getByRole("combobox"), "S2");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toMatchObject({ keepPlan: false });
  });

  it("TC-ADM-082-05 the header gets the answer only after the server confirmed", async () => {
    serve();
    const { u, dialog, onDone } = await open();
    await u.selectOptions(within(dialog).getByRole("combobox"), "S2");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(onDone.mock.calls[0][0].upcoming.name).toBe("Meena Joshi");
  });

  it("TC-ADM-082-06 a trainer refused by the ERP shows the same-trainer message and nothing changes", async () => {
    serve(choices, () => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: ["trainer"] },
      });
    });
    const { u, dialog, onDone } = await open();
    await u.selectOptions(within(dialog).getByRole("combobox"), "S1");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "This trainer is already assigned from that date",
      ),
    ).toBeVisible();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("TC-ADM-082-07 a patient with no clinic shows its message", async () => {
    serve(choices, () => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: ["patient"] },
      });
    });
    const { u, dialog } = await open();
    await u.selectOptions(within(dialog).getByRole("combobox"), "S1");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("The patient has no clinic yet"),
    ).toBeVisible();
  });
});
