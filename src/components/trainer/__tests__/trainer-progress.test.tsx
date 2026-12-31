import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import TrainerProgress from "@/components/trainer/trainer-progress";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const days = [
  "2026-12-14",
  "2026-12-15",
  "2026-12-16",
  "2026-12-17",
  "2026-12-18",
  "2026-12-19",
  "2026-12-20",
].map((date, i) => ({ date, rest: i === 1 || i === 5 }));
const progress = (o: object = {}) => ({
  grid: {
    start: "2026-12-14",
    end: "2026-12-20",
    days,
    rows: [
      {
        exercise: "Plank",
        cells: ["done", "rest", "not_done", null, "pending", "rest", null],
      },
      {
        exercise: "Squat",
        cells: ["done", "rest", "done", "pending", null, "rest", "pending"],
      },
    ],
  },
  plan: {
    id: "WP-1",
    name: "Starter plan",
    startDate: "2026-12-14",
    endDate: "2027-01-10",
    completion: {
      done: 3,
      planned: 6,
      percent: 50,
      weeks: [
        { week: 1, done: 3, planned: 6, percent: 50 },
        { week: 2, done: 0, planned: 0, percent: null },
      ],
    },
  },
  weight: [
    {
      exercise: "Squat",
      points: [
        { date: "2026-12-14", weight: 10 },
        { date: "2026-12-16", weight: 12.5 },
      ],
    },
    { exercise: "Deadlift", points: [] },
  ],
  pastPlans: [
    {
      id: "WP-0",
      name: "Old plan",
      startDate: "2026-10-05",
      endDate: "2026-11-01",
      percent: 80,
    },
  ],
  ...o,
});
const show = () => renderWithProviders(<TrainerProgress patientId="FX-1" />);

describe("TRN-011 progress tab", () => {
  it("TC-TRN-011-01 the grid has the exercises as rows and Monday to Sunday as columns with done, not done and rest marked; today's and future days are not marked failed", async () => {
    request.mockResolvedValue({ data: progress() });
    show();
    const grid = await screen.findByRole("table", {
      name: /Exercises by day for the week of 14 – 20 Dec/,
    });
    expect(within(grid).getAllByRole("columnheader")).toHaveLength(8);
    const plank = within(within(grid).getByRole("row", { name: /Plank/ }));
    expect(
      plank.getAllByRole("img").map((i) => i.getAttribute("aria-label")),
    ).toEqual([
      "Done",
      "Rest",
      "Not done",
      "Not planned",
      "Not yet",
      "Rest",
      "Not planned",
    ]);
    expect(request.mock.calls[0][1].params).toEqual({ patient: "FX-1" });
  });

  it("TC-TRN-011-02 completion shows per week and overall with '{done} of {total} exercises'; a week not started shows 'Not started'", async () => {
    request.mockResolvedValue({ data: progress() });
    show();
    expect(await screen.findByText(/Overall: 50%/)).toBeVisible();
    expect(screen.getAllByText("3 of 6 exercises").length).toBeGreaterThan(0);
    expect(screen.getByText("Not started")).toBeVisible();
    expect(screen.getByText("Week 1")).toBeVisible();
  });

  it("TC-TRN-011-03 each weight exercise has a line chart with a table alternative (one decimal); one with no sessions says 'No sessions yet.'", async () => {
    request.mockResolvedValue({ data: progress() });
    show();
    expect(
      await screen.findByText("Squat: heaviest weight each session (kg)"),
    ).toBeVisible();
    await userEvent.click(screen.getByText("Show as table"));
    expect(screen.getByRole("cell", { name: "12.5" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "10.0" })).toBeVisible();
    expect(screen.getByText("No sessions yet.")).toBeVisible();
  });

  it("TC-TRN-011-04 Previous week and Next week ask the ERP for the neighbouring week", async () => {
    request.mockResolvedValue({ data: progress() });
    show();
    await screen.findByText(/Overall/);
    await userEvent.click(
      screen.getByRole("button", { name: "Previous week" }),
    );
    await waitFor(() =>
      expect(request.mock.calls.at(-1)?.[1].params.weekOf).toBe("2026-12-07"),
    );
    await userEvent.click(screen.getByRole("button", { name: "Next week" }));
    await waitFor(() =>
      expect(request.mock.calls.at(-1)?.[1].params.weekOf).toBe("2026-12-21"),
    );
  });

  it("TC-TRN-011-05 an earlier plan opens its own progress and Back to the current plan returns", async () => {
    request.mockResolvedValue({ data: progress() });
    show();
    expect(await screen.findByText("80% completed")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "View progress for Old plan" }),
    );
    await waitFor(() =>
      expect(request.mock.calls.at(-1)?.[1].params).toMatchObject({
        plan: "WP-0",
        weekOf: "2026-10-05",
      }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Back to the current plan" }),
    );
    await waitFor(() =>
      expect(request.mock.calls.at(-1)?.[1].params).toEqual({
        patient: "FX-1",
      }),
    );
  });

  it("TC-TRN-011-06 a patient with no plan and nothing planned shows 'No progress to show yet.'; a failed load offers Try again", async () => {
    request.mockResolvedValue({
      data: progress({
        plan: null,
        weight: [],
        pastPlans: [],
        grid: { start: "2026-12-14", end: "2026-12-20", days, rows: [] },
      }),
    });
    show();
    expect(await screen.findByText("No progress to show yet.")).toBeVisible();
    cleanup();
    request.mockRejectedValue(
      new AppError({ kind: "server", code: "x", status: 500 }),
    );
    show();
    expect(await screen.findByText("We couldn't load progress.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});
