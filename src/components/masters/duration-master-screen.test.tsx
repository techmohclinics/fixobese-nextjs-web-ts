import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import { parseNumber } from "@/lib/masters/erp-durations";
import DurationMasterScreen from "@/components/masters/duration-master-screen";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/masters");
  cleanup();
  vi.clearAllMocks();
});

const rows = [
  {
    id: "3 Day",
    number: 3,
    period: "Day",
    modified: "m1",
    updated: "2026-12-10T10:00:00Z",
  },
  {
    id: "1 Month",
    number: 1,
    period: "Month",
    modified: "m2",
    updated: "2026-12-12T10:00:00Z",
  },
];
const serve = (post?: (path: string) => unknown) =>
  request.mockImplementation(
    async (path: string, options?: { method?: string }) => {
      if (options?.method === "POST") {
        const out = post?.(path);
        if (out instanceof Error) throw out;
        return { data: out ?? {} };
      }
      return { data: rows };
    },
  );
const show = () =>
  renderWithProviders(
    <DurationMasterScreen now={() => new Date("2026-12-14T10:00:00Z")} />,
  );
const openAdd = async (u: ReturnType<typeof userEvent.setup>) => {
  await u.click(
    await screen.findByRole("button", { name: "+ Add Prescription Duration" }),
  );
  return screen.findByRole("dialog");
};

describe("END-004 prescription duration master", () => {
  it("TC-END-004-01 subtitle, columns and the Add button", async () => {
    serve();
    show();
    // Wait for the rows first: the subtitle shows before the table, and a slow machine saw the headers too early.
    expect(
      await screen.findByText("3 Day", undefined, { timeout: 5000 }),
    ).toBeVisible();
    expect(screen.getByText("How long — number + period")).toBeVisible();
    for (const name of ["ID", "Number", "Period"])
      expect(
        screen.getByRole("columnheader", { name: new RegExp(name) }),
      ).toBeVisible();
  });

  it("TC-END-004-02 the number rule: whole, 1 to 10000", () => {
    for (const bad of ["", "0", "-1", "1.5", "abc", "10001"])
      expect(parseNumber(bad)).toBeNull();
    expect(parseNumber("1")).toBe(1);
    expect(parseNumber("365")).toBe(365);
    expect(parseNumber("03")).toBe(3);
  });

  it("TC-END-004-03 Period offers exactly Hour, Day, Week, Month; empty fields show both errors and send nothing", async () => {
    serve();
    const u = userEvent.setup();
    show();
    const dialog = await openAdd(u);
    const options = within(within(dialog).getByLabelText("Period"))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).toEqual([
      "Select a period",
      "Hour",
      "Day",
      "Week",
      "Month",
    ]);
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Enter a whole number, 1 or more."),
    ).toBeVisible();
    expect(within(dialog).getByText("Please select Period")).toBeVisible();
    expect(request.mock.calls.some((c) => c[1]?.method === "POST")).toBe(false);
  });

  it("TC-END-004-04 the ID preview shows before saving, and the save sends number and period", async () => {
    serve();
    const u = userEvent.setup();
    show();
    const dialog = await openAdd(u);
    await u.type(within(dialog).getByLabelText(/Number/), "3");
    await u.selectOptions(within(dialog).getByLabelText("Period"), "Day");
    expect(within(dialog).getByText("ID: 3 Day")).toBeVisible();
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const post = request.mock.calls.find((c) => c[1]?.method === "POST")!;
    expect(post[0]).toBe("/api/masters/durations");
    expect(post[1].body).toEqual({ number: 3, period: "Day" });
  });

  it("TC-END-004-05 a duplicate is shown on the Number field and the dialog stays open", async () => {
    serve(
      () =>
        new AppError({
          kind: "validation",
          status: 422,
          fieldErrors: { number: ["A record with this name already exists."] },
        }),
    );
    const u = userEvent.setup();
    show();
    const dialog = await openAdd(u);
    await u.type(within(dialog).getByLabelText(/Number/), "3");
    await u.selectOptions(within(dialog).getByLabelText("Period"), "Day");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "A record with this name already exists.",
      ),
    ).toBeVisible();
  });

  it("TC-END-004-06 an existing duration opens read only with Delete; one in use says so", async () => {
    serve(
      () =>
        new AppError({ kind: "conflict", code: "master_in_use", status: 409 }),
    );
    const u = userEvent.setup();
    show();
    await u.click(await screen.findByText("3 Day"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText(/Number/)).toBeDisabled();
    expect(within(dialog).getByLabelText("Period")).toBeDisabled();
    expect(
      within(dialog).getByText(
        "A duration can't be changed. Delete it and add a new one.",
      ),
    ).toBeVisible();
    await u.click(within(dialog).getByRole("button", { name: "Delete" }));
    const buttons = await screen.findAllByRole("button", { name: "Delete" });
    await u.click(buttons[buttons.length - 1]);
    expect(
      await screen.findByText("3 Day is in use, so it can't be deleted."),
    ).toBeVisible();
    const post = request.mock.calls.find((c) => c[1]?.method === "POST")!;
    expect(post[0]).toBe("/api/masters/durations/delete");
    expect(post[1].body).toEqual({ id: "3 Day", modified: "m1" });
  });
});
