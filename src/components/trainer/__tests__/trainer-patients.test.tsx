import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import TrainerPatients from "@/components/trainer/trainer-patients";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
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
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const bars = (pcts: (number | null)[]) =>
  pcts.map((p, i) => ({
    date: `2026-12-${String(10 + i).padStart(2, "0")}`,
    percent: p,
    rest: p === null,
  }));
const row = (over: object = {}) => ({
  patientId: "FX-1042",
  name: "Anita Rao",
  age: 42,
  sex: "Female",
  plan: {
    name: "Strength foundation",
    startDate: "2026-10-06",
    endDate: "2026-11-02",
    week: 3,
    weeks: 4,
  },
  status: "ACTIVE",
  last7: { percent: 60, days: bars([100, 50, null, 100, 0, null, 100]) },
  lastActivity: "2026-10-29T11:20:10.5",
  hasDraft: false,
  canCreatePlan: false,
  ...over,
});
const list = (rows: object[], total = rows.length) => ({
  data: { page: 1, pageSize: 20, total, rows },
});
const show = (url = "/patients") => {
  navigation.reset(url);
  return renderWithProviders(<TrainerPatients />);
};

describe("TRN-006 My patients (trainer)", () => {
  it("TC-TRN-006-02 a running plan reads 'Strength foundation · 6 Oct – 2 Nov' with 'Week 3 of 4', the patient's ID, the percentage with an alt text, the last activity, and Active", async () => {
    request.mockResolvedValue(list([row()]));
    show();
    expect(await screen.findByText("Anita Rao")).toBeVisible();
    expect(screen.getByText("42, Female · ID FX-1042")).toBeVisible();
    expect(
      screen.getByText("Strength foundation · 6 Oct – 2 Nov"),
    ).toBeVisible();
    expect(screen.getByText("Week 3 of 4")).toBeVisible();
    expect(screen.getByText("60%")).toBeVisible();
    expect(
      screen.getByRole("img", {
        name: "60 percent of planned exercises done in the last 7 days",
      }),
    ).toBeVisible();
    expect(screen.getByText("29 Oct, 11:20 AM")).toBeVisible();
    expect(
      within(screen.getByText("Anita Rao").closest("tr")!).getByText("Active"),
    ).toBeVisible();
    const call = request.mock.calls[0];
    expect(call[0]).toBe("/api/trainer/patients");
    expect(call[1].params).toMatchObject({
      planStatus: "all",
      page: 1,
      pageSize: 20,
    });
  });

  it("TC-TRN-006-04 seven bars, one per day, each named: done, partly done, not done or rest day", async () => {
    request.mockResolvedValue(list([row()]));
    show();
    const img = await screen.findByRole("img", { name: /60 percent/ });
    const parts = Array.from(img.children).map((c) => c.getAttribute("title"));
    expect(parts).toEqual([
      "Thu: done",
      "Fri: partly done",
      "Sat: rest day",
      "Sun: done",
      "Mon: not done",
      "Tue: rest day",
      "Wed: done",
    ]);
  });

  it("TC-TRN-006-05 with nothing planned in 7 days there is a dash and the alt text says so; no plan and never marked show 'No plan' and a dash", async () => {
    request.mockResolvedValue(
      list([
        row({
          plan: null,
          status: "NONE",
          last7: {
            percent: null,
            days: bars([null, null, null, null, null, null, null]),
          },
          lastActivity: null,
          canCreatePlan: true,
        }),
      ]),
    );
    show();
    expect(
      await screen.findByRole("img", {
        name: "Nothing was planned in the last 7 days",
      }),
    ).toBeVisible();
    const tr = screen.getByText("Anita Rao").closest("tr")!;
    expect(within(tr).getAllByText("No plan")).toHaveLength(2);
    expect(within(tr).getAllByText("—").length).toBeGreaterThanOrEqual(3);
  });

  it("TC-TRN-006-07 the four statuses are text badges; a draft alone shows 'Draft plan'; a running plan with a draft shows a Draft chip", async () => {
    request.mockResolvedValue(
      list([
        row({ patientId: "A", name: "A1", status: "ENDING_SOON" }),
        row({ patientId: "B", name: "B1", status: "FINISHED" }),
        row({
          patientId: "C",
          name: "C1",
          plan: null,
          status: "NONE",
          hasDraft: true,
          canCreatePlan: true,
        }),
        row({ patientId: "D", name: "D1", hasDraft: true }),
      ]),
    );
    show();
    await screen.findByText("A1");
    const inRow = (n: string) => within(screen.getByText(n).closest("tr")!);
    expect(inRow("A1").getByText("Ending soon")).toBeVisible();
    expect(inRow("B1").getByText("Finished")).toBeVisible();
    expect(inRow("C1").getByText("Draft plan")).toBeVisible();
    const d = screen.getByText("D1").closest("tr")!;
    expect(within(d).getByText("Draft")).toBeVisible();
  });

  it("TC-TRN-006-10 Create plan shows only where the ERP says no plan runs; Open is always there", async () => {
    request.mockResolvedValue(
      list([
        row({ patientId: "A", name: "Running", canCreatePlan: false }),
        row({
          patientId: "B",
          name: "Nobody",
          plan: null,
          status: "NONE",
          canCreatePlan: true,
        }),
      ]),
    );
    show();
    await screen.findByText("Running");
    expect(screen.getAllByRole("link", { name: /^Open / })).toHaveLength(2);
    expect(
      screen.getAllByRole("link", { name: /^Create plan for / }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Create plan for Nobody" }),
    ).toHaveAttribute("href", "/patients/B?tab=activity");
    expect(screen.getByRole("link", { name: "Open Running" })).toHaveAttribute(
      "href",
      "/patients/A",
    );
  });

  it("TC-TRN-006-09 the plan status filter goes to the ERP and into the address, and is read back from the address on a reload; Clear filters resets it", async () => {
    request.mockResolvedValue(list([row()]));
    show();
    await screen.findByText("Anita Rao");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Plan status" }),
      "ending_soon",
    );
    await waitFor(() => expect(navigation.url).toContain("plan=ending_soon"));
    await waitFor(() =>
      expect(request.mock.calls.at(-1)![1].params).toMatchObject({
        planStatus: "ending_soon",
        page: 1,
      }),
    );
    cleanup();
    request.mockClear();
    show("/patients?plan=finished");
    await waitFor(() =>
      expect(request.mock.calls.at(-1)![1].params.planStatus).toBe("finished"),
    );
    expect(screen.getByRole("combobox", { name: "Plan status" })).toHaveValue(
      "finished",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Clear filters" }),
    );
    await waitFor(() => expect(navigation.url).toBe("/patients"));
  });

  it("TC-TRN-006-11 nobody assigned says so; a search or filter with no match says so with Clear filters", async () => {
    request.mockResolvedValue(list([]));
    show();
    expect(
      await screen.findByText(
        "No patients are assigned to you at this clinic yet.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Clear filters" }),
    ).not.toBeInTheDocument();
    cleanup();
    show("/patients?q=zzz");
    expect(
      await screen.findByText("No patients match your search."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeVisible();
  });

  it("TC-TRN-006-16 a failed load shows an error with Try again", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "network", code: "network_error" }),
    );
    request.mockResolvedValue(list([row()]));
    show();
    const retry = await screen.findByRole("button", { name: "Try again" });
    await userEvent.click(retry);
    expect(await screen.findByText("Anita Rao")).toBeVisible();
  });
});
