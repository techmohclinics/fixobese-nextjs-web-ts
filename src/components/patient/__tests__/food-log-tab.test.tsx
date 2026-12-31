import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import FoodLogTab from "@/components/patient/food-log-tab";
import { mapFoodDay } from "@/lib/patient/food-log";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  custom = [];
  plan = null;
  cleanup();
  vi.clearAllMocks();
});

const v = (calories: number, p = 0, c = 0, f = 0, fi = 0) => ({
  calories,
  protein: p,
  carbs: c,
  fat: f,
  fibre: fi,
});
const chips = (s: string | null) => ({
  calories: s,
  protein: s,
  carbs: s,
  fat: s,
  fibre: s,
});
const erpDay = (over: object = {}) => ({
  date: "2026-12-16",
  totals: v(1240, 60, 150, 40, 18),
  targets: v(1800, 90, 200, 60, 25),
  kcal_left: 560,
  percent: 69,
  chips: chips("In progress"),
  meals: [
    {
      key: "breakfast",
      meal_name: "Breakfast",
      eaten: 300,
      target: 450,
      items: [
        {
          id: "E1",
          food_name: "Idli",
          quantity: 2,
          measure: "piece",
          calories: 120,
          logged_via: "Search",
        },
      ],
    },
    { key: "lunch", meal_name: "Lunch", eaten: 0, target: 600, items: [] },
  ],
  ...over,
});
const erpWeek = (over: object = {}) => ({
  daysLogged: 5,
  averages: v(1500, 70, 160, 50, 20),
  averageTargets: v(1800, 90, 200, 60, 25),
  mealsOverTarget: 3,
  loggedFromPlan: "18 of 28 planned meals",
  ...over,
});
let custom: object[] = [];
let plan: object | null = null;
const serve = (
  day: object,
  loggedDays = ["2026-12-14", "2026-12-16"],
  week = erpWeek(),
) =>
  request.mockImplementation(async (path: string) => {
    if (path.includes("/diet-plan"))
      return { data: plan ?? { published: null, targets: null, versions: [] } };
    if (path.includes("/custom-foods")) return { data: { foods: custom } };
    if (path.includes("/food-log/week")) return { data: week };
    const date = /date=([\d-]+)/.exec(path)?.[1];
    return {
      data: {
        day: mapFoodDay({ ...day, ...(date ? { date } : {}) }),
        loggedDays,
      },
    };
  });
const open = () =>
  renderWithProviders(<FoodLogTab patientId="FXO-1" today="2026-12-16" />);

describe("ADM-128/129 food log tab", () => {
  it("TC-ADM-128-01 opens on today with dots on logged days and the future greyed out", async () => {
    serve(erpDay());
    open();
    const strip = await screen.findByRole("list", { name: "Days of the week" });
    expect(within(strip).getAllByRole("button")).toHaveLength(7);
    expect(within(strip).getAllByTestId("logged-dot")).toHaveLength(2);
    expect(
      within(strip).getByRole("button", { name: "16 Dec" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(strip).getByRole("button", { name: "17 Dec" }),
    ).toBeDisabled();
    expect(request.mock.calls[0][0]).toBe("/api/patients/FXO-1/food-log");
  });

  it("TC-ADM-128-02 totals show eaten / target, kcal left and percent, and each macro", async () => {
    serve(erpDay());
    open();
    expect(await screen.findByText("1,240 / 1,800 kcal")).toBeVisible();
    expect(screen.getByText("560 kcal left · 69%")).toBeVisible();
    expect(screen.getByText("60 / 90 g")).toBeVisible();
    expect(screen.getByText("18 / 25 g")).toBeVisible();
  });

  it("TC-ADM-128-03 over target shows 0 kcal left and the real percent", async () => {
    serve(
      erpDay({
        totals: v(2016),
        kcal_left: 0,
        percent: 112,
        chips: chips("Over"),
      }),
    );
    open();
    expect(await screen.findByText("0 kcal left · 112%")).toBeVisible();
    expect(screen.getAllByText("Over").length).toBeGreaterThan(0);
  });

  it("TC-ADM-128-04 chips: In progress today, Met/Under/Over on a past day", async () => {
    serve(erpDay());
    open();
    expect((await screen.findAllByText("In progress")).length).toBe(5);
    cleanup();
    serve(
      erpDay({ chips: { ...chips("Met"), fat: "Under", protein: "Over" } }),
    );
    open();
    expect((await screen.findAllByText("Met")).length).toBe(3);
    expect(screen.getByText("Under")).toBeVisible();
    expect(screen.getByText("Over")).toBeVisible();
  });

  it("TC-ADM-128-05 with no targets, eaten values show 'No target set' and no chip or percent", async () => {
    serve(
      erpDay({ targets: null, kcal_left: null, percent: null, chips: null }),
    );
    open();
    expect(
      await screen.findByText("1,240 kcal eaten ·", { exact: false }),
    ).toBeVisible();
    expect(screen.getByText("No target set")).toBeVisible();
    expect(screen.queryByText("In progress")).toBeNull();
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it("TC-ADM-128-06 choosing another day asks for that date", async () => {
    serve(erpDay());
    open();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "15 Dec" }));
    await screen.findByRole("button", { name: "15 Dec", pressed: true });
    expect(request.mock.calls.at(-1)?.[0]).toContain("?date=2026-12-15");
  });

  it("TC-ADM-128-08 a failed read shows the error with Try again, not zeros", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    open();
    expect(
      await screen.findByText("The food log can't be loaded right now."),
    ).toBeVisible();
    serve(erpDay());
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByText("1,240 / 1,800 kcal")).toBeVisible();
  });

  it("TC-ADM-129-01 meals show items with quantity and Cal, and each meal's eaten / target", async () => {
    serve(erpDay());
    open();
    expect(await screen.findByText("Breakfast")).toBeVisible();
    expect(screen.getByText("300 / 450 kcal")).toBeVisible();
    expect(screen.getByText("120 Cal")).toBeVisible();
    expect(screen.getByText("Nothing logged")).toBeVisible();
  });

  it("TC-ADM-129-02 a day with no food says so", async () => {
    serve(
      erpDay({
        meals: [
          {
            key: "b",
            meal_name: "Breakfast",
            eaten: 0,
            target: null,
            items: [],
          },
        ],
      }),
    );
    open();
    expect(await screen.findByText("No food logged on 16 Dec.")).toBeVisible();
  });

  it("TC-ADM-130-01 the week summary shows days logged, averages against targets, meals over and the plan text", async () => {
    serve(erpDay());
    open();
    expect(await screen.findByText("5 of 7 days")).toBeVisible();
    expect(screen.getByText("1,500 kcal vs 1,800 kcal")).toBeVisible();
    expect(screen.getByText("70 g vs 90 g")).toBeVisible();
    expect(screen.getByText("3")).toBeVisible();
    expect(screen.getByText("18 of 28 planned meals")).toBeVisible();
    expect(
      request.mock.calls.some((c) =>
        String(c[0]).endsWith("/food-log/week?date=2026-12-14"),
      ),
    ).toBe(true);
  });

  it("TC-ADM-130-05 an empty week says 0 of 7 days and '-' with no NaN; no plan says 'No diet plan yet'", async () => {
    serve(
      erpDay(),
      [],
      erpWeek({
        daysLogged: 0,
        averages: null,
        averageTargets: null,
        mealsOverTarget: 0,
        loggedFromPlan: null,
      }),
    );
    open();
    expect(await screen.findByText("0 of 7 days")).toBeVisible();
    expect(screen.getAllByText("-").length).toBe(6);
    expect(screen.getAllByText("No diet plan yet").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/NaN|undefined/);
  });

  it("TC-ADM-130-06 moving to the next week asks for that week again; the same week does not", async () => {
    serve(erpDay());
    open();
    const u = userEvent.setup();
    await screen.findByText("5 of 7 days");
    const weekCalls = () =>
      request.mock.calls.filter((c) => String(c[0]).includes("/food-log/week"))
        .length;
    await u.click(screen.getByRole("button", { name: "15 Dec" }));
    await screen.findByRole("button", { name: "15 Dec", pressed: true });
    expect(weekCalls()).toBe(1);
    await u.click(screen.getByRole("button", { name: "Previous week" }));
    await screen.findByRole("button", { name: "13 Dec", pressed: true });
    await waitFor(() => expect(weekCalls()).toBe(2));
  });

  it("TC-ADM-130-08 a failed week read shows its own error and Try again without hiding the day", async () => {
    serve(erpDay());
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string) => {
      if (String(path).includes("/food-log/week"))
        throw new AppError({ kind: "server", status: 500 });
      return base(path);
    });
    open();
    expect(
      await screen.findByText("The week summary can't be loaded right now."),
    ).toBeVisible();
    expect(screen.getByText("1,240 / 1,800 kcal")).toBeVisible();
  });

  const food = (over: object = {}) => ({
    id: "C1",
    name: "Grandma's khichdi",
    quantity: 1,
    measure: "bowl",
    calories: 350,
    protein: 12,
    carbs: 50,
    fat: 8,
    fibre: 5,
    flagged: false,
    timesUsed: 4,
    addedOn: "2026-12-14T04:52:31.123Z",
    ...over,
  });

  it("TC-ADM-132-01 custom foods list name, portion, Cal, macros, date added and times used, read only", async () => {
    custom = [
      food(),
      food({ id: "C2", name: "Sweet box", calories: 2001, flagged: true }),
    ];
    serve(erpDay());
    open();
    const table = await screen.findByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual([
      "Food name",
      "Quantity and measure",
      "Cal",
      "Macros",
      "Date added",
      "Times used",
    ]);
    const row = within(table).getByText("Grandma's khichdi").closest("tr")!;
    expect(row).toHaveTextContent("1 bowl");
    expect(row).toHaveTextContent("350");
    expect(row).toHaveTextContent("P 12 g · C 50 g · F 8 g · Fibre 5 g");
    expect(row).toHaveTextContent("14 Dec 2026");
    expect(within(table).queryAllByRole("button")).toHaveLength(0);
  });

  it("TC-ADM-132-02 only a flagged food shows 'Check values'", async () => {
    custom = [
      food(),
      food({ id: "C2", name: "Sweet box", calories: 2001, flagged: true }),
    ];
    serve(erpDay());
    open();
    const flagged = await screen.findByText("Check values");
    expect(flagged.closest("tr")).toHaveTextContent("Sweet box");
    expect(screen.getAllByText("Check values")).toHaveLength(1);
  });

  it("TC-ADM-132-03 no custom foods says so", async () => {
    serve(erpDay());
    open();
    expect(await screen.findByText("No custom foods yet.")).toBeVisible();
  });

  it("TC-ADM-132-05 a name with markup is shown as plain text", async () => {
    custom = [food({ name: "<script>alert(1)</script>" })];
    serve(erpDay());
    open();
    expect(await screen.findByText("<script>alert(1)</script>")).toBeVisible();
    expect(document.querySelector("script")).toBeNull();
  });

  const dietView = (over: object = {}) => ({
    published: {
      version: 2,
      name: null,
      startDate: "2026-12-10",
      publishedAt: "2026-12-09T08:00:00.000Z",
      publishedBy: "Dr Meera Shah",
      sameEveryDay: false,
      days: [
        {
          day: "mon",
          totals: v(1800),
          meals: [
            {
              key: "breakfast",
              name: "Breakfast",
              time: "08:00",
              target: 324,
              items: [
                {
                  row: "R1",
                  name: "Poha with peanuts",
                  quantity: 1,
                  measure: "plate",
                  calories: 280,
                  note: null,
                },
              ],
            },
          ],
        },
        {
          day: "tue",
          totals: v(1700),
          meals: [
            {
              key: "breakfast",
              name: "Breakfast",
              time: "08:30",
              target: 324,
              items: [],
            },
          ],
        },
      ],
    },
    targets: v(1800, 90, 200, 60, 25),
    versions: [
      {
        id: "V2",
        version: 2,
        live: true,
        publishedAt: "2026-12-09T08:00:00.000Z",
        publishedBy: "Dr Meera Shah",
        startDate: "2026-12-10",
      },
      {
        id: "V1",
        version: 1,
        live: false,
        publishedAt: "2026-11-01T08:00:00.000Z",
        publishedBy: "Dr Meera Shah",
        startDate: "2026-11-02",
      },
    ],
    ...over,
  });

  it("TC-ADM-131-01 a published plan shows the link; opening it shows set by, status, versions, targets and meals", async () => {
    plan = dietView();
    serve(erpDay());
    open();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", {
        name: "Diet plan · set by Dr Meera Shah on 09 Dec 2026",
      }),
    );
    expect(screen.getByText("Published · version 2")).toBeVisible();
    expect(
      screen.getByText("Version 1 · 01 Nov 2026 · Dr Meera Shah"),
    ).toBeVisible();
    expect(screen.getByText("Live now")).toBeVisible();
    expect(screen.getByText(/Calories 1800 kcal · Protein 90 g/)).toBeVisible();
    expect(screen.getAllByText("Breakfast").length).toBe(2);
    expect(screen.getByText("· 8:00 AM", { exact: false })).toBeVisible();
    expect(screen.getByText("Target 324 Cal")).toBeVisible();
    expect(
      screen.getByText("Poha with peanuts · 1 plate · 280 Cal"),
    ).toBeVisible();
  });

  it("TC-ADM-131-02 the weekday buttons switch the day; no edit, publish or target controls exist", async () => {
    plan = dietView();
    serve(erpDay());
    open();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: /Diet plan · set by/ }),
    );
    await u.click(screen.getByRole("button", { name: "Tue" }));
    expect(screen.getByText("Nothing planned")).toBeVisible();
    expect(screen.getByText("8:30 AM", { exact: false })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /edit|publish|save/i }),
    ).toBeNull();
  });

  it("TC-ADM-131-04 with no published plan the panel says 'No diet plan yet'", async () => {
    serve(erpDay());
    open();
    await screen.findByText("5 of 7 days");
    expect(screen.getAllByText("No diet plan yet").length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: /Diet plan · set by/ }),
    ).toBeNull();
  });
});

describe("ADM-134 food log is read only and shows nothing outside the user's clinics", () => {
  it("TC-ADM-134-06 the tab offers only day navigation and Try again: no add, edit, delete, target or plan control", async () => {
    serve(erpDay());
    open();
    await screen.findByText("1,240 / 1,800 kcal");
    const names = screen
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label") ?? b.textContent ?? "");
    expect(names.join("|")).not.toMatch(
      /add|edit|delete|remove|save|log (a )?meal|set target|publish/i,
    );
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("TC-ADM-134-07 a patient outside the user's clinics shows no meals, totals or patient id", async () => {
    request.mockImplementation(async () => {
      throw new AppError({ kind: "not_found", status: 404 });
    });
    open();
    await screen.findAllByRole("alert");
    expect(screen.queryByText(/kcal/)).toBeNull();
    expect(document.body.textContent).not.toContain("FXO-1");
  });
});
