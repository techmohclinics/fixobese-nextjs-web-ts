import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import WellbeingHistoryCard from "@/components/patient/wellbeing-history-card";
import { mapWellbeingHistory } from "@/lib/patient/wellbeing-history";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const log = (n: number, mood = "Good", hunger = "Increased", text = "—") => ({
  date: `2026-12-${String(30 - n).padStart(2, "0")}`,
  mood,
  mood_group: "good",
  hunger,
  side_effects: [],
  other: null,
  side_effects_text: text,
});
const serve = (logs: object[]) =>
  request.mockResolvedValue({ data: { logs: mapWellbeingHistory({ logs }) } });

describe("ADM-033 wellbeing history", () => {
  it("TC-ADM-033-01 shows at most ten rows, newest first, in four columns", async () => {
    serve(Array.from({ length: 12 }, (_, i) => log(i)));
    renderWithProviders(<WellbeingHistoryCard patientId="FXO-1" />);
    const table = await screen.findByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Date", "Mood", "Hunger", "Side effects"]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(10);
    expect(rows[0]).toHaveTextContent("30 Dec");
    expect(rows[1]).toHaveTextContent("29 Dec");
  });

  it("TC-ADM-033-02 each mood has its label as text next to a hidden icon", async () => {
    serve(
      ["Very good", "Good", "Okay", "Bad", "Very bad"].map((m, i) => log(i, m)),
    );
    renderWithProviders(<WellbeingHistoryCard patientId="FXO-1" />);
    const table = await screen.findByRole("table");
    for (const mood of ["Very good", "Good", "Okay", "Bad", "Very bad"])
      expect(within(table).getByText(mood)).toBeVisible();
    expect(table.querySelectorAll("svg[aria-hidden='true']").length).toBe(5);
  });

  it("TC-ADM-033-03 side effects with the typed Other text are listed; none shows a dash", async () => {
    serve([log(0, "Good", "Decreased", "Nausea, Chills"), log(1)]);
    renderWithProviders(<WellbeingHistoryCard patientId="FXO-1" />);
    expect(await screen.findByText("Nausea, Chills")).toBeVisible();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
    expect(screen.getByText("Decreased")).toBeVisible();
  });

  it("TC-ADM-033-04 no logs says 'Nothing logged yet.'", async () => {
    serve([]);
    renderWithProviders(<WellbeingHistoryCard patientId="FXO-1" />);
    expect(await screen.findByText("Nothing logged yet.")).toBeVisible();
  });

  it("TC-ADM-033-06 a failed read shows an error with Try again for the card", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    renderWithProviders(<WellbeingHistoryCard patientId="FXO-1" />);
    expect(
      await screen.findByText("We could not load wellbeing history."),
    ).toBeVisible();
    serve([log(0)]);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("table")).toBeVisible();
  });
});
