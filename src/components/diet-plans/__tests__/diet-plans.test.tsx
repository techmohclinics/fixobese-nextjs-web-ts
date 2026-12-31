import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import DietPlansList from "@/components/diet-plans/diet-plans-list";
import DietPlanScreen from "@/components/diet-plans/diet-plan-screen";
import { dayWarning } from "@/lib/diet-plans/types";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const row = (id: string, name: string, over: object = {}) => ({
  patientId: id,
  patientName: name,
  status: "PUBLISHED",
  hasDraft: false,
  lastPublished: "2026-12-10T09:30:00.000Z",
  plannedCalories: 1760,
  targetCalories: 1800,
  ...over,
});
const list = (rows: object[], over: object = {}) => ({
  data: { page: 1, pageSize: 20, total: rows.length, rows, ...over },
});

describe("DIE-018 diet plans list", () => {
  it("TC-DIE-018-01 shows name and ID, a status badge, last published and planned against target calories", async () => {
    request.mockResolvedValue(
      list([
        row("FXO-1", "Asha Patel"),
        row("FXO-2", "Ravi Kumar", {
          status: "NOT_SET",
          lastPublished: null,
          plannedCalories: null,
          targetCalories: 1800,
        }),
        row("FXO-3", "Meera Shah", {
          status: "DRAFT",
          lastPublished: null,
          plannedCalories: 1500,
          targetCalories: null,
        }),
        row("FXO-4", "Dev Rao", {
          plannedCalories: null,
          targetCalories: null,
          hasDraft: true,
        }),
      ]),
    );
    renderWithProviders(<DietPlansList />);
    expect(await screen.findByText("1,760 / 1,800 kcal")).toBeInTheDocument();
    expect(screen.getByText("— / 1,800 kcal")).toBeInTheDocument();
    expect(screen.getByText("1,500 kcal")).toBeInTheDocument();
    expect(screen.getByText("FXO-1")).toBeInTheDocument();
    expect(screen.getAllByText("Not set").length).toBeGreaterThan(1);
    expect(screen.getAllByText("Draft").length).toBeGreaterThan(0);
    // A published plan with a newer draft waiting says so.
    expect(screen.getByText("Draft waiting")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("TC-DIE-018-02 Open goes to the patient's plan", async () => {
    request.mockResolvedValue(list([row("FXO-1", "Asha Patel")]));
    renderWithProviders(<DietPlansList />);
    const open = await screen.findByRole("link", {
      name: "Open the diet plan of Asha Patel",
    });
    expect(open).toHaveAttribute("href", "/diet-plans/FXO-1");
  });

  it("TC-DIE-018-03 a status chip and the search box both go to the ERP together and restart at page 1", async () => {
    request.mockResolvedValue(list([row("FXO-1", "Asha Patel")]));
    renderWithProviders(<DietPlansList />);
    await screen.findByText("Asha Patel");
    await userEvent.click(screen.getByRole("radio", { name: "Draft" }));
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search patients" }),
      "asha",
    );
    await waitFor(() =>
      expect(request).toHaveBeenLastCalledWith(
        "/api/diet-plans",
        expect.objectContaining({
          params: { status: "draft", page: 1, pageSize: 20, search: "asha" },
        }),
      ),
    );
  });

  it("TC-DIE-018-04 an empty list says so differently with and without a filter", async () => {
    request.mockResolvedValue(list([]));
    renderWithProviders(<DietPlansList />);
    expect(
      await screen.findByText("No patients with a dietitian consult yet."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Published" }));
    expect(
      await screen.findByText("No patients match these filters."),
    ).toBeInTheDocument();
  });

  it("TC-DIE-018-05 a failed load shows an error with Try again", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "network", code: "network_error" }),
    );
    renderWithProviders(<DietPlansList />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
  });
});

const item = (row: string, name: string, calories: number) => ({
  row,
  foodId: `F-${row}`,
  name,
  quantity: 1,
  measure: "plate",
  grams: 180,
  calories,
  protein: 6,
  carbs: 40,
  fat: 4,
  fibre: 3,
  note: null,
});
const meal = (
  key: string,
  name: string,
  items: object[],
  planned: number,
  target: number | null,
) => ({
  key,
  name,
  time: "08:00",
  target,
  planned,
  items,
});
const day = (d: string, calories: number) => ({
  day: d,
  totals: { calories, protein: 80, carbs: 200, fat: 50, fibre: 22 },
  meals: [
    meal("breakfast", "Breakfast", [item("r1", "Poha", 270)], 270, 450),
    meal("lunch", "Lunch", [], 0, 600),
  ],
});
const plan = (over: object = {}) => ({
  id: "P-2",
  version: 2,
  status: "Published",
  name: "1,800 kcal vegetarian",
  startDate: "2026-12-14",
  sameEveryDay: true,
  publishedAt: "2026-12-10T09:30:00.000Z",
  publishedBy: "Pooja Trivedi",
  savedAt: "2026-12-10T09:30:00.000Z",
  savedBy: "Pooja Trivedi",
  days: [day("all", 1500)],
  ...over,
});
const targets = {
  calories: 1800,
  protein: 100,
  carbs: 220,
  fat: 55,
  fibre: 30,
};
const builder = (over: object = {}) => ({
  hadConsult: true,
  targets,
  draft: null,
  published: plan(),
  versions: [
    {
      id: "P-2",
      version: 2,
      live: true,
      planName: null,
      publishedAt: "2026-12-10T09:30:00.000Z",
      publishedBy: "Pooja Trivedi",
      startDate: "2026-12-14",
    },
    {
      id: "P-1",
      version: 1,
      live: false,
      planName: null,
      publishedAt: "2026-11-20T09:30:00.000Z",
      publishedBy: null,
      startDate: "2026-11-21",
    },
  ],
  ...over,
});
const wire = (b: object, version?: object) =>
  request.mockImplementation(async (url: string) => {
    if (url.includes("/versions/")) {
      if (!version)
        throw new AppError({ kind: "not_found", code: "not_found" });
      return { data: version };
    }
    if (url === "/api/diet-plans") return list([row("FXO-1", "Asha Patel")]);
    return { data: b };
  });

describe("DIE-019 / DIE-020 diet plan view", () => {
  it("TC-DIE-019-01 the header shows the plan name, start date and status line, and today's targets with Edit targets", async () => {
    wire(builder());
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    expect(
      await screen.findByText("1,800 kcal vegetarian"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/14 Dec 2026/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Version 2 · published 10 Dec 2026/),
    ).toBeInTheDocument();
    expect(
      screen.getByText("1800 kcal · P 100 g · C 220 g · F 55 g · Fibre 30 g"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit targets" })).toHaveAttribute(
      "href",
      "/macro-targets?patient=FXO-1",
    );
    expect(
      await screen.findByText(/Asha Patel · what the patient sees/),
    ).toBeInTheDocument();
  });

  it("TC-DIE-019-02 no targets says so; a patient without a consult is blocked with the ERP's rule", async () => {
    wire(
      builder({
        targets: null,
        hadConsult: false,
        published: null,
        versions: [],
      }),
    );
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    expect(
      await screen.findByText("No macro targets saved yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Book a dietitian consult first — this patient uses the general RDA guide.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("No diet plan yet.")).toBeInTheDocument();
  });

  it("TC-DIE-020-01 each meal shows its time, planned against target, its foods with macros, and No items yet for an empty slot", async () => {
    wire(builder());
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    expect(await screen.findByText("270 of 450 Cal")).toBeInTheDocument();
    expect(screen.getByText("Poha · 1 plate")).toBeInTheDocument();
    expect(
      screen.getByText("270 Cal · P 6 g · C 40 g · F 4 g"),
    ).toBeInTheDocument();
    expect(screen.getByText("No items yet.")).toBeInTheDocument();
    expect(screen.getAllByText("at 08:00").length).toBe(2);
    expect(screen.getByText(/Day total: 1500 Cal/)).toBeInTheDocument();
  });

  it("TC-DIE-020-02 a day more than 10% from the calorie target warns with the amount; exactly 10% does not", async () => {
    wire(builder({ published: plan({ days: [day("all", 2200)] }) }));
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    expect(
      await screen.findByText("This day is 400 kcal over the target."),
    ).toBeInTheDocument();
    expect(dayWarning(1980, 1800)).toBeNull();
    expect(dayWarning(1620, 1800)).toBeNull();
    expect(dayWarning(1981, 1800)).toEqual({ way: "OVER", kcal: 181 });
    expect(dayWarning(1500, 1800)).toEqual({ way: "UNDER", kcal: 300 });
    expect(dayWarning(1500, null)).toBeNull();
  });

  it("TC-DIE-020-03 when days differ there is a tab per weekday and Tue shows Tuesday's meals", async () => {
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) =>
      d === "tue"
        ? {
            ...day(d, 1700),
            meals: [
              meal(
                "dinner",
                "Dinner Tuesday",
                [item("t1", "Dal", 300)],
                300,
                500,
              ),
            ],
          }
        : day(d, 1700),
    );
    wire(builder({ published: plan({ sameEveryDay: false, days }) }));
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    await screen.findByText("270 of 450 Cal");
    await userEvent.click(screen.getByRole("radio", { name: "Tue" }));
    expect(await screen.findByText("Dinner Tuesday")).toBeInTheDocument();
    expect(screen.getByText("Dal · 1 plate")).toBeInTheDocument();
  });

  it("TC-DIE-019-03 with a draft over a published plan the draft shows first and the switch shows the published one", async () => {
    const draft = plan({
      id: "D-1",
      version: null,
      status: "Draft",
      name: "Draft plan",
      publishedAt: null,
      publishedBy: null,
    });
    wire(builder({ draft }));
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    expect(await screen.findByText("Draft plan")).toBeInTheDocument();
    expect(screen.getByText(/Draft · saved 10 Dec 2026/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Published" }));
    expect(
      await screen.findByText("1,800 kcal vegetarian"),
    ).toBeInTheDocument();
  });

  it("TC-DIE-019-04 the versions list marks the live one and View opens an old version; a failure says so", async () => {
    wire(
      builder(),
      plan({ id: "P-1", version: 1, status: "Replaced", name: "Old plan" }),
    );
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    const live = (
      await screen.findByText(/Version 2 · starts 14 Dec 2026/)
    ).closest("li") as HTMLElement;
    expect(within(live).getByText("Live now")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "View version 1" }),
    );
    expect(await screen.findByText("Old plan")).toBeInTheDocument();
    expect(screen.getByText(/Version 1 · replaced/)).toBeInTheDocument();
    cleanup();
    wire(builder());
    renderWithProviders(<DietPlanScreen patientId="FXO-1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "View version 1" }),
    );
    expect(
      await screen.findByText("That version can't be loaded right now."),
    ).toBeInTheDocument();
  });

  it("TC-DIE-019-05 a patient outside the care shows the not-available message", async () => {
    request.mockImplementation(async (url: string) => {
      if (url === "/api/diet-plans") return list([]);
      throw new AppError({ kind: "not_found", code: "not_found" });
    });
    renderWithProviders(<DietPlanScreen patientId="FXO-9" />);
    expect(
      await screen.findByText("This patient is not available to you."),
    ).toBeInTheDocument();
  });
});
