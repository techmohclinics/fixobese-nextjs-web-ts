import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import DietTemplatesMaster from "@/components/masters/diet-templates-master";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/diet-templates");
  cleanup();
  vi.clearAllMocks();
});

const row = (over: object = {}) => ({
  id: "T1",
  name: "Weight loss 1600",
  calories: 1600,
  protein: 90,
  carbohydrate: 180,
  fat: 50,
  fibre: 25,
  modified: "2026-12-10 10:00:00.000000",
  updated: "2026-12-10T10:00:00Z",
  ...over,
});
const serve = (
  rows: object[],
  post?: (body: Record<string, unknown>) => unknown,
) =>
  request.mockImplementation(
    async (
      _p: string,
      init?: { method?: string; body?: Record<string, unknown> },
    ) =>
      init?.method === "POST"
        ? post
          ? post(init.body ?? {})
          : { data: {} }
        : { data: rows },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");
const openNew = async () => {
  const u = userEvent.setup();
  renderWithProviders(<DietTemplatesMaster />);
  await u.click(await screen.findByRole("button", { name: "Add template" }));
  return { u, dialog: await screen.findByRole("dialog") };
};

describe("ADM-135 diet templates master", () => {
  it("TC-ADM-135-01 lists the templates with their five targets", async () => {
    serve([row()]);
    renderWithProviders(<DietTemplatesMaster />);
    const tr = (await screen.findByText("Weight loss 1600")).closest("tr")!;
    for (const v of ["1600", "90", "180", "50", "25"])
      expect(tr).toHaveTextContent(v);
    expect(request.mock.calls[0][0]).toBe("/api/masters/diet-templates");
  });

  it("TC-ADM-135-04 values outside the ERP's ranges show the inline error and nothing is sent", async () => {
    serve([]);
    const { u, dialog } = await openNew();
    await u.type(within(dialog).getByLabelText(/Template name/), "T");
    await u.type(within(dialog).getByLabelText(/^Calories/), "799");
    await u.type(within(dialog).getByLabelText(/^Protein \(g\)/), "90.5");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "Calories must be a whole number between 800 and 4,000.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByText(
        "Protein must be a whole number between 20 and 300.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByText(
        "Fibre must be a whole number between 5 and 80.",
      ),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-135-06 a valid template is sent with whole numbers and no id", async () => {
    serve([]);
    const { u, dialog } = await openNew();
    await u.type(
      within(dialog).getByLabelText(/Template name/),
      " Diabetes 1800 ",
    );
    for (const [label, v] of [
      ["Calories", "1800"],
      ["Protein (g)", "100"],
      ["Carbohydrate (g)", "200"],
      ["Fat (g)", "60"],
      ["Fibre (g)", "30"],
    ])
      await u.type(
        within(dialog).getByLabelText(new RegExp("^" + label.split(" ")[0])),
        v,
      );
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      id: null,
      modified: null,
      name: "Diabetes 1800",
      calories: 1800,
      protein: 100,
      carbohydrate: 200,
      fat: 60,
      fibre: 30,
    });
  });

  it("TC-ADM-135-05 a stale edit shows the shared conflict message", async () => {
    serve([row()], () => {
      throw new AppError({ kind: "conflict", status: 409, code: "conflict" });
    });
    const u = userEvent.setup();
    renderWithProviders(<DietTemplatesMaster />);
    await screen.findByText("Weight loss 1600");
    await u.click(screen.getByText("Weight loss 1600"));
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toMatchObject({
      id: "T1",
      modified: "2026-12-10 10:00:00.000000",
    });
    expect(await within(dialog).findByRole("alert")).toBeVisible();
  });

  it("TC-ADM-135-07 no templates says so and keeps Add template", async () => {
    serve([]);
    renderWithProviders(<DietTemplatesMaster />);
    expect(await screen.findByText("No diet templates yet")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add template" })).toBeVisible();
  });
});
