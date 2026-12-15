import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import RecordReading from "@/components/patient/record-reading";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const open = async (onSaved = vi.fn()) => {
  const u = userEvent.setup();
  renderWithProviders(<RecordReading onSaved={onSaved} patientId="FXO-0012" />);
  await u.click(screen.getByRole("button", { name: "+ Record reading" }));
  return { u, dialog: await screen.findByRole("dialog"), onSaved };
};

describe("END-010 record reading dialog", () => {
  it("TC-END-010-02 shows Measurement with two options and a mandatory Value", async () => {
    const { dialog } = await open();
    const select = within(dialog).getByLabelText("Measurement");
    expect(within(select).getAllByRole("option")).toHaveLength(2);
    expect(within(dialog).getByLabelText(/Value/)).toBeRequired();
  });

  it("TC-END-010-06 a valid save sends kind, value and one idempotency key, closes, toasts and refreshes", async () => {
    request.mockResolvedValue({ data: { recorded: true } });
    const { u, dialog, onSaved } = await open();
    await u.type(within(dialog).getByLabelText(/Value/), "28.4");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [url, init] = request.mock.calls[0];
    expect(url).toBe("/api/patients/FXO-0012/readings");
    expect(init.body).toEqual({ kind: "body_fat", value: 28.4 });
    expect(init.headers["Idempotency-Key"]).toBeTruthy();
    expect(await screen.findByText("Reading recorded.")).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("TC-END-010-03b an invalid value shows its error and sends nothing", async () => {
    const { u, dialog } = await open();
    await u.type(within(dialog).getByLabelText(/Value/), "2.9");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Body fat must be between 3% and 70%."),
    ).toBeVisible();
    expect(request).not.toHaveBeenCalled();
  });

  it("TC-END-010-09 a server error keeps the dialog and the value, with no toast", async () => {
    request.mockRejectedValue(new AppError({ kind: "network" }));
    const { u, dialog, onSaved } = await open();
    await u.type(within(dialog).getByLabelText(/Value/), "30");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByRole("alert")).toBeVisible();
    expect(within(dialog).getByLabelText(/Value/)).toHaveValue("30");
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByText("Reading recorded.")).toBeNull();
  });
});
