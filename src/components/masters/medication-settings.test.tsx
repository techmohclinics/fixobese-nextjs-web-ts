import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import MedicationSettingsView from "@/components/masters/medication-settings";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const settings = (over: object = {}) => ({
  nextDoseCard: true,
  doseChangeNotice: true,
  endingSoonDays: 7,
  showFinishedFor: "All",
  ...over,
});

describe("ADM-109 medication settings", () => {
  it("TC-ADM-109-01 (axe, no violations) the four settings and the all-clinics note are shown, with no Save or edit control", async () => {
    request.mockResolvedValue({
      data: settings({ doseChangeNotice: false, showFinishedFor: "6 months" }),
    });
    renderWithProviders(<MedicationSettingsView />);
    expect(
      await screen.findByText("These settings apply to all clinics."),
    ).toBeVisible();
    const row = (label: string) =>
      screen.getByText(label).closest("div") as HTMLElement;
    expect(row("Next dose card")).toHaveTextContent("On");
    expect(row("Dose change notice")).toHaveTextContent("Off");
    expect(row("Ending soon period")).toHaveTextContent("7 days");
    expect(row("Show finished medicines for")).toHaveTextContent("6 months");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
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

  it("TC-ADM-109-04 a failed load shows the error and Try again, and no values as if saved", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 503 }),
    );
    request.mockResolvedValueOnce({ data: settings({ endingSoonDays: 1 }) });
    renderWithProviders(<MedicationSettingsView />);
    expect(
      await screen.findByText(
        "Medication settings can't be loaded. Try again.",
      ),
    ).toBeVisible();
    expect(screen.queryByText("Next dose card")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("1 day")).toBeVisible();
  });
});
