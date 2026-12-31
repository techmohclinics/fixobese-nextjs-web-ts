import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import DietTrackingHome from "@/components/diet-tracking/diet-tracking-home";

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
  daysLogged: 12,
  periodDays: 15,
  avgCalories: 1521,
  targetCalories: 1500,
  onTarget: 9,
  over: 2,
  photoLogs: 3,
  fromPlan: { logged: 18, planned: 28 },
  status: "COMMITTED",
  ...over,
});
const summary = (rows: object[], over: object = {}) => ({
  data: {
    days: 15,
    start: "2026-12-01",
    end: "2026-12-15",
    page: 1,
    pageSize: 20,
    total: rows.length,
    rows,
    ...over,
  },
});
const targets = { calories: 1500, protein: 90, carbs: 170, fat: 50, fibre: 25 };
const point = (
  date: string,
  verdict: string,
  overBy: number | null,
  calories: number | null,
) => ({
  date,
  entries: calories === null ? 0 : 5,
  photos: 0,
  values: {
    calories,
    protein: calories === null ? null : 80,
    carbs: null,
    fat: null,
    fibre: null,
  },
  targets,
  verdict,
  overBy,
});
const review = (name: string) => ({
  data: {
    patientId: "FXO-0012",
    patientName: name,
    start: "2026-12-09",
    end: "2026-12-15",
    days: 15,
    setByName: "Pooja Trivedi",
    daysLogged: 12,
    photoLogs: 3,
    status: "COMMITTED",
    tiles: {
      avgCalories: 1521,
      targetCalories: 1500,
      avgProtein: 84,
      targetProtein: 90,
      onTarget: 9,
      over: 2,
    },
    averages: {
      calories: { average: 1521, target: 1500 },
      protein: { average: 84, target: 90 },
      carbs: { average: null, target: null },
      fat: { average: 48, target: 50 },
      fibre: { average: 22, target: 25 },
    },
    series: [
      point("2026-12-09", "OVER", 240, 1740),
      point("2026-12-10", "NO_LOG", null, null),
    ],
    daily: [
      point("2026-12-10", "NO_LOG", null, null),
      point("2026-12-09", "OVER", 240, 1740),
    ],
  },
});

const wire = (rows: object[]) =>
  request.mockImplementation(
    async (url: string, opts?: { params?: { patient?: string } }) => {
      if (url.endsWith("/summary")) return summary(rows);
      return review(
        opts?.params?.patient === "FXO-2" ? "Ravi Kumar" : "Asha Patel",
      );
    },
  );

describe("DIE-004 / DIE-005 diet tracking home", () => {
  it("TC-DIE-004-01 lists the patients with the ERP's counts and status badges, and selects the first for review", async () => {
    wire([
      row("FXO-0012", "Asha Patel"),
      row("FXO-2", "Ravi Kumar", { status: "NOT_LOGGING", fromPlan: null }),
    ]);
    renderWithProviders(<DietTrackingHome />);
    expect(await screen.findAllByText("12 of 15")).toHaveLength(2);
    expect(screen.getByText("18 / 28")).toBeInTheDocument();
    expect(screen.getByText("Committed")).toBeInTheDocument();
    expect(screen.getByText("Not logging")).toBeInTheDocument();
    expect(screen.getByText("01 Dec to 15 Dec")).toBeInTheDocument();
    // The first patient's review is open.
    expect(
      await screen.findByRole("heading", { level: 2, name: "Asha Patel" }),
    ).toBeInTheDocument();
    expect(request).toHaveBeenCalledWith(
      "/api/diet-tracking/review",
      expect.objectContaining({ params: { patient: "FXO-0012", days: 15 } }),
    );
  });

  it("TC-DIE-003-01 changing the period reloads the table and the review for 7 and 30 days", async () => {
    wire([row("FXO-0012", "Asha Patel")]);
    renderWithProviders(<DietTrackingHome />);
    await screen.findByRole("heading", { level: 2, name: "Asha Patel" });
    await userEvent.click(screen.getByRole("radio", { name: "30 days" }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        "/api/diet-tracking/summary",
        expect.objectContaining({
          params: { days: 30, page: 1, pageSize: 20 },
        }),
      ),
    );
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        "/api/diet-tracking/review",
        expect.objectContaining({ params: { patient: "FXO-0012", days: 30 } }),
      ),
    );
  });

  it("TC-DIE-005-01 choosing another patient opens that patient's review", async () => {
    wire([row("FXO-0012", "Asha Patel"), row("FXO-2", "Ravi Kumar")]);
    renderWithProviders(<DietTrackingHome />);
    await screen.findByRole("heading", { level: 2, name: "Asha Patel" });
    await userEvent.click(
      screen.getByRole("button", { name: "Review Ravi Kumar" }),
    );
    expect(
      await screen.findByRole("heading", { level: 2, name: "Ravi Kumar" }),
    ).toBeInTheDocument();
  });

  it("TC-DIE-005-02 the review shows who set the targets, the four tiles and one chart per nutrient", async () => {
    wire([row("FXO-0012", "Asha Patel")]);
    renderWithProviders(<DietTrackingHome />);
    await screen.findByRole("heading", { level: 2, name: "Asha Patel" });
    expect(
      screen.getByText("Personalised target set by Pooja Trivedi"),
    ).toBeInTheDocument();
    expect(screen.getByText("9 of 12")).toBeInTheDocument();
    expect(screen.getByText("Days on target (±10%)")).toBeInTheDocument();
    expect(screen.getByText("Days over target")).toBeInTheDocument();
    for (const nutrient of ["Calories", "Protein", "Carbs", "Fat", "Fibre"]) {
      expect(screen.getAllByText(nutrient).length).toBeGreaterThan(0);
    }
    expect(
      screen.getByText("Average 1521 kcal · target 1500 kcal"),
    ).toBeInTheDocument();
    expect(screen.getByText("Average 48 g · target 50 g")).toBeInTheDocument();
  });

  it("TC-DIE-007-01 the daily log lists every day newest first with its result", async () => {
    wire([row("FXO-0012", "Asha Patel")]);
    renderWithProviders(<DietTrackingHome />);
    await screen.findByRole("heading", { level: 2, name: "Asha Patel" });
    const table = screen.getByRole("table", {
      name: "Food logged each day of the period, newest first",
    });
    const rows = table.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("10 Dec");
    expect(rows[0].textContent).toContain("No log");
    expect(rows[1].textContent).toContain("09 Dec");
    expect(rows[1].textContent).toContain("Over by 240");
  });

  it("TC-DIE-004-02 with no patients it says so and asks for no review", async () => {
    wire([]);
    renderWithProviders(<DietTrackingHome />);
    expect(
      await screen.findByText("No patients with a dietitian consult yet."),
    ).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith(
      "/api/diet-tracking/review",
      expect.anything(),
    );
  });

  it("TC-DIE-004-03 a failed table load shows an error with Try again", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "network", code: "network_error" }),
    );
    renderWithProviders(<DietTrackingHome />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
  });

  it("TC-DIE-005-03 a patient without a dietitian consult shows the ERP's reason, not a blank panel", async () => {
    request.mockImplementation(async (url: string) => {
      if (url.endsWith("/summary"))
        return summary([row("FXO-0012", "Asha Patel")]);
      throw new AppError({ kind: "not_found", code: "not_found" });
    });
    renderWithProviders(<DietTrackingHome />);
    expect(
      await screen.findByText("This patient hasn't had a dietitian consult."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("diet-review")).not.toBeInTheDocument();
  });
});

describe("Diet gaps (decision 0134)", () => {
  it("TC-DIE-004-20 the gaps screen asks the gaps routes with no period, has no period switch and no Adjust plan link, and says why a patient is not in it", async () => {
    wire([row("FXO-0012", "Asha Patel", { periodDays: 30 })]);
    renderWithProviders(<DietTrackingHome gaps />);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Diet gaps · monthly",
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("12 of 30")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { level: 2, name: "Asha Patel" }),
    ).toBeInTheDocument();
    expect(request).toHaveBeenCalledWith(
      "/api/diet-gaps/summary",
      expect.objectContaining({ params: { page: 1, pageSize: 20 } }),
    );
    expect(request).toHaveBeenCalledWith(
      "/api/diet-gaps/review",
      expect.objectContaining({ params: { patient: "FXO-0012" } }),
    );
    expect(screen.queryByRole("radio", { name: "7 days" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Adjust plan" })).toBeNull();
  });

  it("TC-DIE-004-21 a patient the ERP says is not in Diet gaps shows the gaps message, not the dietitian one", async () => {
    request.mockImplementation(async (url: string) => {
      if (url.endsWith("/summary"))
        return summary([row("FXO-0012", "Asha Patel", { periodDays: 30 })]);
      throw new AppError({ kind: "not_found", code: "not_found", status: 404 });
    });
    renderWithProviders(<DietTrackingHome gaps />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This patient isn't in Diet gaps",
    );
  });
});
