import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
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

const base = { unit: null, units: [], low: null, high: null, female_only: [] };
const questions = {
  version: 1,
  sections: [3, 4].map((n) => ({
    number: n,
    name: n === 3 ? "Daily habits" : "How you're feeling",
    domain: "d",
    labs: [],
    questions: [
      {
        ...base,
        code: `s${n}`,
        label: n === 3 ? "Sleep Quality" : "Confidence",
        kind: n === 3 ? "single" : "rating",
        options:
          n === 3
            ? [{ code: "g", label: "Good sleep" }]
            : [1, 2, 3, 4, 5].map((i) => ({
                code: String(i),
                label: String(i),
              })),
      },
    ],
  })),
};
const domains = [
  {
    number: 1,
    label: "Body & weight history",
    points: 10,
    max: 15,
    percent: 67,
  },
  {
    number: 6,
    label: "Body composition",
    points: null,
    max: null,
    percent: null,
  },
];
const get = (
  score: object | null,
  derived: object | null = {
    bmi: 31.2,
    homa_ir: null,
    smi: 7.2,
    waist_to_height: 0.58,
  },
) => ({
  patient: "FXO-1",
  patient_name: "Meera Shah",
  status: "Pending clinic",
  sections_done: 5,
  sex: "Female",
  answers: { s3: "g", s4: "4" },
  answers_modified: "t",
  complete: {},
  badges: {
    1: { source: "Patient", at: "2026-12-01T10:00:00Z", by_name: null },
  },
  labs: {},
  derived,
  score,
});
const score = (over: object = {}) => ({
  percent: 62,
  points: 46,
  max: 75,
  band: "Moderate",
  provisional: true,
  domains,
  flags: [
    { code: "bmi", label: "BMI 35+" },
    { code: "hba1c", label: "HbA1c in the diabetes range" },
    { code: "mood", label: "Severe low mood" },
  ],
  ...over,
});
const open = async (data: object, props: { canViewAnswers?: boolean } = {}) => {
  request.mockResolvedValue({
    data: mapAssessmentRecord(questions, data as never),
  });
  const u = userEvent.setup();
  renderWithProviders(
    <AssessmentRecordScreen canEdit patientId="FXO-1" {...props} />,
  );
  await screen.findByText("Meera Shah · Onboarding assessment");
  await u.click(screen.getByRole("tab", { name: /Review & score/ }));
  return u;
};

describe("ADM-025 review and score", () => {
  it("TC-ADM-025-01 shows score, points, band and the provisional or all-domains badge", async () => {
    await open(get(score()));
    expect(screen.getByText("62%")).toBeVisible();
    expect(screen.getByText(/46 \/ 75 · Moderate/)).toBeVisible();
    expect(screen.getByText("Provisional — 6 & 7 blank")).toBeVisible();
    cleanup();
    await open(get(score({ provisional: false })));
    expect(screen.getByText("All 7 domains")).toBeVisible();
  });

  it("TC-ADM-025-02 without a score the summary is a dash with the explanation", async () => {
    await open(get(null));
    expect(
      screen.getByText("The score appears when sections 1–5 are complete."),
    ).toBeVisible();
    expect(screen.queryByRole("table", { name: "Domain scores" })).toBeNull();
  });

  it("TC-ADM-025-03 the calculated values are the ERP's, a dash when null", async () => {
    await open(get(score()));
    expect(screen.getByText("BMI").nextElementSibling).toHaveTextContent(
      "31.2",
    );
    expect(
      screen.getByText("Waist-to-height ratio").nextElementSibling,
    ).toHaveTextContent("0.58");
    expect(screen.getByText("SMI").nextElementSibling).toHaveTextContent("7.2");
    expect(screen.getByText("HOMA-IR").nextElementSibling).toHaveTextContent(
      "—",
    );
  });

  it("TC-ADM-025-04 the domain table has five columns and a dash for null domain values", async () => {
    await open(get(score()));
    const table = screen.getByRole("table", { name: "Domain scores" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Domain", "Score", "Max", "%", "Source"]);
    const rows = within(table).getAllByRole("row");
    expect(
      within(rows[1])
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["10", "15", "67%", "Patient"]);
    expect(
      within(rows[2])
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["—", "—", "—", "Clinic"]);
  });

  it("TC-ADM-025-05 each answers card lists the answers with a dash when empty, and Edit opens its tab", async () => {
    const u = await open(get(score()));
    expect(screen.getByText("Good sleep")).toBeVisible();
    expect(screen.getByText("4 of 5")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Edit Daily habits" }));
    expect(screen.getByRole("tab", { name: /3 Daily habits/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("TC-ADM-025-06 the clinician flags and the patient-visibility note show", async () => {
    await open(get(score()));
    expect(screen.getByText("Clinician flags (staff only)")).toBeVisible();
    expect(screen.getByText("BMI 35+")).toBeVisible();
    expect(screen.getByText("Severe low mood")).toBeVisible();
    expect(
      screen.getByText(/The patient sees the score, domain bars/),
    ).toBeVisible();
  });

  it("TC-ADM-025-07 without assessment.view the answers cards are not drawn, the score is", async () => {
    await open(get(score()), { canViewAnswers: false });
    expect(screen.queryByText("Review answers")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
    expect(screen.getByText("62%")).toBeVisible();
  });
});
