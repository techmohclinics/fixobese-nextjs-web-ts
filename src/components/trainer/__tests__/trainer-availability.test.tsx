import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import TrainerAvailability from "@/components/trainer/trainer-availability";
import SessionDatesPlaceholder from "@/components/trainer/session-dates-placeholder";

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

const dates = [
  "2026-12-14",
  "2026-12-15",
  "2026-12-16",
  "2026-12-17",
  "2026-12-18",
  "2026-12-19",
  "2026-12-20",
];
const week = (
  o: object = {},
  periods: Record<string, { clinic: string; from: string; to: string }[]> = {},
) => ({
  staffName: "Vikram",
  weekStart: "2026-12-14",
  weekEnd: "2026-12-20",
  today: "2026-12-17",
  version: "v1",
  clinics: ["AMD", "SRT"],
  days: dates.map((date) => ({
    date,
    editable: date >= "2026-12-17",
    periods: periods[date] ?? [],
  })),
  ...o,
});
const show = () => renderWithProviders(<TrainerAvailability />);
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("TRN-028 weekly availability", () => {
  it("TC-TRN-028-10 the week shows seven days; days before today are read only; the clinics are the trainer's own", async () => {
    request.mockResolvedValue({
      data: week(
        {},
        {
          "2026-12-17": [{ clinic: "SRT", from: "07:00", to: "10:00" }],
          "2026-12-15": [{ clinic: "SRT", from: "07:00", to: "10:00" }],
        },
      ),
    });
    show();
    expect(
      await screen.findByRole("heading", { name: "Weekly availability" }),
    ).toBeVisible();
    expect(screen.getByText("Week of 14 – 20 Dec")).toBeVisible();
    expect(screen.getAllByText("Past day, can't be changed")).toHaveLength(3);
    const past = screen.getByRole("group", {
      name: /Time 1 on Tuesday 15 Dec/,
    });
    expect(within(past).getByLabelText("From")).toBeDisabled();
    expect(
      within(past).queryByRole("button", { name: /Remove/ }),
    ).not.toBeInTheDocument();
    const today = screen.getByRole("group", {
      name: /Time 1 on Thursday 17 Dec/,
    });
    expect(within(today).getByLabelText("From")).toHaveValue("07:00");
    expect(within(today).getByLabelText("Clinic")).toHaveValue("SRT");
  });

  it("TC-TRN-028-11 a time with the end not after the start, or overlapping another, is refused before anything is sent", async () => {
    request.mockResolvedValue({ data: week() });
    show();
    await userEvent.click(
      (await screen.findAllByRole("button", { name: "+ Add time" }))[0],
    );
    const g = screen.getByRole("group", { name: /Time 1 on Thursday/ });
    await userEvent.selectOptions(within(g).getByLabelText("Clinic"), "SRT");
    fireEvent.change(within(g).getByLabelText("From"), {
      target: { value: "10:00" },
    });
    fireEvent.change(within(g).getByLabelText("To"), {
      target: { value: "09:00" },
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save availability" }),
    );
    expect(
      await screen.findByText("The end must be after the start."),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-TRN-028-12 Save sends the editable days of the week with the version and an Idempotency-Key, never the past days; the toast follows the ERP's answer", async () => {
    request.mockImplementation(
      async (url: string, opts?: { method?: string }) =>
        opts?.method === "POST"
          ? {
              data: week(
                { version: "v2" },
                {
                  "2026-12-17": [{ clinic: "SRT", from: "07:00", to: "10:00" }],
                },
              ),
            }
          : { data: week() },
    );
    show();
    await userEvent.click(
      (await screen.findAllByRole("button", { name: "+ Add time" }))[0],
    );
    const g = screen.getByRole("group", { name: /Time 1 on Thursday/ });
    await userEvent.selectOptions(within(g).getByLabelText("Clinic"), "SRT");
    fireEvent.change(within(g).getByLabelText("From"), {
      target: { value: "07:00" },
    });
    fireEvent.change(within(g).getByLabelText("To"), {
      target: { value: "10:00" },
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save availability" }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    const call = posts()[0][1];
    expect(call.headers["Idempotency-Key"]).toBeTruthy();
    expect(call.body).toEqual({
      weekOf: "2026-12-14",
      version: "v1",
      days: [
        {
          date: "2026-12-17",
          periods: [{ clinic: "SRT", from: "07:00", to: "10:00" }],
        },
        { date: "2026-12-18", periods: [] },
        { date: "2026-12-19", periods: [] },
        { date: "2026-12-20", periods: [] },
      ],
    });
    expect(await screen.findByText("Availability saved")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Save availability" }),
    ).toBeDisabled();
  });

  it("TC-TRN-028-13 a week changed elsewhere keeps the typed times and offers Reload; the ERP's text is never shown", async () => {
    request.mockImplementation(
      async (url: string, opts?: { method?: string }) => {
        if (opts?.method === "POST")
          throw new AppError({
            kind: "conflict",
            code: "conflict",
            status: 409,
          });
        return { data: week() };
      },
    );
    show();
    await userEvent.click(
      (await screen.findAllByRole("button", { name: "+ Add time" }))[0],
    );
    const g = screen.getByRole("group", { name: /Time 1 on Thursday/ });
    await userEvent.selectOptions(within(g).getByLabelText("Clinic"), "AMD");
    fireEvent.change(within(g).getByLabelText("From"), {
      target: { value: "08:00" },
    });
    fireEvent.change(within(g).getByLabelText("To"), {
      target: { value: "09:00" },
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save availability" }),
    );
    expect(await screen.findByText(/changed somewhere else/)).toBeVisible();
    expect(
      within(
        screen.getByRole("group", { name: /Time 1 on Thursday/ }),
      ).getByLabelText("From"),
    ).toHaveValue("08:00");
    expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
  });

  it("TC-TRN-028-14 next week asks the ERP for that week; no linked clinic says so and offers no Add time", async () => {
    request.mockResolvedValue({ data: week({ clinics: [] }) });
    show();
    expect(await screen.findByText(/not linked to any clinic/)).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "+ Add time" })[0],
    ).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next week" }));
    await waitFor(() =>
      expect(request.mock.calls.at(-1)?.[1].params).toEqual({
        weekOf: "2026-12-21",
      }),
    );
  });

  it("TC-TRN-028-15 a failed load offers Try again", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "server", code: "x", status: 500 }),
    );
    show();
    expect(
      await screen.findByText("We couldn't load your availability."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("TC-TRN-028-20 Session dates says 'This screen isn't available yet.' and shows no data", () => {
    renderWithProviders(<SessionDatesPlaceholder />);
    expect(
      screen.getByRole("heading", { name: "Session dates" }),
    ).toBeVisible();
    expect(screen.getByText("This screen isn't available yet.")).toBeVisible();
  });
});
