import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import {
  mapActivityDay,
  mapActivitySummary,
  mapExerciseLog,
  mapWeekGrid,
} from "@/lib/patient/activity";
import ActivityDay from "@/components/patient/activity-day";
import ActivitySummary from "@/components/patient/activity-summary";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const summary = (over: object = {}) =>
  mapActivitySummary({
    today: "2026-12-17",
    status: "Active",
    days_left: 18,
    last_7_days: { done: 11, planned: 14, percent: 79, days: 7 },
    last_activity: "2026-12-17T03:12:44.210Z",
    plan: {
      plan: "P1",
      plan_name: "Strength foundation",
      start_date: "2026-12-07",
      end_date: "2027-01-03",
      week: 2,
      weeks: 4,
      completion: { percent: 78 },
    },
    ...over,
  });
const exercise = (name: string, over: object = {}) => ({
  slot: `plan:P1:2:3:${name}`,
  source: "Plan",
  exercise_name: name,
  body_part: "Legs",
  tracking: "Sets and reps",
  sets: 3,
  reps: 10,
  weight: null,
  duration: null,
  note: null,
  status: "Pending",
  scheduled: true,
  marking: null,
  ...over,
});
const marked = (log: string, by = "Trainer", sets = [3, 3]) => ({
  log,
  marked_at: "2026-12-16T03:12:44.210Z",
  marked_by: by,
  marked_by_name: "Rohan Mehta",
  ticked_at_gym: by === "Trainer",
  sets_done: sets[0],
  sets_total: sets[1],
});
const day = (
  date: string,
  trainer: object[],
  personal: object[] = [],
  over: object = {},
) =>
  mapActivityDay({
    date,
    summary: { done: 1, total: trainer.length, percent: 50 },
    day: {
      plan_name: "Strength foundation",
      rest_day: false,
      focus: "Lower body & core",
      trainer_exercises: trainer,
      personal_exercises: personal,
      ...over,
    },
  });

describe("ADM-081 Activity header", () => {
  it("TC-ADM-081-01 shows the plan line, the Active badge, days left, last 7 days and last activity", async () => {
    request.mockResolvedValue({ data: summary() });
    const { container } = renderWithProviders(
      <ActivitySummary onViewPlan={() => {}} patientId="FXO-1" />,
    );
    expect(
      await screen.findByText(
        "Strength foundation · 7 Dec 2026 – 3 Jan 2027 · Week 2 of 4",
      ),
    ).toBeVisible();
    expect(screen.getByText("Active")).toBeVisible();
    expect(screen.getByText("18 days left")).toBeVisible();
    expect(screen.getByText("79%")).toBeVisible();
    expect(screen.getByText("17 Dec 2026, 08:42")).toBeVisible();
    expect(screen.getByRole("button", { name: "View plan" })).toBeVisible();
    expect(
      await axe(container, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });

  it("TC-ADM-081-02 Ending soon, Finished and No plan show their badge; no figures show a dash", async () => {
    for (const [status, text] of [
      ["Ending soon", "Ending soon"],
      ["Finished", "Finished"],
      ["No plan", "No plan"],
    ] as const) {
      request.mockResolvedValue({
        data: summary({
          status,
          days_left: null,
          last_7_days: { done: 0, planned: 0, percent: null, days: 7 },
          last_activity: null,
          ...(status === "No plan" ? { plan: null } : {}),
        }),
      });
      renderWithProviders(<ActivitySummary patientId="FXO-1" />);
      expect(await screen.findByText(text)).toBeVisible();
      expect(screen.getAllByText("—").length).toBe(2);
      cleanup();
    }
  });

  it("TC-ADM-081-03 a failed read shows the error for this block with Try again", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    renderWithProviders(<ActivitySummary patientId="FXO-1" />);
    const retry = await screen.findByRole("button", { name: "Try again" });
    request.mockResolvedValue({ data: summary() });
    await userEvent.click(retry);
    expect(await screen.findByText("Active")).toBeVisible();
  });
});

describe("ADM-083 Day view, Week view and exercise log", () => {
  it("TC-ADM-083-01 the day opens on today with focus, summary and the trainer table; rows without a marking show Pending or Not done by date", async () => {
    request.mockImplementation(
      async (_p: string, o?: { params?: { date: string } }) => ({
        data: day(o!.params!.date, [
          exercise("Squat", { status: "Done", marking: marked("L1") }),
          exercise("Lunge", {
            status: o!.params!.date < "2026-12-17" ? "Not done" : "Pending",
          }),
        ]),
      }),
    );
    const { container } = renderWithProviders(
      <ActivityDay patientId="FXO-1" today="2026-12-17" />,
    );
    expect(
      await screen.findByText(/Lower body & core · 1 \/ 2 done \(50%\)/),
    ).toBeVisible();
    const squat = screen.getByText("Squat").closest("tr")!;
    expect(within(squat).getByText("Done", { selector: "span" })).toBeVisible();
    expect(within(squat).getByText("3 of 3 sets")).toBeVisible();
    expect(within(squat).getByText("Rohan Mehta")).toBeVisible();
    expect(screen.getByText("Lunge").closest("tr")).toHaveTextContent(
      "Pending",
    );
    expect(
      await axe(container, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
    await userEvent.click(screen.getByRole("button", { name: "Previous day" }));
    expect(await screen.findByText("Lunge")).toBeVisible();
    await waitFor(() =>
      expect(screen.getByText("Lunge").closest("tr")).toHaveTextContent(
        "Not done",
      ),
    );
    expect(request.mock.calls.at(-1)![1].params).toEqual({
      date: "2026-12-16",
    });
  });

  it("TC-ADM-083-02 a future date shows planned exercises with no status", async () => {
    request.mockImplementation(
      async (_p: string, o?: { params?: { date: string } }) => ({
        data: day(o!.params!.date, [exercise("Squat")]),
      }),
    );
    renderWithProviders(<ActivityDay patientId="FXO-1" today="2026-12-17" />);
    await screen.findByText("Squat");
    await userEvent.click(screen.getByRole("button", { name: "Next day" }));
    await waitFor(() =>
      expect(request.mock.calls.at(-1)![1].params.date).toBe("2026-12-18"),
    );
    const row = (await screen.findByText("Squat")).closest("tr")!;
    expect(within(row).queryByText("Pending")).toBeNull();
  });

  it("TC-ADM-083-03 a rest day says Rest day; no plan and nothing personal says Nothing planned for this day", async () => {
    request.mockResolvedValue({
      data: day("2026-12-17", [], [], { rest_day: true }),
    });
    renderWithProviders(<ActivityDay patientId="FXO-1" today="2026-12-17" />);
    expect(await screen.findByText("Rest day")).toBeVisible();
    cleanup();
    request.mockResolvedValue({
      data: day("2026-12-17", [], [], { plan_name: null, focus: null }),
    });
    renderWithProviders(<ActivityDay patientId="FXO-1" today="2026-12-17" />);
    expect(
      await screen.findByText("Nothing planned for this day"),
    ).toBeVisible();
  });

  it("TC-ADM-083-04 personal exercises sit under their own heading, labelled Set by patient, with no marking controls anywhere", async () => {
    request.mockResolvedValue({
      data: day(
        "2026-12-17",
        [exercise("Squat")],
        [exercise("Plank", { source: "Personal", slot: "personal:1" })],
      ),
    });
    renderWithProviders(<ActivityDay patientId="FXO-1" today="2026-12-17" />);
    expect(
      await screen.findByRole("heading", { name: /Personal workout plan/ }),
    ).toHaveTextContent("Set by patient");
    expect(screen.getByText("Plank")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /mark|undo|edit|add/i }),
    ).toBeNull();
  });

  it("TC-ADM-083-05 a marked row opens a read-only panel with target, sets, who and when, the gym tag, notes and history", async () => {
    request.mockImplementation(async (path: string) => {
      if (path.startsWith("/api/exercise-logs/"))
        return {
          data: mapExerciseLog({
            date: "2026-12-16",
            focus: "Lower body & core",
            week: 2,
            day: 3,
            exercise: exercise("Squat", {
              status: "Done",
              note: "Slow down",
              marking: marked("L1"),
            }),
            history: [
              {
                action: "marked",
                at: "2026-12-16T03:12:44.210Z",
                by_name: "Rohan Mehta",
                marked_by: "Trainer",
                replaced: false,
                sets_before: null,
                sets_after: [
                  { set: 1, done: true, extra: false, reps: 10, weight: 20 },
                  { set: 4, done: true, extra: true, reps: 8, weight: 20 },
                ],
              },
              {
                action: "undone",
                at: "2026-12-16T04:00:00.000Z",
                by_name: "Rohan Mehta",
                marked_by: "Trainer",
                replaced: false,
                sets_before: null,
                sets_after: null,
              },
            ],
          }),
        };
      return {
        data: day("2026-12-17", [
          exercise("Squat", { status: "Done", marking: marked("L1") }),
        ]),
      };
    });
    renderWithProviders(<ActivityDay patientId="FXO-1" today="2026-12-17" />);
    await userEvent.click(await screen.findByRole("button", { name: "Squat" }));
    const panel = await screen.findByRole("dialog", { name: "Exercise log" });
    expect(within(panel).getByText(/Ticked at the gym/)).toBeVisible();
    expect(within(panel).getByText(/Extra set/)).toBeVisible();
    expect(within(panel).getByText("Slow down")).toBeVisible();
    expect(
      within(panel).getByText(/Marked by Rohan Mehta, 16 Dec 2026, 08:42/),
    ).toBeVisible();
    expect(within(panel).getByText(/Undone by Rohan Mehta/)).toBeVisible();
    expect(
      within(panel).queryByRole("button", { name: /undo|edit|save/i }),
    ).toBeNull();
    expect(request.mock.calls.at(-1)![0]).toBe("/api/exercise-logs/L1");
  });

  it("TC-ADM-083-06 the Week toggle shows ticks, dashes, Rest and blanks with completion per day and for the week", async () => {
    const days = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ].map((w, i) => ({
      date: `2026-12-${14 + i}`,
      weekday: w,
      rest_day: i === 1,
      done: i === 0 ? 3 : 0,
      total: i === 1 ? 0 : 4,
      percent: i === 1 ? null : i === 0 ? 75 : 0,
      is_today: i === 2,
      is_future: i > 2,
    }));
    request.mockImplementation(async (path: string) =>
      path.endsWith("/week-grid")
        ? {
            data: mapWeekGrid({
              start: "2026-12-14",
              end: "2026-12-20",
              days,
              rows: [
                {
                  source: "Plan",
                  exercise: "Squat",
                  exercise_name: "Squat",
                  body_part: "Legs",
                  cells: [
                    "done",
                    "rest",
                    "pending",
                    "planned",
                    "not_done",
                    null,
                    null,
                  ],
                },
              ],
              week: { done: 4, total: 8, percent: 50 },
            }),
          }
        : { data: day("2026-12-17", [exercise("Squat")]) },
    );
    renderWithProviders(<ActivityDay patientId="FXO-1" today="2026-12-16" />);
    await screen.findByText("Squat");
    await userEvent.click(screen.getByRole("button", { name: "Week" }));
    expect(await screen.findByText("4 / 8 done (50%)")).toBeVisible();
    const row = screen.getByRole("row", { name: /Squat/ });
    expect(within(row).getByLabelText("Done")).toHaveTextContent("✓");
    expect(within(row).getByText("Rest")).toBeVisible();
    expect(within(row).getByLabelText("Not done")).toHaveTextContent("–");
    expect(
      screen.getByRole("columnheader", { name: /Mon.*75%/ }),
    ).toBeVisible();
    expect(request.mock.calls.at(-1)![1].params).toEqual({
      date: "2026-12-16",
    });
  });

  it("TC-ADM-083-07 a failed day read shows the error with Try again", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    renderWithProviders(<ActivityDay patientId="FXO-1" today="2026-12-17" />);
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});
