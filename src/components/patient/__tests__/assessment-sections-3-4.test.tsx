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
const opts = (...labels: string[]) =>
  labels.map((label, i) => ({ code: `o${i + 1}`, label }));
const section = (
  number: number,
  name: string,
  domain: string,
  questions: object[],
) => ({
  number,
  name,
  domain,
  questions,
  labs: [],
});
const questions = {
  version: 1,
  sections: [
    section(
      3,
      "Daily habits",
      "Physical function, lifestyle & eating behaviours",
      [
        q({
          code: "mobility",
          label: "Mobility & Physical Capacity",
          kind: "single",
          options: opts(
            "No limitation",
            "Some limitation",
            "Significant limitation",
            "Very limited",
          ),
        }),
        q({
          code: "sleep",
          label: "Sleep Quality",
          kind: "single",
          options: opts("Good sleep", "Mildly disrupted"),
        }),
        q({
          code: "patterns",
          label: "Specific Eating Patterns",
          kind: "multiple",
          options: opts(
            "Strong cravings",
            "Late-night eating",
            "Eating out or ordering in",
          ),
        }),
      ],
    ),
    section(4, "How you're feeling", "Mental health & motivation", [
      q({
        code: "readiness",
        label: "Readiness to Make Lasting Lifestyle Changes",
        kind: "single",
        options: opts(
          "Already making changes",
          "Ready",
          "Thinking about it",
          "Not ready yet",
        ),
      }),
      q({
        code: "stigma",
        label: "Have You Experienced Weight-related Discrimination or Stigma?",
        kind: "single",
        options: [
          { code: "yes", label: "Yes" },
          { code: "no", label: "No" },
        ],
      }),
      q({
        code: "confidence",
        label: "How Confident Are You in Achieving Your Weight Goals?",
        kind: "rating",
        options: [1, 2, 3, 4, 5].map((n) => ({
          code: String(n),
          label: String(n),
        })),
      }),
    ]),
  ],
};
const get = () => ({
  patient: "FXO-1",
  patient_name: "Meera Shah",
  status: "Awaiting patient",
  sections_done: 0,
  sex: "Female",
  answers: {
    mobility: null,
    sleep: null,
    patterns: null,
    readiness: null,
    stigma: null,
    confidence: null,
  },
  answers_modified: "tok-1",
  complete: {},
  badges: {},
  labs: {},
  score: null,
});
const open = async (canEdit = true) => {
  request.mockImplementation(async (_p: string, init?: { method?: string }) => {
    if (init?.method === "POST") {
      const { sections: _s, ...state } = mapAssessmentRecord(questions, get());
      void _s;
      return { data: { state, changedSections: [4] } };
    }
    return { data: mapAssessmentRecord(questions, get()) };
  });
  const u = userEvent.setup();
  renderWithProviders(
    <AssessmentRecordScreen canEdit={canEdit} patientId="FXO-1" />,
  );
  await screen.findByText("Meera Shah · Onboarding assessment");
  return u;
};

describe("ADM-022 sections 3 and 4", () => {
  it("TC-ADM-022-01 section 3 shows its questions in the ERP order with the FRD helpers; the eating patterns are optional checkboxes", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /3 Daily habits/ }));
    expect(
      screen.getByText("Think about a typical day over the past month."),
    ).toBeVisible();
    expect(
      screen.getByText("Select all that apply. If none fit, just continue."),
    ).toBeVisible();
    const mobility = screen.getByRole("radiogroup", {
      name: "Mobility & Physical Capacity",
    });
    expect(within(mobility).getAllByRole("radio")).toHaveLength(4);
    expect(
      screen.getByRole("checkbox", { name: "Strong cravings" }),
    ).not.toBeChecked();
    expect(screen.queryByRole("group", { name: "Strong cravings" })).toBeNull();
  });

  it("TC-ADM-022-02 section 4 shows the confidentiality note above its questions", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /4 How you're feeling/ }));
    const note = screen.getByText(
      "These questions are personal. The patient's answers are confidential and help the care team support them better.",
    );
    const first = screen.getByText(
      "Readiness to Make Lasting Lifestyle Changes",
    );
    expect(
      note.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("TC-ADM-022-03 readiness keeps the ERP's option order", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /4 How you're feeling/ }));
    const group = screen.getByRole("radiogroup", {
      name: "Readiness to Make Lasting Lifestyle Changes",
    });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((r) => r.parentElement?.textContent),
    ).toEqual([
      "Already making changes",
      "Ready",
      "Thinking about it",
      "Not ready yet",
    ]);
  });

  it("TC-ADM-022-04 the confidence rating is 1 to 5 with 'Not at all' and 'Very confident' at the ends", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /4 How you're feeling/ }));
    const group = screen.getByRole("radiogroup", {
      name: /How Confident Are You/,
    });
    expect(within(group).getAllByRole("radio")).toHaveLength(5);
    expect(within(group).getByText("Not at all")).toBeVisible();
    expect(within(group).getByText("Very confident")).toBeVisible();
  });

  it("TC-ADM-022-05 the stigma question has its helper; unanswered is neither Yes nor No, and the chosen answer is sent", async () => {
    const u = await open();
    await u.click(screen.getByRole("tab", { name: /4 How you're feeling/ }));
    expect(
      screen.getByText("For example at work, in medical care, or socially."),
    ).toBeVisible();
    const group = screen.getByRole("radiogroup", {
      name: /Weight-related Discrimination/,
    });
    expect(within(group).getByRole("radio", { name: "Yes" })).not.toBeChecked();
    expect(within(group).getByRole("radio", { name: "No" })).not.toBeChecked();
    await u.click(within(group).getByRole("radio", { name: "No" }));
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(request.mock.calls.some((c) => c[1]?.method === "POST")).toBe(
        true,
      ),
    );
    expect(
      request.mock.calls.find((c) => c[1]?.method === "POST")![1].body.answers,
    ).toEqual({ stigma: "no" });
  });

  it("TC-ADM-022-06 'Choose one of the options.' appears under the question that was refused", async () => {
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          throw new AppError({
            kind: "validation",
            status: 422,
            code: "validation_error",
            details: { fields: { sleep: "choice" } },
          });
        return { data: mapAssessmentRecord(questions, get()) };
      },
    );
    const u = userEvent.setup();
    renderWithProviders(<AssessmentRecordScreen canEdit patientId="FXO-1" />);
    await screen.findByText("Meera Shah · Onboarding assessment");
    await u.click(screen.getByRole("tab", { name: /3 Daily habits/ }));
    await u.click(
      within(
        screen.getByRole("radiogroup", { name: "Sleep Quality" }),
      ).getByRole("radio", { name: "Good sleep" }),
    );
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Choose one of the options.")).toBeVisible();
  });

  it("TC-ADM-022-07 without assessment.edit sections 3 and 4 are text", async () => {
    const u = await open(false);
    await u.click(screen.getByRole("tab", { name: /3 Daily habits/ }));
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    await u.click(screen.getByRole("tab", { name: /4 How you're feeling/ }));
    expect(screen.queryByRole("radio")).toBeNull();
  });
});
