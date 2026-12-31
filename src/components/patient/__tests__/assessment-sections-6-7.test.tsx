import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import AssessmentRecordScreen from "@/components/patient/assessment-record-screen";
import { mapAssessmentRecord } from "@/lib/patient/assessment-record";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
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

const num = (code: string, label: string, unit: string) => ({
  code,
  label,
  kind: "number",
  unit,
  units: [],
  low: 1,
  high: 100,
  female_only: [],
  options: [],
});
const lab = (
  code: string,
  label: string | null,
  unit: string | null,
  active = true,
) => ({
  code,
  label,
  unit,
  normal_range: null,
  active,
});
const questions = {
  version: 1,
  sections: [
    {
      number: 6,
      name: "Clinic only",
      domain: "Body composition (Fittr report)",
      questions: [num("body_fat", "Body fat percentage", "%")],
      labs: [],
    },
    {
      number: 7,
      name: "Lab results",
      domain: "Metabolic lab results",
      questions: [],
      labs: [
        lab("hba1c", "HbA1c", "%"),
        lab("glucose", "Fasting plasma glucose", "mg/dL"),
        lab("old", "Old marker", "U/L", false),
        lab("ghost", null, null, false),
      ],
    },
  ],
};
const get = (over: object = {}) => ({
  patient: "FXO-1",
  patient_name: "Meera Shah",
  status: "Pending clinic",
  sections_done: 5,
  sex: "Female",
  answers: { body_fat: null },
  answers_modified: "tok-1",
  complete: {},
  badges: {},
  labs: { old: { value: 4.2, measured_on: "2026-11-01" } },
  derived: { bmi: null, homa_ir: 2.4, smi: 7.2, waist_to_height: null },
  score: null,
  ...over,
});
const open = async (
  opts: { canEdit?: boolean; canRecordLabs?: boolean } = {},
) => {
  request.mockImplementation(async (_p: string, init?: { method?: string }) => {
    if (init?.method === "POST") {
      const { sections: _s, ...state } = mapAssessmentRecord(questions, get());
      void _s;
      return { data: { state, changedSections: [7] } };
    }
    return { data: mapAssessmentRecord(questions, get()) };
  });
  const u = userEvent.setup();
  renderWithProviders(
    <AssessmentRecordScreen
      canEdit={opts.canEdit ?? true}
      canRecordLabs={opts.canRecordLabs ?? true}
      patientId="FXO-1"
    />,
  );
  await screen.findByText("Meera Shah · Onboarding assessment");
  return u;
};
const post = () => request.mock.calls.find((c) => c[1]?.method === "POST");

describe("ADM-024 sections 6 and 7", () => {
  it("TC-ADM-024-01 section 6 shows its fields, the helper and the SMI the ERP worked out, read only", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /6 Clinic only/ }));
    expect(screen.getByLabelText("Body fat percentage")).toBeVisible();
    expect(
      screen.getByText(/Leave blank if the test was not done/),
    ).toBeVisible();
    expect(
      screen.getByText("SMI (calculated from height)").nextElementSibling,
    ).toHaveTextContent("7.2");
  });

  it("TC-ADM-024-02 section 7 lists the labs with their units and HOMA-IR from the ERP", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /7 Lab results/ }));
    expect(screen.getByLabelText("HbA1c (%)")).toBeVisible();
    expect(
      screen.getByLabelText("Fasting plasma glucose (mg/dL)"),
    ).toBeVisible();
    expect(
      screen.getByText(/HOMA-IR \(calculated\):/).parentElement,
    ).toHaveTextContent("2.4");
  });

  it("TC-ADM-024-03 without lab_value.record the lab boxes are read only and there is no date", async () => {
    const u = await open({ canRecordLabs: false });
    await u.click(screen.getByRole("tab", { name: /7 Lab results/ }));
    expect(
      screen.getByText("You do not have permission to enter lab values."),
    ).toBeVisible();
    expect(screen.getByLabelText("HbA1c (%)")).toHaveAttribute("readonly");
    expect(screen.queryByLabelText("Measured on")).toBeNull();
  });

  it("TC-ADM-024-04 a lab with no test is hidden; an inactive lab is read only with only Clear", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /7 Lab results/ }));
    expect(screen.queryByText(/ghost/i)).toBeNull();
    const old = screen.getByLabelText("Old marker (U/L)");
    expect(old).toHaveAttribute("readonly");
    expect(old).toHaveValue("4.2");
    expect(
      screen.getByText(
        "This lab is no longer in use. You can only clear its value.",
      ),
    ).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Clear value" }));
    expect(old).toHaveValue("");
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(post()).toBeTruthy());
    expect(post()![1].body.labs).toEqual({ old: null });
  });

  it("TC-ADM-024-05 values and the measured-on date are sent; an empty date sends none", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /7 Lab results/ }));
    await u.type(screen.getByLabelText("HbA1c (%)"), "6.1");
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(post()).toBeTruthy());
    expect(post()![1].body).toEqual({
      answers: {},
      labs: { hba1c: 6.1 },
      labsMeasuredOn: null,
      expectedModified: "tok-1",
    });
    cleanup();
    vi.clearAllMocks();
    const u2 = await open();
    await u2.click(screen.getByRole("tab", { name: /7 Lab results/ }));
    await u2.type(screen.getByLabelText("HbA1c (%)"), "6.1");
    fireEvent.change(screen.getByLabelText("Measured on"), {
      target: { value: "2026-12-01" },
    });
    await u2.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(post()).toBeTruthy());
    expect(post()![1].body.labsMeasuredOn).toBe("2026-12-01");
  });

  it("TC-ADM-024-06 the ERP's date refusal shows on the date field and the entries stay", async () => {
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          throw new AppError({
            kind: "validation",
            status: 422,
            code: "validation_error",
            details: {
              fields: { labs_measured_on: "future", glucose: "number" },
            },
          });
        return { data: mapAssessmentRecord(questions, get()) };
      },
    );
    const u = userEvent.setup();
    renderWithProviders(
      <AssessmentRecordScreen canEdit canRecordLabs patientId="FXO-1" />,
    );
    await screen.findByText("Meera Shah · Onboarding assessment");
    await u.click(screen.getByRole("tab", { name: /7 Lab results/ }));
    await u.type(screen.getByLabelText("HbA1c (%)"), "6.1");
    await u.type(screen.getByLabelText("Fasting plasma glucose (mg/dL)"), "x");
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("The date can't be in the future."),
    ).toBeVisible();
    expect(screen.getByText("Enter a number, zero or higher.")).toBeVisible();
    expect(screen.getByLabelText("HbA1c (%)")).toHaveValue("6.1");
    expect(
      screen.getByRole("img", { name: "7 Lab results, has errors to fix" }),
    ).toBeVisible();
  });
});
