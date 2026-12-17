import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import MedicineSlots from "@/components/masters/medicine-slots";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/medicine-slots");
  cleanup();
  vi.clearAllMocks();
});
const slot = (
  name: string,
  order: number,
  from: string,
  to: string,
  meal: string,
) => ({ id: name, name, from, to, meal, order });

describe("ADM-106 medicine slots", () => {
  it("TC-ADM-106-01 (axe, no violations) the ERP's slots are listed in Order with From, To and Meal, and there is no edit control", async () => {
    request.mockResolvedValue({
      data: {
        rows: [
          slot("Night", 4, "20:00", "04:59", "dinner"),
          slot("Morning", 1, "05:00", "11:59", "breakfast"),
        ],
      },
    });
    renderWithProviders(<MedicineSlots />);
    const first = (await screen.findByText("Morning")).closest("tr")!;
    expect(first).toHaveTextContent("05:00");
    expect(first).toHaveTextContent("11:59");
    expect(first).toHaveTextContent("breakfast");
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Morning");
    expect(rows[1]).toHaveTextContent("Night");
    expect(screen.queryByRole("button", { name: /new|add|edit/i })).toBeNull();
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
  it("TC-ADM-106-05 no slots shows the empty text", async () => {
    request.mockResolvedValue({ data: { rows: [] } });
    renderWithProviders(<MedicineSlots />);
    expect(await screen.findByText("No medicine slots yet.")).toBeVisible();
  });
  it("TC-ADM-106-04 a failed load shows the shared error and no defaults", async () => {
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    renderWithProviders(<MedicineSlots />);
    expect(
      await screen.findByRole("button", { name: /try again/i }),
    ).toBeVisible();
    expect(screen.queryByText("Morning")).toBeNull();
  });
});
