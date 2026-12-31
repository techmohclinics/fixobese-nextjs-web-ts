import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import NotificationsConsentCard from "@/components/patient/notifications-card";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const card = (over: object = {}) => ({
  pushOn: true,
  choices: [
    {
      category: "meds",
      group: "Reminders",
      label: "Medicine reminders",
      on: true,
    },
    {
      category: "water",
      group: "Reminders",
      label: "Water reminders",
      on: false,
    },
    { category: "tips", group: null, label: "Health tips", on: true },
  ],
  researchConsent: null,
  ...over,
});

describe("ADM-034 notifications and consent card", () => {
  it("TC-ADM-034-01 (axe, no violations) shows push, every category On or Off under its group, the research consent state and the read-only note, with no control", async () => {
    request.mockResolvedValue({ data: { card: card() } });
    renderWithProviders(<NotificationsConsentCard patientId="FXO-1" />);
    expect(
      await screen.findByRole("heading", { name: "Notifications & consent" }),
    ).toBeVisible();
    expect(request.mock.calls[0][0]).toBe("/api/patients/FXO-1/notifications");
    expect(
      screen.getByText("Push notifications").parentElement,
    ).toHaveTextContent("On");
    expect(screen.getByText("Reminders")).toBeVisible();
    expect(
      screen.getByText("Medicine reminders").parentElement,
    ).toHaveTextContent("On");
    expect(screen.getByText("Water reminders").parentElement).toHaveTextContent(
      "Off",
    );
    expect(
      screen.getByText("Research database").parentElement,
    ).toHaveTextContent("Not recorded yet");
    expect(screen.getByText(/Staff cannot change these choices/)).toBeVisible();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(
      (
        await axe(document.body, {
          rules: {
            "color-contrast": { enabled: false },
            region: { enabled: false },
          },
        })
      ).violations.map((v) => v.id),
    ).toEqual([]);
  });

  it("TC-ADM-034-02 research consent shows Given or Withdrawn once the ERP sends it", async () => {
    request.mockResolvedValue({
      data: { card: card({ researchConsent: false }) },
    });
    renderWithProviders(<NotificationsConsentCard patientId="FXO-1" />);
    expect(
      (await screen.findByText("Research database")).parentElement,
    ).toHaveTextContent("Withdrawn");
  });

  it("TC-ADM-034-04 consent given shows Given, and never given shows Not recorded (guide v5 W15)", async () => {
    request.mockResolvedValue({
      data: { card: card({ researchConsent: true }) },
    });
    renderWithProviders(<NotificationsConsentCard patientId="FXO-1" />);
    expect(
      (await screen.findByText("Research database")).parentElement,
    ).toHaveTextContent("Given");
    cleanup();
    request.mockResolvedValue({
      data: { card: card({ researchConsent: null }) },
    });
    renderWithProviders(<NotificationsConsentCard patientId="FXO-1" />);
    expect(
      (await screen.findByText("Research database")).parentElement,
    ).not.toHaveTextContent(/Given|Withdrawn/);
  });

  it("TC-ADM-034-03 no card for a user the ERP sends none to, and an error shows Try again", async () => {
    request.mockResolvedValue({ data: { card: null } });
    renderWithProviders(<NotificationsConsentCard patientId="FXO-1" />);
    await waitFor(() => expect(request).toHaveBeenCalled());
    expect(screen.queryByText("Notifications & consent")).toBeNull();
    cleanup();
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    renderWithProviders(<NotificationsConsentCard patientId="FXO-1" />);
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});
