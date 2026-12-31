import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import TrainerAlerts from "@/components/trainer/trainer-alerts";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const alert = (over: object = {}) => ({
  key: "K1",
  kind: "no_plan",
  patientId: "FXO-1",
  patientName: "Ravi Shah",
  ...over,
});
const serve = (alerts: object[], dismiss?: () => unknown) =>
  request.mockImplementation(
    async (url: string, opts?: { method?: string }) => {
      if (url === "/api/trainer/alerts/dismiss" && opts?.method === "POST")
        return dismiss ? dismiss() : { data: { dismissed: true } };
      return { data: alerts };
    },
  );

describe("TRN-005 Alerts", () => {
  it("TC-TRN-005-20 each kind is worded here from the label catalogue, with the count in the heading and the region", async () => {
    serve([
      alert({ kind: "ending_soon", key: "a" }),
      alert({ kind: "finished", key: "b" }),
      alert({ kind: "no_plan", key: "c" }),
      alert({ kind: "session_request", key: "d" }),
      alert({ kind: "plan_edited_by_admin", key: "e" }),
      alert({ kind: "assigned", key: "f" }),
      alert({ kind: "inactive", key: "g" }),
    ]);
    renderWithProviders(<TrainerAlerts />);
    expect(
      await screen.findByText("Ravi Shah: plan ending soon"),
    ).toBeVisible();
    for (const t of [
      "Ravi Shah: plan finished, no new plan",
      "Ravi Shah has no plan yet",
      "Ravi Shah requested a personal trainer session",
      "Ravi Shah: plan edited by Admin",
      "Ravi Shah was assigned to you",
      "Ravi Shah has marked no exercise on the last planned days",
    ])
      expect(screen.getByText(t)).toBeVisible();
    expect(screen.getByRole("region", { name: "Alerts, 7" })).toBeVisible();
  });

  it("TC-TRN-005-24 ending soon says how many days are left and the end date, or that the plan ends today", async () => {
    serve([
      alert({
        kind: "ending_soon",
        key: "a",
        patientName: "Ravi Shah",
        daysLeft: 3,
        endDate: "2026-12-30",
      }),
      alert({
        kind: "ending_soon",
        key: "b",
        patientName: "Asha Patel",
        daysLeft: 1,
        endDate: "2026-12-28",
      }),
    ]);
    renderWithProviders(<TrainerAlerts />);
    expect(
      await screen.findByText("Ravi Shah: plan ends in 3 days, on 30 Dec"),
    ).toBeVisible();
    expect(screen.getByText("Asha Patel: plan ends today")).toBeVisible();
  });

  it("TC-TRN-005-08 an alert links to the patient", async () => {
    serve([alert()]);
    renderWithProviders(<TrainerAlerts />);
    expect(
      await screen.findByRole("link", { name: "Ravi Shah has no plan yet" }),
    ).toHaveAttribute("href", "/patients/FXO-1");
  });

  it("TC-TRN-028-21 a session request alert also offers Add session date, which opens Session dates; other alerts do not", async () => {
    serve([
      alert({ kind: "session_request", key: "S-1" }),
      alert({ key: "N-1" }),
    ]);
    renderWithProviders(<TrainerAlerts />);
    const links = await screen.findAllByRole("link", {
      name: "Add session date",
    });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/session-dates");
  });

  it("TC-TRN-005-09 Dismiss sends the patient, kind and key with an Idempotency-Key, and the alert leaves only after the ERP answers", async () => {
    let release: (v: unknown) => void = () => {};
    serve(
      [
        alert(),
        alert({
          key: "K2",
          kind: "finished",
          patientId: "FXO-2",
          patientName: "Dev Shah",
        }),
      ],
      () => new Promise((r) => (release = r)),
    );
    renderWithProviders(<TrainerAlerts />);
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Dismiss alert for Ravi Shah",
      }),
    );
    expect(screen.getByText("Ravi Shah has no plan yet")).toBeVisible();
    release({ data: { dismissed: true } });
    await waitFor(() =>
      expect(
        screen.queryByText("Ravi Shah has no plan yet"),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("region", { name: "Alerts, 1" })).toBeVisible();
    const call = request.mock.calls.find(
      (c) => c[0] === "/api/trainer/alerts/dismiss",
    )!;
    expect(call[1].body).toEqual({
      patient: "FXO-1",
      kind: "no_plan",
      key: "K1",
    });
    expect(call[1].headers["Idempotency-Key"]).toBeTruthy();
  });

  it("TC-TRN-005-10 a failed dismiss keeps the alert and says so", async () => {
    serve([alert()], () => {
      throw new AppError({ kind: "server", code: "server_error", status: 500 });
    });
    renderWithProviders(<TrainerAlerts />);
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Dismiss alert for Ravi Shah",
      }),
    );
    expect(
      await screen.findByText("We couldn't dismiss this alert. Try again."),
    ).toBeVisible();
    expect(screen.getByText("Ravi Shah has no plan yet")).toBeVisible();
  });

  it("TC-TRN-005-11 with no alerts it says 'No alerts right now.'; a failed load offers Try again", async () => {
    serve([]);
    renderWithProviders(<TrainerAlerts />);
    expect(await screen.findByText("No alerts right now.")).toBeVisible();
    cleanup();
    request.mockRejectedValue(
      new AppError({ kind: "network", code: "network_error" }),
    );
    renderWithProviders(<TrainerAlerts />);
    expect(
      await screen.findByText("We couldn't load your alerts."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});
