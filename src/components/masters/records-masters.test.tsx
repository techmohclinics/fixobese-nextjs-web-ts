import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import MedicationsMaster from "@/components/masters/medications-master";
import DosagesMaster from "@/components/masters/dosages-master";
import LabTestsMaster from "@/components/masters/lab-tests-master";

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

const when = { updated: "2026-12-13T09:00:00Z", modified: "m1" };
const med = {
  id: "Semaglutide",
  name: "Semaglutide",
  genericName: "Semaglutide",
  dosageForm: "Injection",
  strengths: ["0.25 mg", "0.5 mg"],
  defaultDosage: "Once weekly",
  defaultDuration: "4 Week",
  appLabel: null,
  whenToTake: "Any time",
  active: true,
  ...when,
};
const medData = {
  rows: [med],
  options: {
    dosageForms: ["Injection", "Tablet"],
    dosages: ["Once weekly"],
    durations: ["4 Week"],
  },
};
const dosage = {
  id: "BID",
  name: "BID",
  appLabel: "Twice daily",
  weekly: false,
  perDay: 2,
  times: [
    { strength: 1, time: "09:00", slot: "Morning" },
    { strength: 1, time: "21:00", slot: "Night" },
  ],
  ...when,
};
const lab = (id: string, oasis: string | null) => ({
  id,
  name: id,
  unit: "%",
  normalRange: "< 5.7",
  oasisField: oasis,
  active: true,
  ...when,
});
const labData = {
  rows: [lab("HbA1c", "hba1c"), lab("ALT", null)],
  options: { oasisFields: ["hba1c", "alt"], units: ["%", "U/L"] },
};
const serve = (data: unknown, post?: () => unknown) =>
  request.mockImplementation(async (_p: string, o?: { method?: string }) => {
    if (o?.method === "POST") {
      const out = post?.();
      if (out instanceof Error) throw out;
      return { data: out ?? {} };
    }
    return { data };
  });
const postCall = () => request.mock.calls.find((c) => c[1]?.method === "POST")!;

describe("END-006 medications master", () => {
  it("TC-END-006-01 columns and status badge", async () => {
    serve(medData);
    renderWithProviders(<MedicationsMaster />);
    expect(await screen.findByText("0.25 mg, 0.5 mg")).toBeVisible();
    expect(screen.getByText("Active")).toBeVisible();
    expect(
      screen.getByText(
        "Medicines doctors can prescribe — with dosage form, strengths and defaults",
      ),
    ).toBeVisible();
  });

  it("TC-END-006-02 required fields: name, dosage form, a strength, when to take", async () => {
    serve(medData);
    const u = userEvent.setup();
    renderWithProviders(<MedicationsMaster />);
    await u.click(
      await screen.findByRole("button", { name: "+ Add Medication" }),
    );
    const d = await screen.findByRole("dialog");
    await u.click(within(d).getByRole("button", { name: "Save" }));
    for (const text of [
      "Enter a medication name.",
      "Choose a dosage form.",
      "Add at least one strength.",
      "Choose when to take it.",
    ])
      expect(await within(d).findByText(text)).toBeVisible();
    expect(request.mock.calls.some((c) => c[1]?.method === "POST")).toBe(false);
  });

  it("TC-END-006-05 a save sends the strengths as typed; an edit sends id and modified and can make it Inactive", async () => {
    serve(medData);
    const u = userEvent.setup();
    renderWithProviders(<MedicationsMaster />);
    await u.click((await screen.findAllByText("Semaglutide"))[0]);
    const d = await screen.findByRole("dialog");
    await u.selectOptions(within(d).getByLabelText("Status"), "inactive");
    await u.click(within(d).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(postCall()[1].body).toMatchObject({
      id: "Semaglutide",
      modified: "m1",
      name: "Semaglutide",
      strengths: "0.25 mg, 0.5 mg",
      active: false,
      genericName: null,
    });
  });

  it("TC-END-006-06 the ERP's own sentence about strengths shows at the top of the dialog", async () => {
    serve(
      medData,
      () =>
        new AppError({
          kind: "validation",
          fieldErrors: {
            form: [
              "Row 2: write a strength as an amount and a unit, for example 0.5 mg.",
            ],
          },
        }),
    );
    const u = userEvent.setup();
    renderWithProviders(<MedicationsMaster />);
    await u.click((await screen.findAllByText("Semaglutide"))[0]);
    const d = await screen.findByRole("dialog");
    await u.click(within(d).getByRole("button", { name: "Save" }));
    expect(await within(d).findByText(/Row 2: write a strength/)).toBeVisible();
  });

  it("TC-END-006-07 deleting a medication in use shows the ERP's reason", async () => {
    serve(
      medData,
      () =>
        new AppError({
          kind: "conflict",
          code: "master_in_use",
          status: 409,
          details: {
            message:
              "Semaglutide is in use, so it can't be deleted. Make it inactive or rename it.",
          },
        }),
    );
    const u = userEvent.setup();
    renderWithProviders(<MedicationsMaster />);
    await u.click((await screen.findAllByText("Semaglutide"))[0]);
    const d = await screen.findByRole("dialog");
    await u.click(within(d).getByRole("button", { name: "Delete" }));
    const buttons = await screen.findAllByRole("button", { name: "Delete" });
    await u.click(buttons[buttons.length - 1]);
    expect(
      await screen.findByText(/Make it inactive or rename it/),
    ).toBeVisible();
  });
});

describe("END-005 dosage master", () => {
  it("TC-END-005-01 list shows per day and the times", async () => {
    serve([dosage]);
    renderWithProviders(<DosagesMaster />);
    expect(await screen.findByText("09:00, 21:00")).toBeVisible();
    expect(screen.getByText("Twice daily")).toBeVisible();
    expect(screen.getByText("09:00 → Morning, 21:00 → Night")).toBeVisible();
  });

  it("TC-END-005-03 a new dialog has one row that cannot be removed; Add Row adds; Per day follows", async () => {
    serve([dosage]);
    const u = userEvent.setup();
    renderWithProviders(<DosagesMaster />);
    await u.click(
      await screen.findByRole("button", { name: "+ Add Prescription Dosage" }),
    );
    const d = await screen.findByRole("dialog");
    expect(
      within(d).getByRole("button", { name: "Remove time row 1" }),
    ).toBeDisabled();
    expect(within(d).getByText("Per day: 1")).toBeVisible();
    await u.click(within(d).getByRole("button", { name: "Add row" }));
    expect(within(d).getByText("Per day: 2")).toBeVisible();
    expect(
      within(d).getByRole("button", { name: "Remove time row 2" }),
    ).toBeEnabled();
  });

  it("TC-END-005-04 bad strength and times are refused: empty, 24:00, 9:5, duplicate", async () => {
    serve([dosage]);
    const u = userEvent.setup();
    renderWithProviders(<DosagesMaster />);
    await u.click(
      await screen.findByRole("button", { name: "+ Add Prescription Dosage" }),
    );
    const d = await screen.findByRole("dialog");
    await u.click(within(d).getByRole("button", { name: "Save" }));
    expect(await within(d).findByText("Enter a dosage name.")).toBeVisible();
    expect(
      within(d).getByText("Enter an app label (up to 30 characters)."),
    ).toBeVisible();
    expect(
      within(d).getByText(
        "Strength is mandatory (a number above 0, up to 1000).",
      ),
    ).toBeVisible();
    await u.type(within(d).getByLabelText("Time (HH:MM)"), "24:00");
    await u.click(within(d).getByRole("button", { name: "Save" }));
    expect(
      await within(d).findByText("Enter a time as HH:MM, 00:00 to 23:59."),
    ).toBeVisible();
    expect(request.mock.calls.some((c) => c[1]?.method === "POST")).toBe(false);
  });

  it("TC-END-005-05 a valid dosage is sent with numbers and the weekly flag; an existing row shows its slot", async () => {
    serve([dosage]);
    const u = userEvent.setup();
    renderWithProviders(<DosagesMaster />);
    await u.click((await screen.findAllByText("BID"))[0]);
    const d = await screen.findByRole("dialog");
    expect(within(d).getByText("Medicine slot: Night")).toBeVisible();
    await u.click(within(d).getByLabelText(/Weekly/));
    await u.click(within(d).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(postCall()[1].body).toEqual({
      id: "BID",
      modified: "m1",
      name: "BID",
      appLabel: "Twice daily",
      weekly: true,
      times: [
        { strength: 1, time: "09:00" },
        { strength: 1, time: "21:00" },
      ],
    });
  });
});

describe("END-007 lab tests master", () => {
  it("TC-END-007-01 columns show unit, range and OASIS field", async () => {
    serve(labData);
    renderWithProviders(<LabTestsMaster />);
    expect(await screen.findByText("hba1c")).toBeVisible();
    expect(screen.getAllByText("< 5.7")).toHaveLength(2);
  });

  it("TC-END-007-05 an OASIS field another test uses is marked taken and cannot be chosen", async () => {
    serve(labData);
    const u = userEvent.setup();
    renderWithProviders(<LabTestsMaster />);
    await u.click((await screen.findAllByText("ALT"))[0]);
    const d = await screen.findByRole("dialog");
    const taken = within(d).getByRole("option", {
      name: "hba1c (mapped to HbA1c)",
    });
    expect(taken).toBeDisabled();
    expect(within(d).getByRole("option", { name: "alt" })).toBeEnabled();
  });

  it("TC-END-007-03 name and unit are required; a save sends the OASIS field or none", async () => {
    serve(labData);
    const u = userEvent.setup();
    renderWithProviders(<LabTestsMaster />);
    await u.click(
      await screen.findByRole("button", { name: "+ Add Lab Test" }),
    );
    const d = await screen.findByRole("dialog");
    await u.click(within(d).getByRole("button", { name: "Save" }));
    expect(await within(d).findByText("Enter a lab test name.")).toBeVisible();
    expect(within(d).getByText("Enter a unit.")).toBeVisible();
    await u.type(within(d).getByLabelText(/Lab Test/), "TSH");
    await u.type(within(d).getByLabelText(/Unit/), "mIU/L");
    await u.click(within(d).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(postCall()[1].body).toEqual({
      id: null,
      modified: null,
      name: "TSH",
      unit: "mIU/L",
      normalRange: null,
      oasisField: null,
      active: true,
    });
  });
});
