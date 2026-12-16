import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import { navigation } from "@/test/mock-navigation";
import { getNavigation, routeAccessFor } from "@/nav";
import PrescriptionsMasters from "@/components/masters/prescriptions-masters";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/masters-prescriptions");
  cleanup();
  vi.clearAllMocks();
});

describe("ADM-105 masters - prescriptions page", () => {
  it("TC-ADM-105-01 four tabs, Medications first and selected; the tab goes in the URL", async () => {
    navigation.reset("/masters-prescriptions");
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    const u = userEvent.setup();
    renderWithProviders(<PrescriptionsMasters />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Masters - Prescriptions",
      }),
    ).toBeVisible();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((x) => x.textContent)).toEqual([
      "Medications",
      "Dosage forms",
      "Prescription dosage",
      "Prescription duration",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    await u.click(screen.getByRole("tab", { name: "Prescription duration" }));
    expect(navigation.url).toContain("tab=duration");
    expect(
      screen.getByRole("tab", { name: "Prescription duration" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  it("TC-ADM-105-03 the page is reachable only with masters.medications, and the menu item follows", () => {
    expect(
      routeAccessFor(
        "/masters-prescriptions",
        ["admin"],
        ["masters.medications"],
      ).allowed,
    ).toBe(true);
    expect(
      routeAccessFor("/masters-prescriptions", ["admin"], ["appointment.view"])
        .allowed,
    ).toBe(false);
    const ids = (caps: string[]) =>
      getNavigation(["admin"], caps).map((i) => i.id);
    expect(ids(["masters.medications"])).toContain("masters-prescriptions");
    expect(ids(["appointment.view"])).not.toContain("masters-prescriptions");
  });
});
