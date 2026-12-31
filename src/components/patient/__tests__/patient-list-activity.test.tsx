import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PatientList from "@/components/patient/patient-list";
import { mapPatientList } from "@/lib/patient";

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

const erpRow = (id: string, plan: object | null | undefined) => ({
  id,
  full_name: `Patient ${id}`,
  onboarding: { status: "Onboarding complete", sections_done: 5 },
  score: null,
  is_active: true,
  next_visit: null,
  flag: null,
  ...(plan === undefined ? {} : { activity_plan: plan }),
});
const serve = (rows: object[]) =>
  request.mockResolvedValue({
    data: mapPatientList({
      chip: "all",
      page: 1,
      page_size: 20,
      total: rows.length,
      pending: 0,
      rows,
    }),
  });
const show = (showActivityPlan = true) =>
  renderWithProviders(
    <PatientList
      clinicLabel="Surat"
      detailsBase="/patients"
      showActivityPlan={showActivityPlan}
    />,
  );

describe("ADM-087 Activity plan column and filter", () => {
  it("TC-ADM-087-01 the column shows the status badge and the days left of a running plan", async () => {
    navigation.reset("/patients");
    serve([
      erpRow("A", { status: "Active", days_left: 12 }),
      erpRow("B", { status: "Ending soon", days_left: 1 }),
      erpRow("C", { status: "Finished", days_left: null }),
      erpRow("D", { status: "No plan", days_left: null }),
    ]);
    show();
    expect(
      await screen.findByRole("columnheader", { name: "Activity plan" }),
    ).toBeVisible();
    expect(screen.getByText("12 days left")).toBeVisible();
    expect(screen.getByText("1 day left")).toBeVisible();
    expect(screen.getAllByText("Ending soon")).toHaveLength(2); // option and badge
    expect(screen.getAllByText("Finished").length).toBeGreaterThan(0);
    expect(screen.getAllByText("No plan").length).toBeGreaterThan(0);
  });

  it("TC-ADM-087-02 choosing a filter asks the server, keeps it in the address and goes back to page 1", async () => {
    navigation.reset("/patients");
    serve([erpRow("A", { status: "Active", days_left: 3 })]);
    show();
    const u = userEvent.setup();
    await u.selectOptions(
      await screen.findByLabelText("Activity plan"),
      "No trainer assigned",
    );
    await waitFor(() =>
      expect(navigation.url).toContain("activity=no_trainer"),
    );
    await waitFor(() =>
      expect(request.mock.calls.at(-1)![1].params).toMatchObject({
        activityPlan: "no_trainer",
        page: 1,
      }),
    );
  });

  it("TC-ADM-087-03 All sends no filter", async () => {
    navigation.reset("/patients");
    serve([erpRow("A", { status: "Active", days_left: 3 })]);
    show();
    await screen.findByRole("columnheader", { name: "Activity plan" });
    expect(request.mock.calls[0][1].params).not.toHaveProperty("activityPlan");
  });

  it("TC-ADM-087-05 without workout_plan.view there is no column, no filter and the address filter is ignored", async () => {
    navigation.reset("/patients?activity=finished");
    serve([erpRow("A", undefined)]);
    show(false);
    await screen.findByText("Patient A");
    expect(
      screen.queryByRole("columnheader", { name: "Activity plan" }),
    ).toBeNull();
    expect(screen.queryByLabelText("Activity plan")).toBeNull();
    expect(request.mock.calls[0][1].params.activityPlan).toBeUndefined();
  });

  it("TC-ADM-087-06 a filter with no matches shows the empty text", async () => {
    navigation.reset("/patients?activity=finished");
    serve([]);
    show();
    expect(
      await screen.findByText("No patients match these filters."),
    ).toBeVisible();
  });
});
