import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import PlanPanel from "@/components/patient/plan-panel";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const summary = (id: string, over: object = {}) => ({
  id,
  name: `Plan ${id}`,
  status: "Published",
  startDate: "2020-01-01",
  endDate: "2099-12-31",
  weeks: 4,
  trainer: "Rohan Mehta",
  publishedOn: "2019-12-30T06:15:20.412Z",
  endedOn: null,
  ...over,
});
const day = (n: number, over: object = {}) => ({
  day: n,
  date: "2020-01-0" + n,
  weekday: [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ][n - 1],
  focus: null,
  rest: false,
  exercises: [],
  ...over,
});
const detail = (id: string) => ({
  ...summary(id),
  createdBy: "Rohan Mehta",
  weekList: [
    {
      week: 1,
      start: "2020-10-20",
      end: "2020-10-26",
      days: [
        day(1, {
          focus: "Upper body",
          exercises: [
            {
              name: "Push-up",
              bodyPart: "Chest",
              sets: 3,
              reps: 10,
              weight: 5,
              duration: null,
              note: "Slow down",
            },
          ],
        }),
        day(2, { rest: true }),
        day(3),
        day(4),
        day(5),
        day(6),
        day(7),
      ],
    },
    {
      week: 2,
      start: "2020-10-27",
      end: "2020-11-02",
      days: [
        day(1, { focus: "Legs" }),
        day(2),
        day(3),
        day(4),
        day(5),
        day(6),
        day(7),
      ],
    },
  ],
});
const serve = (plans: object[], personal?: object) =>
  request.mockImplementation(async (path: string) => {
    if (path.includes("/workout-plans/"))
      return { data: detail(decodeURIComponent(path.split("/").pop()!)) };
    if (path.endsWith("/past-plans"))
      return {
        data: {
          plans: [
            { id: "P1", percent: 83 },
            { id: "PX", percent: null },
          ],
        },
      };
    if (path.endsWith("/workout-plans")) return { data: { plans } };
    return { data: personal };
  });

describe("ADM-084 trainer plan view", () => {
  it("TC-ADM-084-01 (axe, no violations) the plan in force opens with details, week tabs with date ranges, days with focus and counts", async () => {
    serve([
      summary("P2"),
      summary("P1", { startDate: "2019-01-01", endDate: "2019-01-28" }),
    ]);
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    expect(
      await screen.findByRole("heading", { name: "Plan P2" }),
    ).toBeVisible();
    expect(screen.getAllByText("Rohan Mehta", { selector: "dd" })).toHaveLength(
      2,
    );
    expect(screen.getByText("4 weeks")).toBeVisible();
    expect(screen.getByText("Week 1 · 20 – 26 Oct")).toBeVisible();
    expect(screen.getByText(/Upper body · 1 exercises/)).toBeVisible();
    expect(screen.getByText(/Rest day/)).toBeVisible();
    await userEvent.setup().click(screen.getByRole("tab", { name: "W2" }));
    expect(screen.getByText("Week 2 · 27 Oct – 2 Nov")).toBeVisible();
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

  it("TC-ADM-084-02 a day expands to its exercises with body part, target and note", async () => {
    serve([summary("P2")]);
    const u = userEvent.setup();
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    const row = (await screen.findByText(/Upper body · 1 exercises/)).closest(
      "details",
    )!;
    await u.click(within(row).getByText(/Upper body/));
    expect(row).toHaveTextContent("Push-up · Chest · 3 sets × 10 reps · 5 kg");
    expect(row).toHaveTextContent("Slow down");
  });

  it("TC-ADM-084-03 other plans are listed with dates and trainer, and open read-only; there is no Edit plan", async () => {
    serve([
      summary("P2"),
      summary("P1", { startDate: "2019-01-01", endDate: "2019-01-28" }),
    ]);
    const u = userEvent.setup();
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    await screen.findByRole("heading", { name: "Plan P2" });
    expect(screen.getByText(/Plan P1/).closest("li")).toHaveTextContent(
      "Finished",
    );
    await u.click(screen.getByRole("button", { name: "View plan Plan P1" }));
    expect(
      await screen.findByRole("heading", { name: "Plan P1" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /edit plan/i })).toBeNull();
    expect(
      request.mock.calls.some((c) =>
        String(c[0]).endsWith("/workout-plans/P1"),
      ),
    ).toBe(true);
  });

  it("TC-ADM-084-07 no plan says so, and a failed read shows the error with Try again", async () => {
    serve([]);
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    expect(await screen.findByText("No exercise plan yet")).toBeVisible();
    cleanup();
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});

describe("ADM-084 personal plan view", () => {
  const item = (
    id: string,
    name: string,
    days: number[],
    over: object = {},
  ) => ({
    id,
    name,
    bodyPart: "Legs",
    sets: null,
    reps: null,
    weight: null,
    duration: 30,
    note: "After dinner",
    days,
    dayNames: days.map((d) => ["Monday", "Tuesday", "Wednesday"][d - 1]),
    addedOn: "2026-12-01T13:40:11.020Z",
    changedOn: "2026-12-10T03:42:03.551Z",
    ...over,
  });
  const open = async (personal: object) => {
    serve([], personal);
    const u = userEvent.setup();
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    await u.click(await screen.findByRole("tab", { name: "Personal plan" }));
    return u;
  };

  it("TC-ADM-084-05 (axe, no violations) rows show days, target, note and dates; the day chips filter; there is no add or edit control", async () => {
    const u = await open({
      enabled: true,
      exercises: [item("1", "Brisk walk", [1, 3]), item("2", "Cycling", [2])],
      removed: [],
    });
    const walk = (await screen.findByText("Brisk walk")).closest("li")!;
    expect(walk).toHaveTextContent("Monday, Wednesday");
    expect(walk).toHaveTextContent("30 min");
    expect(walk).toHaveTextContent("After dinner");
    expect(walk).toHaveTextContent("Added on 1 Dec 2026");
    expect(walk).toHaveTextContent("Last changed on 10 Dec 2026");
    await u.click(screen.getByRole("button", { name: "Tue" }));
    expect(screen.queryByText("Brisk walk")).toBeNull();
    expect(screen.getByText("Cycling")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "All days" }));
    expect(screen.getByText("Brisk walk")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /add|edit|delete|remove/i }),
    ).toBeNull();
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

  it("TC-ADM-084-06 removed exercises are listed under Removed by patient with the removal date", async () => {
    await open({
      enabled: true,
      exercises: [],
      removed: [
        item("3", "Skipping", [1], { removedOn: "2026-12-12T05:00:00.000Z" }),
      ],
    });
    expect(await screen.findByText("Removed by patient")).toBeVisible();
    expect(screen.getByText("Skipping").closest("li")).toHaveTextContent(
      "Removed on 12 Dec 2026",
    );
  });

  it("TC-ADM-084-08 nothing added shows the empty text; the switch being off adds a note", async () => {
    await open({ enabled: false, exercises: [], removed: [] });
    expect(
      await screen.findByText(
        "The patient has not added any exercises of their own.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "switched off in Activity settings",
    );
  });
});

describe("ADM-084 past plans completion (guide v4)", () => {
  it("TC-ADM-084-10 an ended plan in the list shows its completion percent; a failed past-plans read changes nothing else", async () => {
    serve([
      summary("P2"),
      summary("P1", { startDate: "2019-01-01", endDate: "2019-01-28" }),
    ]);
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    expect(await screen.findByText(/83% completed/)).toBeVisible();
    cleanup();
    request.mockImplementation(async (path: string) => {
      if (path.endsWith("/past-plans"))
        throw new AppError({ kind: "server", status: 500 });
      if (path.includes("/workout-plans/"))
        return { data: detail(decodeURIComponent(path.split("/").pop()!)) };
      return {
        data: {
          plans: [
            summary("P2"),
            summary("P1", { startDate: "2019-01-01", endDate: "2019-01-28" }),
          ],
        },
      };
    });
    renderWithProviders(<PlanPanel patientId="FXO-1" />);
    expect(await screen.findByText("Plan P1")).toBeVisible();
    expect(screen.queryByText(/% completed/)).toBeNull();
  });
});

describe("FRD 4.12 Past plans table (Endocrinologist)", () => {
  it("TC-END-011-30 with the Plan view fixed, ended plans are a table of plan, dates, trainer and completion; a running plan, a draft and an upcoming plan are not in it; Open shows that plan", async () => {
    serve([
      summary("P2"),
      summary("P1", { startDate: "2019-01-01", endDate: "2019-01-28" }),
      summary("D1", { status: "Draft", endDate: "2019-02-28" }),
      summary("Q1", { startDate: "2098-01-01" }),
    ]);
    renderWithProviders(<PlanPanel fixedView="trainer" patientId="FXO-1" />);
    const table = await screen.findByRole("table");
    expect(screen.getByRole("heading", { name: "Past plans" })).toBeVisible();
    for (const h of ["Plan", "Dates", "Trainer", "Completion"])
      expect(
        within(table).getByRole("columnheader", { name: h }),
      ).toBeVisible();
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("Plan P1");
    expect(rows[0]).toHaveTextContent("Rohan Mehta");
    expect(rows[0]).toHaveTextContent("83%");
    await userEvent.click(
      within(rows[0]).getByRole("button", { name: /Plan P1/ }),
    );
    // P1 is now the plan shown in full, so it leaves the table.
    expect(await screen.findByText("No past plans yet.")).toBeVisible();
  });

  it("TC-END-011-31 with no ended plan the table says there are no past plans", async () => {
    serve([summary("P2")]);
    renderWithProviders(<PlanPanel fixedView="trainer" patientId="FXO-1" />);
    expect(await screen.findByText("No past plans yet.")).toBeVisible();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
