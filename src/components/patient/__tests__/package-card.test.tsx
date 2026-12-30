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
import { mapPackageView } from "@/lib/patient/package";
import PackageCard from "@/components/patient/package-card";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
// A plain date input: the real calendar popup is covered by its own tests.
vi.mock("@/components/ui/date-field", () => ({
  default: ({
    label,
    value,
    onChange,
    errorMessage,
  }: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    errorMessage?: string;
  }) => (
    <div>
      <label>
        {label}
        <input
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
          value={value}
        />
      </label>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </div>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const card = (over: object = {}) => ({
  id: "FXPP-1",
  package: "FXP-3",
  package_name: "Weight Loss 3 Months",
  months: 3,
  start_date: "2026-12-01",
  end_date: "2027-02-28",
  status: "Running",
  ends_in_days: 74,
  nutritionist_trial: false,
  trial_selectable: true,
  trial_unavailable: null,
  updated: "x",
  modified: "2026-12-01T10:42:40.118203",
  usage: [
    {
      service: "endocrinologist",
      label: "Endocrinologist",
      trial: false,
      included: 3,
      used: 1,
      left: 2,
    },
    {
      service: "nutritionist",
      label: "Nutritionist",
      trial: false,
      included: 6,
      used: 0,
      left: 6,
    },
    {
      service: "nutritionist",
      label: "Nutritionist",
      trial: true,
      included: 1,
      used: 0,
      left: 1,
    },
    {
      service: "gym_trainer",
      label: "Gym trainer",
      trial: false,
      included: 0,
      used: 0,
      left: 0,
    },
  ],
  ...over,
});
const erp = (
  actions: Partial<
    Record<"can_assign" | "can_change_end_date" | "can_set_trial", boolean>
  > = {},
  current: object | null = card(),
) => ({
  today: "2026-12-16",
  actions: {
    can_assign: false,
    can_change_end_date: false,
    can_set_trial: false,
    ...actions,
  },
  current,
  history: current ? [current] : [],
  offered: [
    {
      id: "FXP-3",
      package_name: "Weight Loss 3 Months",
      months: 3,
      services: [],
    },
  ],
});
const serve = (
  view: unknown,
  post?: (path: string, body: unknown) => unknown,
) =>
  request.mockImplementation(
    async (path: string, init?: { method?: string; body?: unknown }) => {
      if (init?.method === "POST")
        return post ? post(path, init.body) : { data: mapPackageView(view) };
      if (path.includes("/end-date?"))
        return { data: { endDate: "2027-03-15" } };
      return { data: mapPackageView(view) };
    },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");
const show = () => renderWithProviders(<PackageCard patientId="FXO-1" />);

describe("ADM-031 package card", () => {
  it("TC-ADM-031-01 shows the package, dates, Ends in N days and the usage rows; a row with nothing included is hidden", async () => {
    serve(erp());
    show();
    expect(
      await screen.findByText("Weight Loss 3 Months · 3 months"),
    ).toBeVisible();
    expect(screen.getByText("Ends in 74 days")).toBeVisible();
    expect(screen.getByText("01 Dec 2026")).toBeVisible();
    expect(screen.getByText("28 Feb 2027")).toBeVisible();
    expect(
      screen.getByText("Doctor visits").nextElementSibling,
    ).toHaveTextContent("1 of 3 used");
    expect(
      screen.getByText("Dietitian visits").nextElementSibling,
    ).toHaveTextContent("0 of 6 used");
    expect(
      screen.getByText("Dietitian trial").nextElementSibling,
    ).toHaveTextContent("0 of 1 used");
    expect(screen.queryByText("Personal trainer sessions")).toBeNull();
  });

  it("TC-ADM-031-03 the rows say Dietitian and Personal trainer, never Nutritionist or Gym trainer", async () => {
    serve(
      erp(
        {},
        card({
          usage: [
            {
              service: "nutritionist",
              label: "Nutritionist",
              trial: false,
              included: 2,
              used: 0,
              left: 2,
            },
            {
              service: "gym_trainer",
              label: "Gym trainer",
              trial: false,
              included: 4,
              used: 1,
              left: 3,
            },
            {
              service: "gym_trainer",
              label: "Gym trainer",
              trial: true,
              included: 1,
              used: 0,
              left: 1,
            },
          ],
        }),
      ),
    );
    const { container } = show();
    await screen.findByText("Personal trainer sessions");
    expect(screen.getByText("Personal trainer trial")).toBeVisible();
    expect(container.textContent).not.toMatch(/Nutritionist|Gym trainer/);
  });

  it("TC-ADM-031-06 no package shows the empty text", async () => {
    serve(erp({}, null));
    show();
    expect(await screen.findByText("No package assigned.")).toBeVisible();
  });

  it("TC-ADM-031-12 the chips: Ends today, Marked completed on, Date passed, Starts on", async () => {
    serve(erp({}, card({ ends_in_days: 0 })));
    const first = show();
    expect(await screen.findByText("Ends today")).toBeVisible();
    first.unmount();
    serve(
      erp(
        {},
        card({
          status: "Completed",
          ends_in_days: null,
          completed_at: "2027-02-10T05:30:00.000Z",
          completed_by_name: "Meera Shah",
        }),
      ),
    );
    const second = show();
    expect(
      await screen.findByText("Marked completed on 10 Feb by Meera Shah"),
    ).toBeVisible();
    second.unmount();
    // The end date passing does not complete a package.
    serve(
      erp(
        {},
        card({ status: "Active", ends_in_days: 0, end_date: "2026-12-10" }),
      ),
    );
    const passed = show();
    expect(await screen.findByText("Date passed")).toBeVisible();
    passed.unmount();
    serve(
      erp(
        {},
        card({
          status: "Not started",
          ends_in_days: null,
          start_date: "2027-01-05",
        }),
      ),
    );
    show();
    expect(await screen.findByText("Starts on 05 Jan 2027")).toBeVisible();
  });

  it("TC-ADM-078-04 the buttons follow the ERP's actions: none, only assign, only change end date", async () => {
    serve(erp());
    const none = show();
    await screen.findByText("Weight Loss 3 Months · 3 months");
    expect(screen.queryByRole("button", { name: "Assign package" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Change end date" }),
    ).toBeNull();
    none.unmount();
    serve(erp({ can_assign: true }));
    const assign = show();
    expect(
      await screen.findByRole("button", { name: "Assign package" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Change end date" }),
    ).toBeNull();
    assign.unmount();
    serve(erp({ can_change_end_date: true }));
    show();
    expect(
      await screen.findByRole("button", { name: "Change end date" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Assign package" })).toBeNull();
  });

  it("TC-ADM-078-01 Assign: both fields mandatory, the end date is the ERP's, saved only after the answer", async () => {
    serve(erp({ can_assign: true }, null));
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "Assign package" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.click(
      within(dialog).getByRole("button", { name: "Assign package" }),
    );
    expect(within(dialog).getByText("Choose a package.")).toBeVisible();
    expect(posts()).toHaveLength(0);
    expect(within(dialog).getByLabelText("Start date")).toHaveValue(
      "2026-12-16",
    );
    await u.selectOptions(within(dialog).getByRole("combobox"), "FXP-3");
    await waitFor(() =>
      expect(within(dialog).getByTestId("package-end-date")).toHaveTextContent(
        "15 Mar 2027",
      ),
    );
    expect(
      request.mock.calls.some((c) =>
        String(c[0]).includes("packageId=FXP-3&startDate=2026-12-16"),
      ),
    ).toBe(true);
    await u.click(
      within(dialog).getByRole("button", { name: "Assign package" }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      packageId: "FXP-3",
      startDate: "2026-12-16",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("TC-ADM-078-10 a refused start date keeps the dialog open with its message", async () => {
    serve(erp({ can_assign: true }, null), () => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: ["start_date"] },
      });
    });
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "Assign package" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.selectOptions(within(dialog).getByRole("combobox"), "FXP-3");
    await u.click(
      within(dialog).getByRole("button", { name: "Assign package" }),
    );
    expect(
      await within(dialog).findByText(/This start date can't be used/),
    ).toBeVisible();
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("TC-END-012-21 with a running package the dialog says the new one replaces it", async () => {
    serve(erp({ can_assign: true }));
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "Assign package" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        /already has Weight Loss 3 Months until 28 Feb 2027/,
      ),
    ).toBeVisible();
  });

  it("TC-ADM-031-04 Change end date: not before the start, sends the card's modified, shown after the answer", async () => {
    let answered = false;
    serve(erp({ can_change_end_date: true }), () => {
      answered = true;
      return {
        data: mapPackageView(
          erp(
            { can_change_end_date: true },
            card({ end_date: "2027-03-31", ends_in_days: 105 }),
          ),
        ),
      };
    });
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "Change end date" }),
    );
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByLabelText("New end date");
    fireEvent.change(input, { target: { value: "2026-11-30" } });
    expect(
      within(dialog).getByText("The end date cannot be before the start date."),
    ).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "2027-03-31" } });
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(answered).toBe(true));
    expect(posts()[0][1].body).toEqual({
      endDate: "2027-03-31",
      expectedModified: "2026-12-01T10:42:40.118203",
    });
    expect(await screen.findByText("Ends in 105 days")).toBeVisible();
    expect(screen.getByText("31 Mar 2027")).toBeVisible();
  });

  it("TC-ADM-031-13 a package changed by someone else shows the latest and a message, and nothing is saved", async () => {
    let reads = 0;
    request.mockImplementation(
      async (path: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          throw new AppError({
            kind: "conflict",
            status: 409,
            code: "conflict",
          });
        reads += 1;
        return {
          data: mapPackageView(
            erp(
              { can_change_end_date: true },
              card({ end_date: reads > 1 ? "2027-04-30" : "2027-02-28" }),
            ),
          ),
        };
      },
    );
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: "Change end date" }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("New end date"), {
      target: { value: "2027-03-31" },
    });
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(/changed by someone else/),
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.getAllByText("30 Apr 2027").length).toBeGreaterThan(0),
    );
  });
});

describe("END-012 dietitian trial", () => {
  it("TC-END-012-22 the doctor's switch sends the wanted state and shows the answer", async () => {
    serve(erp({ can_set_trial: true }), () => ({
      data: mapPackageView(
        erp({ can_set_trial: true }, card({ nutritionist_trial: true })),
      ),
    }));
    const u = userEvent.setup();
    show();
    const toggle = await screen.findByRole("switch", {
      name: "Dietitian trial selected",
    });
    expect(toggle).not.toBeChecked();
    await u.click(toggle);
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({ selected: true });
    await waitFor(() => expect(screen.getByRole("switch")).toBeChecked());
  });

  it("TC-ADM-079-03 without the capability the trial is read-only text and no switch is drawn", async () => {
    serve(erp({}, card({ nutritionist_trial: true })));
    show();
    expect(await screen.findByText("Dietitian trial: Selected")).toBeVisible();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("TC-END-012-23 a trial that can't be switched on is disabled with the reason in our words", async () => {
    serve(
      erp(
        { can_set_trial: true },
        card({
          trial_selectable: false,
          trial_unavailable: "The nutritionist trial is already used.",
        }),
      ),
    );
    show();
    expect(await screen.findByRole("switch")).toBeDisabled();
    expect(
      screen.getByText("The dietitian trial is already used."),
    ).toBeVisible();
  });

  it("TC-ADM-031-50 Mark package completed asks first, sends the card's modified with a new Idempotency-Key, and shows Completed only after the ERP answers; Undo completion does the same the other way", async () => {
    const completed = erp(
      { can_undo: true, can_complete: false } as never,
      card({
        status: "Completed",
        ends_in_days: null,
        completed_at: "2027-02-10T05:30:00.000Z",
        completed_by_name: "Meera Shah",
      }),
    );
    serve(erp({ can_complete: true } as never), () => ({
      data: mapPackageView(completed),
    }));
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Mark package completed" }),
    );
    // Cancel: nothing is sent.
    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel" }),
    );
    expect(posts()).toHaveLength(0);
    await userEvent.click(
      screen.getByRole("button", { name: "Mark package completed" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Mark completed" }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    const [path, init] = posts()[0];
    expect(path).toBe("/api/patients/FXO-1/package/complete");
    expect(init.body).toEqual({
      expectedModified: "2026-12-01T10:42:40.118203",
    });
    expect(init.headers["Idempotency-Key"]).toBeTruthy();
    expect(
      await screen.findByText("Marked completed on 10 Feb by Meera Shah"),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Mark package completed" }),
    ).toBeNull();
  });

  it("TC-ADM-031-52 Undo completion asks first, sends the card's modified to undo-completion and shows the package Active again", async () => {
    const done = card({
      status: "Completed",
      ends_in_days: null,
      completed_at: "2027-02-10T05:30:00.000Z",
      completed_by_name: "Meera Shah",
    });
    serve(erp({ can_undo: true } as never, done), () => ({
      data: mapPackageView(erp({ can_complete: true } as never)),
    }));
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Undo completion" }),
    );
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Undo completion",
      }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/patients/FXO-1/package/undo-completion");
    expect(await screen.findByText("Ends in 74 days")).toBeVisible();
  });

  it("TC-ADM-031-51 without can_complete and can_undo there is no completion button; a refused completion says so and reloads the card", async () => {
    serve(erp());
    const first = show();
    await screen.findByText("Weight Loss 3 Months · 3 months");
    expect(
      screen.queryByRole("button", { name: /completed|Undo completion/ }),
    ).toBeNull();
    first.unmount();
    serve(erp({ can_complete: true } as never), () => {
      throw new AppError({ kind: "conflict", code: "conflict", status: 409 });
    });
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Mark package completed" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Mark completed" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This package can't be changed now",
    );
  });
});
