import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import SetActiveButton from "@/components/patient/set-active-button";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const show = (active: boolean, onChanged = vi.fn()) => {
  renderWithProviders(
    <SetActiveButton
      active={active}
      onChanged={onChanged}
      patientId="FXO-0012"
      patientName="Rohan Desai"
    />,
  );
  return onChanged;
};

describe("ADM-010 mark a patient active or inactive", () => {
  it("TC-ADM-010-01 an active patient gets Mark inactive and an inactive one gets Mark active", () => {
    show(true);
    expect(screen.getByRole("button", { name: "Mark inactive" })).toBeVisible();
    cleanup();
    show(false);
    expect(screen.getByRole("button", { name: "Mark active" })).toBeVisible();
  });

  it("TC-ADM-010-02 the dialog names the patient, and Cancel sends nothing", async () => {
    const u = userEvent.setup();
    const changed = show(true);
    await u.click(screen.getByRole("button", { name: "Mark inactive" }));
    expect(screen.getByText("Mark Rohan Desai inactive?")).toBeVisible();
    expect(
      screen.getByText(
        "The patient will show as inactive in lists and filters. The patient keeps the app.",
      ),
    ).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Cancel" }));
    expect(request).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
  });

  it("TC-ADM-010-03 the state changes only after the ERP answers, and a toast says so", async () => {
    let answer: (v: unknown) => void = () => undefined;
    request.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const u = userEvent.setup();
    const changed = show(true);
    await u.click(screen.getByRole("button", { name: "Mark inactive" }));
    await u.click(screen.getByRole("button", { name: "Confirm" }));
    expect(changed).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledWith(
      "/api/patients/FXO-0012/active",
      expect.objectContaining({ method: "POST", body: { active: false } }),
    );
    answer({ data: { id: "FXO-0012", active: false } });
    expect(
      await screen.findByText("Rohan Desai is now inactive."),
    ).toBeVisible();
    expect(changed).toHaveBeenCalledWith(false);
  });

  it("TC-ADM-010-04 a refusal shows a plain error, keeps the dialog open and changes nothing", async () => {
    request.mockRejectedValue(new AppError({ kind: "forbidden", status: 403 }));
    const u = userEvent.setup();
    const changed = show(false);
    await u.click(screen.getByRole("button", { name: "Mark active" }));
    await u.click(screen.getByRole("button", { name: "Confirm" }));
    expect(
      await screen.findByText("We could not change the status. Try again."),
    ).toBeVisible();
    expect(changed).not.toHaveBeenCalled();
  });

  it("TC-ADM-010-06 a double click on Confirm sends one request", async () => {
    request.mockReturnValue(new Promise(() => undefined));
    const u = userEvent.setup();
    show(true);
    await u.click(screen.getByRole("button", { name: "Mark inactive" }));
    const confirm = screen.getByRole("button", { name: "Confirm" });
    await u.dblClick(confirm);
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  });
});
