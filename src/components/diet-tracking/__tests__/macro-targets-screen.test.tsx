import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import MacroTargetsScreen from "@/components/diet-tracking/macro-targets-screen";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const row = (id: string, name: string) => ({
  patientId: id,
  patientName: name,
});
const target = (over: object = {}) => ({
  calories: 1600,
  protein: 90,
  carbohydrate: 180,
  fat: 50,
  fibre: 25,
  effectiveFrom: "2026-12-08",
  setByName: "Raj Chauhan",
  template: null,
  ...over,
});
const templates = [
  {
    id: "T2",
    name: "1,800 kcal vegetarian",
    calories: 1800,
    protein: 100,
    carbohydrate: 220,
    fat: 55,
    fibre: 30,
  },
  {
    id: "T1",
    name: "1,400 kcal high-protein",
    calories: 1400,
    protein: 110,
    carbohydrate: 120,
    fat: 40,
    fibre: 28,
  },
];
const sevenDays = {
  target: 1600,
  message: null,
  days: [
    {
      date: "2026-12-02",
      calories: 1420,
      target: 1600,
      over: false,
      logged: true,
    },
    {
      date: "2026-12-03",
      calories: 0,
      target: 1600,
      over: false,
      logged: false,
    },
  ],
};
const recent = {
  empty: false,
  entries: [
    {
      id: "a1",
      date: "2026-12-08",
      mealName: "Breakfast",
      foodName: "Poha",
      quantity: 1,
      measure: "plate",
      calories: 270,
      protein: 6,
    },
  ],
};

type Opts = {
  hadConsult?: boolean;
  current?: object | null;
  notFound?: boolean;
};
const wire = ({
  hadConsult = true,
  current = target(),
  notFound = false,
}: Opts = {}) =>
  request.mockImplementation(
    async (url: string, opts?: { method?: string }) => {
      if (url.endsWith("/summary") || url.includes("/summary?"))
        return {
          data: {
            rows: [row("FXO-2", "Ravi Kumar"), row("FXO-1", "Asha Patel")],
          },
        };
      if (url === "/api/masters/diet-templates") return { data: templates };
      if (notFound)
        throw new AppError({ kind: "not_found", code: "not_found" });
      if (url.endsWith("/macro-targets") && opts?.method === "POST")
        return { data: { target: target(), warning: null } };
      if (url.endsWith("/macro-targets"))
        return {
          data: {
            current,
            history: current ? [current] : [],
            hadConsult,
            warning: null,
          },
        };
      if (url.endsWith("/last-seven-days")) return { data: sevenDays };
      if (url.endsWith("/recent-log")) return { data: recent };
      throw new Error(`unexpected ${url}`);
    },
  );
const posts = () =>
  request.mock.calls.filter(
    (c) => (c[1] as { method?: string } | undefined)?.method === "POST",
  );
const field = (label: string) =>
  screen.getByRole("textbox", { name: new RegExp(`^${label}`) });

describe("DIE-013 to DIE-017 macro targets", () => {
  it("TC-DIE-013-01 with no patient chosen the fields and Save are disabled and the dropdown lists Name · ID", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient={null} />);
    expect(
      await screen.findByRole("option", { name: "Ravi Kumar · FXO-2" }),
    ).toBeInTheDocument();
    expect(field("Calories")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save targets" })).toBeDisabled();
    expect(screen.getByText(/Pick a patient/)).toBeInTheDocument();
  });

  it("TC-DIE-013-02 a patient in the link is preselected with today's targets, the subtitle names them and the last save is shown", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    expect(field("Protein")).toHaveValue("90");
    expect(screen.getByText(/Asha Patel · targets drive/)).toBeInTheDocument();
    expect(
      screen.getByText("Last saved by Raj Chauhan on 08 Dec 2026"),
    ).toBeInTheDocument();
  });

  it("TC-DIE-013-03 a patient without a dietitian consult is blocked with the ERP's rule and nothing can be edited", async () => {
    wire({ hadConsult: false, current: null });
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    expect(
      await screen.findByText(
        "Book a dietitian consult first — this patient uses the general RDA guide.",
      ),
    ).toBeInTheDocument();
    expect(field("Calories")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save targets" })).toBeDisabled();
  });

  it("TC-DIE-013-04 a patient outside the care shows the not-available message", async () => {
    wire({ notFound: true });
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-9" />);
    expect(
      await screen.findByText("This patient is not available to you."),
    ).toBeInTheDocument();
  });

  it("TC-DIE-013-05 switching patient with unsaved changes asks first; Cancel keeps the patient and the typed value", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    await userEvent.clear(field("Calories"));
    await userEvent.type(field("Calories"), "1700");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: /Patient/ }),
      "FXO-2",
    );
    expect(
      await screen.findByText("Discard unsaved changes?"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(field("Calories")).toHaveValue("1700");
    expect(screen.getByRole("combobox", { name: /Patient/ })).toHaveValue(
      "FXO-1",
    );
  });

  it("TC-DIE-014-10 an empty or out-of-range field blocks Save with its message and sends nothing", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    await userEvent.clear(field("Protein"));
    await userEvent.clear(field("Fat"));
    await userEvent.type(field("Fat"), "9");
    await userEvent.click(screen.getByRole("button", { name: "Save targets" }));
    expect(
      await screen.findByText("This field is required."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Enter a whole number between 10 and 200."),
    ).toBeInTheDocument();
    expect(posts()).toHaveLength(0);
  });

  it("TC-DIE-014-11 the soft warning shows when macros are far from the calories and Save stays enabled", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    await userEvent.clear(field("Calories"));
    await userEvent.type(field("Calories"), "3000");
    expect(
      await screen.findByText(
        "Protein, carbohydrate and fat add up to 1530 kcal, which differs from the calorie target by 49%.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save targets" })).toBeEnabled();
  });

  it("TC-DIE-015-01 Apply template fills the five fields, says so, and saves nothing until Save; the template name is then sent", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    const apply = screen.getByRole("button", { name: "Apply template" });
    expect(apply).toBeDisabled();
    // Alphabetical: the 1,400 template comes before the 1,800 one.
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options.indexOf("1,400 kcal high-protein")).toBeLessThan(
      options.indexOf("1,800 kcal vegetarian"),
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: /Template/ }),
      "T1",
    );
    await userEvent.click(apply);
    expect(field("Calories")).toHaveValue("1400");
    expect(field("Fibre")).toHaveValue("28");
    expect(
      screen.getByText("Template applied — review, then save."),
    ).toBeInTheDocument();
    expect(posts()).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Save targets" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1]).toMatchObject({
      body: {
        calories: 1400,
        protein: 110,
        carbohydrate: 120,
        fat: 40,
        fibre: 28,
        template: "1,400 kcal high-protein",
      },
    });
  });

  it("TC-DIE-015-02 editing a number after applying a template sends no template name", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: /Template/ }),
      "T1",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Apply template" }),
    );
    await userEvent.clear(field("Fat"));
    await userEvent.type(field("Fat"), "45");
    await userEvent.click(screen.getByRole("button", { name: "Save targets" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(
      (posts()[0][1] as { body: { template: unknown } }).body.template,
    ).toBeNull();
  });

  it("TC-DIE-016-01 Save posts the whole numbers, shows the success message only after the ERP answers, and reloads the card", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    await userEvent.clear(field("Fibre"));
    await userEvent.type(field("Fibre"), "30");
    await userEvent.click(screen.getByRole("button", { name: "Save targets" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/patients/FXO-1/macro-targets");
    expect(posts()[0][1]).toMatchObject({
      body: {
        calories: 1600,
        protein: 90,
        carbohydrate: 180,
        fat: 50,
        fibre: 30,
        template: null,
      },
    });
    expect(
      await screen.findByText("Targets saved · patient app updated"),
    ).toBeInTheDocument();
  });

  it("TC-DIE-016-02 a failed save keeps the typed values and shows an error, never the success message", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() => expect(field("Calories")).toHaveValue("1600"));
    request.mockImplementation(
      async (url: string, opts?: { method?: string }) => {
        if (opts?.method === "POST")
          throw new AppError({ kind: "network", code: "network_error" });
        return { data: {} };
      },
    );
    await userEvent.clear(field("Fibre"));
    await userEvent.type(field("Fibre"), "30");
    await userEvent.click(screen.getByRole("button", { name: "Save targets" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(field("Fibre")).toHaveValue("30");
    expect(
      screen.queryByText("Targets saved · patient app updated"),
    ).not.toBeInTheDocument();
  });

  it("TC-DIE-017-01 the seven-day card shows the target line text and the recent log lists entries as Food (portion) · kcal · P g", async () => {
    wire();
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    expect(await screen.findByText(/Target 1600 kcal/)).toBeInTheDocument();
    expect(
      screen.getByText(/Red bar: more than 10% over target/),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Poha (1 plate) · 270 kcal · P 6 g"),
    ).toBeInTheDocument();
  });

  it("TC-DIE-017-02 a patient who never logged food gets No food logged yet on both cards", async () => {
    request.mockImplementation(async (url: string) => {
      if (url.includes("/summary"))
        return { data: { rows: [row("FXO-1", "Asha Patel")] } };
      if (url === "/api/masters/diet-templates") return { data: [] };
      if (url.endsWith("/macro-targets"))
        return {
          data: { current: null, history: [], hadConsult: true, warning: null },
        };
      if (url.endsWith("/last-seven-days"))
        return {
          data: { target: null, message: "No food logged yet.", days: [] },
        };
      return { data: { empty: true, entries: [] } };
    });
    renderWithProviders(<MacroTargetsScreen initialPatient="FXO-1" />);
    await waitFor(() =>
      expect(screen.getAllByText("No food logged yet.")).toHaveLength(2),
    );
    expect(screen.getByText("No targets saved yet.")).toBeInTheDocument();
  });
});
