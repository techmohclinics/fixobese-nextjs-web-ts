import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import ActivityTab from "@/components/patient/activity-tab";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const trainer = (
  id: string,
  name: string,
  effectiveFrom: string | null = null,
) => ({
  id,
  name,
  effectiveFrom,
});

describe("ADM-080 activity tab trainer line", () => {
  it("TC-ADM-080-01 shows the personal trainer and Change when assignment is allowed", async () => {
    request.mockResolvedValue({
      data: { current: trainer("S1", "Ravi Shah"), upcoming: null },
    });
    const onAssign = vi.fn();
    const u = userEvent.setup();
    renderWithProviders(<ActivityTab onAssign={onAssign} patientId="FXO-1" />);
    expect(await screen.findByText("Ravi Shah")).toBeVisible();
    expect(screen.getByText("Personal trainer")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Change" }));
    expect(onAssign).toHaveBeenCalled();
    expect(request.mock.calls[0][0]).toBe("/api/patients/FXO-1/trainer");
  });

  it("TC-ADM-080-02 no trainer says Not assigned; the Assign trainer button needs the capability", async () => {
    request.mockResolvedValue({ data: { current: null, upcoming: null } });
    renderWithProviders(
      <ActivityTab onAssign={() => undefined} patientId="FXO-1" />,
    );
    expect(await screen.findByText("Not assigned")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Assign trainer" }),
    ).toBeVisible();
    cleanup();
    renderWithProviders(<ActivityTab patientId="FXO-1" />);
    expect(await screen.findByText("Not assigned")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Assign trainer" })).toBeNull();
  });

  it("TC-ADM-080-03 an upcoming trainer shows From <date>: name", async () => {
    request.mockResolvedValue({
      data: {
        current: trainer("S1", "Ravi Shah"),
        upcoming: trainer("S2", "Meena Joshi", "2099-12-20"),
      },
    });
    renderWithProviders(<ActivityTab patientId="FXO-1" />);
    expect(
      await screen.findByText(/From .*20 Dec 2099: Meena Joshi/),
    ).toBeVisible();
  });

  it("TC-ADM-080-06 a failed read shows the error with Try again", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    const u = userEvent.setup();
    renderWithProviders(<ActivityTab patientId="FXO-1" />);
    const retry = await screen.findByRole("button", { name: /try again/i });
    request.mockResolvedValue({
      data: { current: trainer("S1", "Ravi Shah"), upcoming: null },
    });
    await u.click(retry);
    expect(await screen.findByText("Ravi Shah")).toBeVisible();
  });
});
