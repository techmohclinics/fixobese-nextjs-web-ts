import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import AssignTrainerDialog from "@/components/patient/assign-trainer-dialog";
import MeetingLinkDialog from "@/components/appointments/meeting-link-dialog";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ADM-008 writes are never optimistic", () => {
  it("TC-ADM-008-06 until the server answers, an admin form shows no success and does not close; the answer then does", async () => {
    let answer: (v: unknown) => void = () => undefined;
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) =>
        init?.method === "POST"
          ? new Promise((resolve) => (answer = resolve))
          : { data: { choices: [{ id: "S2", name: "Meena Joshi" }] } },
    );
    const done = vi.fn();
    const u = userEvent.setup();
    renderWithProviders(
      <AssignTrainerDialog
        change={false}
        onClose={() => undefined}
        onDone={done}
        patientId="FXO-1"
      />,
    );
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByRole("option", { name: "Meena Joshi" });
    await u.selectOptions(within(dialog).getByRole("combobox"), "S2");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByText("Personal trainer assigned")).toBeNull();
    expect(done).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeVisible();
    await act(async () => answer({ data: { current: null, upcoming: null } }));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("TC-ADM-008-07 the meeting link dialog stays open and silent while the save is pending", async () => {
    request.mockImplementation(() => new Promise(() => undefined));
    const done = vi.fn();
    const u = userEvent.setup();
    renderWithProviders(
      <MeetingLinkDialog
        appointmentId="A1"
        mode="save"
        onClose={() => undefined}
        onDone={done}
      />,
    );
    await u.type(
      screen.getByRole("textbox"),
      "https://meet.google.com/abc-defg-hij",
    );
    await u.click(screen.getByRole("button", { name: /save/i }));
    await new Promise((r) => setTimeout(r, 50));
    expect(done).not.toHaveBeenCalled();
    expect(screen.queryByText(/saved/i)).toBeNull();
  });
});
