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
import type { SaveBody } from "@/lib/diet-plans/edit";
import DietPlanScreen from "@/components/diet-plans/diet-plan-screen";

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

const item = (
  row: string,
  name: string,
  calories: number,
  over: object = {},
) => ({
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
  ...over,
});
const meal = (
  key: string,
  name: string,
  items: object[],
  target: number | null,
  time = "08:00",
) => ({
  key,
  name,
  time,
  target,
  planned: 0,
  items,
});
const day = (
  d: string,
  calories: number,
  breakfast: object[] = [item("r1", "Poha", 270)],
) => ({
  day: d,
  totals: { calories, protein: 80, carbs: 200, fat: 50, fibre: 22 },
  meals: [
    meal("breakfast", "Breakfast", breakfast, 450),
    meal("lunch", "Lunch", [item("r2", "Dal", 300)], 600, "13:00"),
  ],
});
const plan = (over: object = {}) => ({
  id: "P-2",
  version: 2,
  status: "Published",
  name: "Veg plan",
  startDate: "2099-01-01",
  sameEveryDay: true,
  publishedAt: "2026-12-10T09:30:00.000Z",
  publishedBy: "Pooja Trivedi",
  savedAt: "2026-12-10T09:30:00.000Z",
  savedBy: "Pooja Trivedi",
  days: [day("all", 570)],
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
  versions: [],
  ...over,
});
const savedDraft = builder({
  draft: plan({
    id: "D-1",
    version: null,
    status: "Draft",
    name: "Saved draft",
    publishedAt: null,
    publishedBy: null,
  }),
});

type Opts = { b?: object; save?: () => unknown };
const wire = ({ b = builder(), save }: Opts = {}) =>
  request.mockImplementation(
    async (
      url: string,
      opts?: { method?: string; params?: Record<string, unknown> },
    ) => {
      if (url === "/api/diet-plans")
        return {
          data: { rows: [{ patientId: "FXO-1", patientName: "Asha Patel" }] },
        };
      if (url.endsWith("/draft") && opts?.method === "POST") {
        if (save) return save();
        return { data: savedDraft };
      }
      if (url === "/api/diet-plan-slots")
        return {
          data: [
            {
              key: "breakfast",
              name: "Breakfast",
              defaultTime: "08:00",
              calorieShare: 25,
            },
            {
              key: "lunch",
              name: "Lunch",
              defaultTime: "13:30",
              calorieShare: 100 / 3,
            },
          ],
        };
      if (url === "/api/foods/search")
        return {
          data: [
            {
              id: "F9",
              name: "Upma",
              measure: "bowl",
              grams: 200,
              calories: 210,
              foodType: "veg",
            },
          ],
        };
      if (url === "/api/foods/F9")
        return {
          data: {
            id: "F9",
            name: "Upma",
            defaultMeasure: "bowl",
            portions: [
              { measure: "bowl", grams: 200 },
              { measure: "grams", grams: 1 },
            ],
          },
        };
      if (url.startsWith("/api/foods/F-"))
        return {
          data: {
            id: url.split("/").pop(),
            name: "Poha",
            defaultMeasure: "plate",
            portions: [
              { measure: "plate", grams: 180 },
              { measure: "cup", grams: 120 },
            ],
          },
        };
      if (url === "/api/foods/portion") {
        const q = opts?.params as { quantity: number };
        return {
          data: {
            foodId: "F9",
            name: "Upma",
            quantity: q.quantity,
            measure: String(opts?.params?.measure),
            grams: 200,
            calories: Math.round(210 * q.quantity),
            protein: 5,
            carbs: 30,
            fat: 6,
            fibre: 2,
          },
        };
      }
      return { data: b };
    },
  );
const posts = () =>
  request.mock.calls.filter(
    (c) => (c[1] as { method?: string } | undefined)?.method === "POST",
  );
const open = async (canEdit = true) => {
  renderWithProviders(<DietPlanScreen canEdit={canEdit} patientId="FXO-1" />);
  return screen.findByText("Veg plan");
};

describe("DIE-019 to DIE-024 plan builder", () => {
  it("TC-DIE-024-30 Edit plan shows only to someone who can edit, and only when the patient has had a consult", async () => {
    wire();
    await open(false);
    expect(
      screen.queryByRole("button", { name: "Edit plan" }),
    ).not.toBeInTheDocument();
    cleanup();
    wire({ b: builder({ hadConsult: false }) });
    await open(true);
    expect(
      screen.queryByRole("button", { name: "Edit plan" }),
    ).not.toBeInTheDocument();
    cleanup();
    wire({ b: builder({ draft: null, published: null }) });
    renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
    expect(
      await screen.findByRole("button", { name: "Create plan" }),
    ).toBeInTheDocument();
  });

  it("TC-DIE-021-30 Add food: search, choose, set the quantity, see the calories, add; the meal total and day total update", async () => {
    wire();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    expect(screen.getByText("270 of 450 Cal")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Add food to Breakfast" }),
    );
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search foods" }),
      "up",
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Upma · 210 kcal per bowl" }),
    );
    const qty = await screen.findByRole("textbox", { name: /Quantity/ });
    await userEvent.clear(qty);
    await userEvent.type(qty, "2");
    expect(
      await screen.findByText("420 Cal · P 5 g · C 30 g · F 6 g · Fibre 2 g"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add to meal" }));
    expect(await screen.findByText("Upma · 2 bowl")).toBeInTheDocument();
    expect(screen.getByText("690 of 450 Cal")).toBeInTheDocument();
    expect(screen.getByText(/Day total: 990 Cal/)).toBeInTheDocument();
    expect(screen.getByText("You have unsaved changes.")).toBeInTheDocument();
  });

  it("TC-DIE-021-31 a quantity of 0 or with three decimals is refused and Add to meal stays disabled", async () => {
    wire();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Add food to Lunch" }),
    );
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search foods" }),
      "up",
    );
    await userEvent.click(await screen.findByRole("button", { name: /Upma/ }));
    const qty = await screen.findByRole("textbox", { name: /Quantity/ });
    for (const bad of ["0", "1.005"]) {
      await userEvent.clear(qty);
      await userEvent.type(qty, bad);
      expect(
        await screen.findByText(/Enter a quantity more than 0/),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Add to meal" }),
      ).toBeDisabled();
    }
  });

  it("TC-DIE-024-31 Save draft sends unchanged foods by row (with their note), the new food by id and measure, a fresh Idempotency-Key, and shows the saved draft", async () => {
    wire();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Dal" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Add food to Lunch" }),
    );
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search foods" }),
      "up",
    );
    await userEvent.click(await screen.findByRole("button", { name: /Upma/ }));
    await screen.findByText(/Cal · P 5 g/);
    await userEvent.click(screen.getByRole("button", { name: "Add to meal" }));
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    const [url, opts] = posts()[0] as [
      string,
      { headers: Record<string, string>; body: SaveBody },
    ];
    expect(url).toBe("/api/diet-plans/FXO-1/draft");
    expect(opts.headers["Idempotency-Key"]).toBeTruthy();
    expect(opts.body).toMatchObject({
      plan_name: "Veg plan",
      start_date: "2099-01-01",
      same_every_day: true,
    });
    expect(opts.body.meal_times).toEqual({
      breakfast: "08:00",
      lunch: "13:00",
    });
    expect(opts.body.days[0].meals[0].items).toEqual([
      { row: "r1", note: null },
    ]);
    expect(opts.body.days[0].meals[1].items).toEqual([
      { food_id: "F9", measure: "bowl", quantity: 1, note: null },
    ]);
    expect(await screen.findByText("Saved draft")).toBeInTheDocument();
    expect(screen.getByText("Draft saved")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save draft" }),
    ).not.toBeInTheDocument();
  });

  it("TC-DIE-024-32 changing a food sends it as a new item with its new quantity", async () => {
    wire();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    await userEvent.click(screen.getByRole("button", { name: "Change Poha" }));
    const qty = await screen.findByRole("textbox", { name: /Quantity/ });
    await userEvent.clear(qty);
    await userEvent.type(qty, "1.5");
    await screen.findByText(/Cal · P 5 g/);
    await userEvent.click(screen.getByRole("button", { name: "Update food" }));
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    const body = (posts()[0][1] as { body: SaveBody }).body;
    expect(body.days[0].meals[0].items[0]).toMatchObject({
      food_id: "F-r1",
      measure: "plate",
      quantity: 1.5,
    });
    expect(body.days[0].meals[0].items[0]).not.toHaveProperty("row");
  });

  it("TC-DIE-019-20 a plan name over 60 characters or a start date in the past blocks Save draft with its message and sends nothing", async () => {
    wire();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    const name = screen.getByRole("textbox", { name: /Plan name/ });
    await userEvent.clear(name);
    await userEvent.type(name, "x".repeat(61));
    fireEvent.change(screen.getByLabelText(/Start date/), {
      target: { value: "2000-01-01" },
    });
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(
      await screen.findByText("Plan name can be at most 60 characters."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Start date cannot be in the past."),
    ).toBeInTheDocument();
    expect(posts()).toHaveLength(0);
  });

  it("TC-DIE-020-20 turning Same every day off shows weekday tabs with a copy of the plan; turning it on with different days asks first, and Cancel keeps them apart", async () => {
    wire();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    await userEvent.click(
      screen.getByRole("switch", { name: "Same every day" }),
    );
    expect(screen.getByRole("radio", { name: "Mon" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Wed" }));
    expect(screen.getByText("Poha · 1 plate")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Poha" }));
    await userEvent.click(
      screen.getByRole("switch", { name: "Same every day" }),
    );
    expect(
      await screen.findByText("Use Monday's plan for every day?"),
    ).toBeInTheDocument();
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Cancel",
      }),
    );
    expect(screen.getByRole("radio", { name: "Wed" })).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("switch", { name: "Same every day" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Use Monday's plan" }),
    );
    expect(
      screen.queryByRole("radio", { name: "Wed" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Poha · 1 plate")).toBeInTheDocument();
  });

  it("TC-DIE-020-21 Cancel with unsaved changes asks to discard; Cancel keeps editing, Discard goes back to the view", async () => {
    wire();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Dal" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Cancel" })[0]);
    expect(
      await screen.findByText("Discard unsaved changes?"),
    ).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" }),
    );
    expect(
      screen.getByRole("button", { name: "Save draft" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Cancel" })[0]);
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Discard",
      }),
    );
    expect(
      await screen.findByRole("button", { name: "Edit plan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dal · 1 plate")).toBeInTheDocument();
  });

  it("TC-DIE-024-33 a failed save keeps every edit and shows an error, never the saved message", async () => {
    wire({
      save: () => {
        throw new AppError({ kind: "network", code: "network_error" });
      },
    });
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Edit plan" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Dal" }));
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText("Draft saved")).not.toBeInTheDocument();
    expect(screen.queryByText("Dal · 1 plate")).not.toBeInTheDocument();
  });

  it("TC-DIE-020-22 with no plan yet Create plan takes the meal slots from the ERP's slots call, each target its share of the day's calories, and starts empty", async () => {
    wire({ b: builder({ draft: null, published: null }) });
    renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Create plan" }),
    );
    expect(await screen.findByText("0 of 450 Cal")).toBeInTheDocument();
    expect(screen.getByText("0 of 600 Cal")).toBeInTheDocument();
    expect(screen.getAllByText("No items yet.")).toHaveLength(2);
  });

  it("TC-DIE-020-24 with no plan yet each meal's time starts at the slot's default time", async () => {
    wire({ b: builder({ draft: null, published: null }) });
    renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Create plan" }),
    );
    const times = await screen.findAllByLabelText(/time/i);
    expect(times.map((t) => (t as HTMLInputElement).value)).toEqual([
      "08:00",
      "13:30",
    ]);
  });

  it("TC-DIE-020-23 when the slots can't be loaded Create plan says so instead of opening an empty builder", async () => {
    request.mockImplementation(async (url: string) => {
      if (url === "/api/diet-plans") return { data: { rows: [] } };
      if (url === "/api/diet-plan-slots")
        throw new AppError({ kind: "network", code: "network_error" });
      return { data: builder({ draft: null, published: null }) };
    });
    renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Create plan" }),
    );
    expect(
      await screen.findByText(/meal slots could not be loaded/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save draft" }),
    ).not.toBeInTheDocument();
  });
  describe("DIE-023 / DIE-025 publish and copy", () => {
    const withDraft = (over: object = {}) =>
      builder({
        draft: plan({
          id: "D-1",
          version: null,
          status: "Draft",
          name: "Draft plan",
          publishedAt: null,
          publishedBy: null,
          days: [day("mon", 570), day("tue", 570)],
          sameEveryDay: false,
        }),
        ...over,
      });

    it("TC-DIE-025-30 Publish asks first, then sends one request and shows the published plan", async () => {
      request.mockImplementation(
        async (url: string, opts?: { method?: string }) => {
          if (url === "/api/diet-plans") return { data: { rows: [] } };
          if (url.endsWith("/publish") && opts?.method === "POST")
            return { data: builder() };
          return { data: withDraft() };
        },
      );
      renderWithProviders(
        <DietPlanScreen canEdit canPublish patientId="FXO-1" />,
      );
      await userEvent.click(
        await screen.findByRole("button", { name: "Publish" }),
      );
      expect(await screen.findByText("Publish this plan?")).toBeInTheDocument();
      expect(posts()).toHaveLength(0);
      await userEvent.click(
        screen.getByRole("button", { name: "Publish plan" }),
      );
      await waitFor(() => expect(posts()).toHaveLength(1));
      const [url, o] = posts()[0] as [
        string,
        { headers: Record<string, string> },
      ];
      expect(url).toBe("/api/diet-plans/FXO-1/publish");
      expect(o.headers["Idempotency-Key"]).toBeTruthy();
      expect(await screen.findByText("Veg plan")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Publish" }),
      ).not.toBeInTheDocument();
    });

    it("TC-DIE-025-31 Publish is off without macro targets and says why; it is not offered to someone who cannot publish", async () => {
      request.mockImplementation(async () => ({
        data: withDraft({ targets: null }),
      }));
      renderWithProviders(
        <DietPlanScreen canEdit canPublish patientId="FXO-1" />,
      );
      expect(
        await screen.findByRole("button", { name: "Publish" }),
      ).toBeDisabled();
      expect(
        screen.getByText("Save macro targets before publishing."),
      ).toBeInTheDocument();
      cleanup();
      request.mockImplementation(async () => ({ data: withDraft() }));
      renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
      await screen.findByText("Draft plan");
      expect(
        screen.queryByRole("button", { name: "Publish" }),
      ).not.toBeInTheDocument();
    });

    it("TC-DIE-025-32 a refused publish shows an error in the dialog and keeps the draft", async () => {
      request.mockImplementation(
        async (url: string, opts?: { method?: string }) => {
          if (url === "/api/diet-plans") return { data: { rows: [] } };
          if (opts?.method === "POST")
            throw new AppError({
              kind: "validation",
              code: "validation_error",
              status: 422,
            });
          return { data: withDraft() };
        },
      );
      renderWithProviders(
        <DietPlanScreen canEdit canPublish patientId="FXO-1" />,
      );
      await userEvent.click(
        await screen.findByRole("button", { name: "Publish" }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Publish plan" }),
      );
      expect(
        await screen.findByText(/could not be published/),
      ).toBeInTheDocument();
      expect(screen.queryByText("Plan published")).not.toBeInTheDocument();
    });

    it("TC-DIE-023-30 Copy day sends the source and the ticked days and shows the answer", async () => {
      request.mockImplementation(
        async (url: string, opts?: { method?: string }) => {
          if (url === "/api/diet-plans") return { data: { rows: [] } };
          if (url.endsWith("/copy-day") && opts?.method === "POST")
            return { data: withDraft() };
          return { data: withDraft() };
        },
      );
      renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
      await userEvent.click(
        await screen.findByRole("button", { name: "Copy day to…" }),
      );
      const dialog = await screen.findByRole("dialog");
      expect(
        within(dialog).getByRole("button", { name: "Copy" }),
      ).toBeDisabled();
      await userEvent.click(
        within(dialog).getByRole("checkbox", { name: "Tue" }),
      );
      await userEvent.click(
        within(dialog).getByRole("button", { name: "Copy" }),
      );
      await waitFor(() => expect(posts()).toHaveLength(1));
      const [url, o] = posts()[0] as [
        string,
        { body: unknown; headers: Record<string, string> },
      ];
      expect(url).toBe("/api/diet-plans/FXO-1/copy-day");
      expect(o.body).toEqual({ from_day: "mon", to_days: ["tue"] });
      expect(o.headers["Idempotency-Key"]).toBeTruthy();
    });

    it("TC-DIE-023-31 Copy meal lists every other meal of every day; the source is not offered; Copy day is hidden when Same every day is on", async () => {
      request.mockImplementation(async () => ({
        data: builder({
          draft: plan({
            id: "D-1",
            version: null,
            status: "Draft",
            publishedAt: null,
            publishedBy: null,
          }),
        }),
      }));
      renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
      await userEvent.click(
        await screen.findByRole("button", { name: "Copy meal to…" }),
      );
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getAllByRole("checkbox")).toHaveLength(1);
      expect(
        within(dialog).getByRole("checkbox", { name: /Lunch/ }),
      ).toBeInTheDocument();
      cleanup();
      request.mockImplementation(async () => ({
        data: builder({
          draft: plan({
            id: "D-1",
            version: null,
            status: "Draft",
            publishedAt: null,
            publishedBy: null,
          }),
        }),
      }));
      renderWithProviders(<DietPlanScreen canEdit patientId="FXO-1" />);
      await screen.findByRole("button", { name: "Copy meal to…" });
      expect(
        screen.queryByRole("button", { name: "Copy day to…" }),
      ).not.toBeInTheDocument();
    });
  });
});
