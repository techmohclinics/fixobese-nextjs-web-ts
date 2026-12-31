import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import BookAppointmentDialog from "@/components/appointments/book-appointment-dialog";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const clinics = [
  { id: "T1", name: "Fixobese Surat", isLive: true },
  { id: "T2", name: "Fixobese Pune", isLive: false },
];
const serve = (rows: { id: string; name: string }[] = []) =>
  request.mockImplementation(async (path: string) =>
    path.startsWith("/api/patients/clinics")
      ? { data: { clinics } }
      : path.startsWith("/api/appointments/package-tiles")
        ? { data: { packageName: null, ended: false, tiles: [] } }
        : { data: { rows } },
  );
const show = (props: object = {}) =>
  renderWithProviders(
    <BookAppointmentDialog onOpenChange={() => {}} open {...props} />,
  );

describe("ADM-057 book appointment dialog, Step 1", () => {
  it("TC-ADM-057-01 choosing a patient and a clinic enables Continue and moves to Step 2 with the header", async () => {
    serve([{ id: "FXO-1", name: "Asha Patel" }]);
    show();
    const u = userEvent.setup();
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
    await u.type(
      within(dialog).getByPlaceholderText("Search by name or patient ID"),
      "Asha",
    );
    await u.click(
      await within(dialog).findByRole("button", { name: "Asha Patel · FXO-1" }),
    );
    await u.click(
      await within(dialog).findByRole("radio", { name: "Fixobese Surat" }),
    );
    await u.click(within(dialog).getByRole("button", { name: "Continue" }));
    expect(
      within(dialog).getByText("Step 2 of 4 · For Asha Patel"),
    ).toBeVisible();
  });

  it("TC-ADM-057-02 the patient search is a server query, not a browser filter", async () => {
    serve([{ id: "FXO-1", name: "Asha Patel" }]);
    show();
    await userEvent.type(
      await screen.findByPlaceholderText("Search by name or patient ID"),
      "Asha",
    );
    await waitFor(() =>
      expect(
        request.mock.calls.some(
          (c) => String(c[0]) === "/api/patients?search=Asha&pageSize=20",
        ),
      ).toBe(true),
    );
  });

  it("TC-ADM-057-03 a clinic that is not live is disabled with the reason", async () => {
    serve();
    show();
    const pune = await screen.findByRole("radio", { name: "Fixobese Pune" });
    expect(pune).toBeDisabled();
    expect(screen.getByText("This clinic is not live yet")).toBeVisible();
  });

  it("TC-ADM-057-04 Continue stays disabled with a missing patient or clinic", async () => {
    serve();
    show({ patient: { id: "FXO-1", name: "Asha Patel" } });
    await screen.findByRole("radio", { name: "Fixobese Surat" });
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("TC-ADM-057-05 Back from the next step keeps the choices", async () => {
    serve();
    show({ patient: { id: "FXO-1", name: "Asha Patel" } });
    const u = userEvent.setup();
    await u.click(await screen.findByRole("radio", { name: "Fixobese Surat" }));
    await u.click(screen.getByRole("button", { name: "Continue" }));
    await u.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("radio", { name: "Fixobese Surat" })).toBeChecked();
  });

  it("TC-ADM-057-06 opened for a patient, the patient is fixed and there is no search box", async () => {
    serve();
    show({ patient: { id: "FXO-1", name: "Asha Patel" } });
    expect(await screen.findByText("Asha Patel · FXO-1")).toBeVisible();
    expect(
      screen.queryByPlaceholderText("Search by name or patient ID"),
    ).toBeNull();
    expect(
      request.mock.calls.every(
        (c) => !String(c[0]).startsWith("/api/patients?"),
      ),
    ).toBe(true);
  });

  it("TC-ADM-057-08 a failed clinics call shows the error with Try again and no step advances", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    show({ patient: { id: "FXO-1", name: "Asha Patel" } });
    expect(
      await screen.findByText("The clinics can't be loaded right now."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    serve();
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(
      await screen.findByRole("radio", { name: "Fixobese Surat" }),
    ).toBeVisible();
  });
});
