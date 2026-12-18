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
/** The tab also reads the plan header, the day view and the plan list: answer those with empty data. */
const quiet = (path: string) => {
  if (path.endsWith("/activity-summary"))
    return {
      data: {
        today: "2026-12-17",
        status: "No plan",
        daysLeft: null,
        last7: { percent: null, planned: 0 },
        lastActivity: null,
        plan: null,
      },
    };
  if (path.endsWith("/activity-day"))
    return {
      data: {
        date: "2026-12-17",
        summary: { done: 0, total: 0, percent: null },
        planName: null,
        restDay: false,
        focus: null,
        trainer: [],
        personal: [],
      },
    };
  if (path.endsWith("/workout-plans")) return { data: { plans: [] } };
  if (path.endsWith("/past-plans")) return { data: { plans: [] } };
  return undefined;
};
const only = (data: object) => async (path: string) => quiet(path) ?? { data };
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
  it("TC-ADM-080-01 shows the personal trainer and Change when assignment is allowed; Change opens the dialog", async () => {
    request.mockImplementation(
      async (path: string) =>
        quiet(path) ??
        (path.endsWith("/options")
          ? { data: { choices: [{ id: "S2", name: "Meena Joshi" }] } }
          : { data: { current: trainer("S1", "Ravi Shah"), upcoming: null } }),
    );
    const u = userEvent.setup();
    renderWithProviders(<ActivityTab canAssign patientId="FXO-1" />);
    expect(await screen.findByText("Ravi Shah")).toBeVisible();
    expect(screen.getByText("Personal trainer")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Change" }));
    expect(
      await screen.findByRole("dialog", { name: "Change personal trainer" }),
    ).toBeVisible();
    expect(request.mock.calls.map((c) => c[0])).toContain(
      "/api/patients/FXO-1/trainer",
    );
  });

  it("TC-ADM-080-02 no trainer says Not assigned; the Assign trainer button needs the capability", async () => {
    request.mockImplementation(only({ current: null, upcoming: null }));
    renderWithProviders(<ActivityTab canAssign patientId="FXO-1" />);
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
    request.mockImplementation(
      only({
        current: trainer("S1", "Ravi Shah"),
        upcoming: trainer("S2", "Meena Joshi", "2099-12-20"),
      }),
    );
    renderWithProviders(<ActivityTab patientId="FXO-1" />);
    expect(
      await screen.findByText(/From .*20 Dec 2099: Meena Joshi/),
    ).toBeVisible();
  });

  it("TC-ADM-080-06 a failed read shows the error with Try again", async () => {
    request.mockImplementation(async (path: string) => {
      if (path.endsWith("/trainer"))
        throw new AppError({ kind: "server", status: 500 });
      return quiet(path);
    });
    const u = userEvent.setup();
    renderWithProviders(<ActivityTab patientId="FXO-1" />);
    const retry = await screen.findByRole("button", { name: /try again/i });
    request.mockImplementation(
      only({ current: trainer("S1", "Ravi Shah"), upcoming: null }),
    );
    await u.click(retry);
    expect(await screen.findByText("Ravi Shah")).toBeVisible();
  });
});
