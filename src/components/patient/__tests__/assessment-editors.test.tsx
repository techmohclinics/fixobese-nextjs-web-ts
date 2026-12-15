import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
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

const q = (over: object) => ({
  unit: null,
  units: [],
  low: null,
  high: null,
  female_only: [],
  options: [],
  ...over,
});
const questions = {
  version: 1,
  sections: [
    {
      number: 1,
      name: "About you",
      domain: "Body measurements & weight history",
      questions: [
        q({
          code: "weight",
          label: "Current Weight",
          kind: "number",
          unit: "kg",
          units: ["kg", "lb"],
          low: 30,
          high: 300,
        }),
        q({
          code: "height",
          label: "Height",
          kind: "number",
          unit: "cm",
          units: ["cm", "ft"],
          low: 100,
          high: 230,
        }),
        q({
          code: "change",
          label: "Weight Change",
          kind: "single",
          options: [
            { code: "stable", label: "Stable or lost weight" },
            { code: "g15", label: "Gained 1–5 kg" },
          ],
        }),
      ],
      labs: [],
    },
    {
      number: 2,
      name: "Your health",
      domain: "Obesity-related health conditions",
      questions: [
        q({
          code: "conditions",
          label: "Do You Have Any of These Conditions?",
          kind: "multiple",
          female_only: ["pcos"],
          options: [
            { code: "t2d", label: "Type 2 diabetes" },
            { code: "pcos", label: "PCOS" },
            { code: "gerd", label: "Acid reflux" },
          ],
        }),
      ],
      labs: [],
    },
  ],
};
const get = (over: object = {}) => ({
  patient: "FXO-1",
  patient_name: "Meera Shah",
  status: "Awaiting patient",
  sections_done: 0,
  sex: "Female",
  answers: { weight: null, height: null, change: null, conditions: null },
  answers_modified: "tok-1",
  complete: { "1": false, "2": false },
  badges: {},
  labs: {},
  score: null,
  ...over,
});
const saved = () => {
  const { sections: _sections, ...state } = mapAssessmentRecord(
    questions,
    get({ answers_modified: "tok-2", complete: { "1": true, "2": false } }),
  );
  void _sections;
  return { data: { state, changedSections: [1] } };
};
const open = async (
  opts: { sex?: string; canEditSex?: boolean; canEdit?: boolean } = {},
) => {
  request.mockImplementation(
    async (path: string, init?: { method?: string }) =>
      init?.method === "POST"
        ? saved()
        : {
            data: mapAssessmentRecord(
              questions,
              get({ sex: opts.sex ?? "Female" }),
            ),
          },
  );
  const u = userEvent.setup();
  renderWithProviders(
    <AssessmentRecordScreen
      canEdit={opts.canEdit ?? true}
      canEditSex={opts.canEditSex ?? false}
      patientId="FXO-1"
    />,
  );
  await screen.findByText("Meera Shah · Onboarding assessment");
  return u;
};
const post = () => request.mock.calls.find((c) => c[1]?.method === "POST");

describe("ADM-021 sections 1 and 2 editors", () => {
  it("TC-ADM-021-02 typing weight in lb stores kg, shows the stored value and sends kg; the title turns Not Saved", async () => {
    const u = await open();
    await u.selectOptions(
      screen.getByLabelText("Unit for Current Weight"),
      "lb",
    );
    await u.type(screen.getByLabelText("Current Weight"), "220.462");
    expect(screen.getByText("Stored as 100 kg")).toBeVisible();
    expect(screen.getByText("Not Saved")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(post()).toBeTruthy());
    expect(post()![1].body).toEqual({
      answers: { weight: 100 },
      expectedModified: "tok-1",
    });
  });

  it("TC-ADM-021-03 height in ft and in is sent in cm", async () => {
    const u = await open();
    await u.selectOptions(screen.getByLabelText("Unit for Height"), "ft");
    await u.type(screen.getByLabelText("Height"), "5");
    await u.type(screen.getByLabelText("Inches for Height"), "7");
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(post()).toBeTruthy());
    expect(post()![1].body.answers).toEqual({ height: 170.2 });
  });

  it("TC-ADM-021-01 Male hides PCOS; sex is sent only when the person may change it", async () => {
    const u = await open({ canEditSex: true });
    await u.click(screen.getByRole("tab", { name: /2 Your health/ }));
    expect(screen.getByText("PCOS")).toBeVisible();
    await u.click(screen.getByRole("tab", { name: /1 About you/ }));
    await u.click(screen.getByRole("radio", { name: "Male" }));
    await u.click(screen.getByRole("tab", { name: /2 Your health/ }));
    expect(screen.queryByText("PCOS")).toBeNull();
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(post()).toBeTruthy());
    expect(post()![1].body).toEqual({
      answers: {},
      sex: "Male",
      expectedModified: "tok-1",
    });
    cleanup();
    vi.clearAllMocks();
    await open({ canEditSex: false });
    expect(screen.getByRole("radio", { name: "Male" })).toBeDisabled();
    expect(
      screen.getByText("Taken from the patient's profile (Gender)."),
    ).toBeVisible();
  });

  it("TC-ADM-021-05 a single-choice question offers exactly the listed options", async () => {
    await open();
    const group = screen.getByRole("radiogroup", { name: "Weight Change" });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((r) => r.parentElement?.textContent),
    ).toEqual(["Stable or lost weight", "Gained 1–5 kg"]);
  });

  it("TC-ADM-021-06 conditions are Yes/No pairs; unanswered is neither, and answering one makes the rest No", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /2 Your health/ }));
    const diabetes = screen.getByRole("group", { name: "Type 2 diabetes" });
    const reflux = screen.getByRole("group", { name: "Acid reflux" });
    expect(
      within(diabetes).getByRole("radio", { name: "Yes" }),
    ).not.toBeChecked();
    expect(
      within(diabetes).getByRole("radio", { name: "No" }),
    ).not.toBeChecked();
    await u.click(within(diabetes).getByRole("radio", { name: "Yes" }));
    expect(within(reflux).getByRole("radio", { name: "No" })).toBeChecked();
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(post()).toBeTruthy());
    expect(post()![1].body.answers).toEqual({ conditions: ["t2d"] });
  });

  it("TC-ADM-021-04 the ERP's range refusal shows 'Enter a number from 30 to 300 kg.' on the field and marks the tab", async () => {
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          throw new AppError({
            kind: "validation",
            status: 422,
            code: "validation_error",
            details: { fields: { weight: "range" } },
          });
        return { data: mapAssessmentRecord(questions, get()) };
      },
    );
    const u = userEvent.setup();
    renderWithProviders(<AssessmentRecordScreen canEdit patientId="FXO-1" />);
    await screen.findByText("Meera Shah · Onboarding assessment");
    await u.type(screen.getByLabelText("Current Weight"), "29");
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Enter a number from 30 to 300 kg."),
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "1 About you, has errors to fix" }),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Nothing was saved. Fix the marked answers and save again.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Not Saved")).toBeVisible();
  });

  it("TC-ADM-021-07 after a save the dot shows, the changes clear and the badge returns", async () => {
    const u = await open();
    await u.type(screen.getByLabelText("Current Weight"), "80");
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved")).toBeVisible();
    expect(screen.queryByText("Not Saved")).toBeNull();
    expect(
      screen.getByRole("img", { name: "1 About you, complete" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("TC-ADM-021-08 without assessment.edit the answers are text, with no controls", async () => {
    await open({ canEdit: false });
    expect(screen.queryByLabelText("Current Weight")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    for (const radio of screen.queryAllByRole("radio"))
      expect(radio).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("TC-ADM-021-10 a conflict says someone else changed it, and keeps the changes", async () => {
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          throw new AppError({
            kind: "conflict",
            status: 409,
            code: "conflict",
          });
        return { data: mapAssessmentRecord(questions, get()) };
      },
    );
    const u = userEvent.setup();
    renderWithProviders(<AssessmentRecordScreen canEdit patientId="FXO-1" />);
    await screen.findByText("Meera Shah · Onboarding assessment");
    await u.type(screen.getByLabelText("Current Weight"), "80");
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText(
        /Someone else changed this assessment since you opened it/,
      ),
    ).toBeVisible();
    expect(screen.getByLabelText("Current Weight")).toHaveValue("80");
  });
});
