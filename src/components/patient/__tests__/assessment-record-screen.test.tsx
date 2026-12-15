import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import AssessmentRecordScreen from "@/components/patient/assessment-record-screen";
import {
  answerText,
  mapAssessmentRecord,
} from "@/lib/patient/assessment-record";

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

const NAMES = [
  "About you",
  "Your health",
  "Daily habits",
  "How you're feeling",
  "Daily life",
  "Body composition",
  "Lab results",
];
const questions = {
  version: 1,
  sections: NAMES.map((name, i) => ({
    number: i + 1,
    name,
    domain: `Domain ${i + 1}`,
    questions:
      i === 0
        ? [
            {
              code: "height",
              label: "Height",
              kind: "number",
              unit: "cm",
              units: ["cm"],
              low: 100,
              high: 230,
              female_only: [],
              options: [],
            },
            {
              code: "goal",
              label: "Main goal",
              kind: "single",
              unit: null,
              units: [],
              low: null,
              high: null,
              female_only: [],
              options: [{ code: "lose", label: "Lose weight" }],
            },
            {
              code: "eats",
              label: "Eats",
              kind: "multiple",
              unit: null,
              units: [],
              low: null,
              high: null,
              female_only: [],
              options: [
                { code: "a", label: "Rice" },
                { code: "b", label: "Dal" },
              ],
            },
          ]
        : [],
    labs:
      i === 6
        ? [
            {
              code: "hba1c",
              label: "HbA1c",
              unit: "%",
              normal_range: "4-5.6",
              active: true,
            },
          ]
        : [],
  })),
};
const get = (over: object = {}) => ({
  patient: "FXO-0042",
  patient_name: "Rohan Desai",
  status: "Awaiting patient",
  sections_done: 2,
  sex: "Male",
  answers: { height: 172, goal: "lose", eats: ["a", "b"] },
  answers_modified: "2026-12-14 10:00:00.123456",
  complete: {
    "1": true,
    "2": false,
    "3": false,
    "4": false,
    "5": false,
    "6": false,
    "7": false,
  },
  badges: {
    "1": {
      at: "2026-12-08T05:00:00.000Z",
      by_name: "Rohan Desai",
      source: "Patient",
    },
    "2": {
      at: "2026-12-09T05:00:00.000Z",
      by_name: "Meera Iyer",
      source: "Clinic",
    },
    "3": null,
  },
  labs: { hba1c: { value: 6.1, measured_on: "2026-12-01" } },
  score: null,
  ...over,
});
const serve = (over: object = {}) =>
  request.mockResolvedValue({
    data: mapAssessmentRecord(questions, get(over)),
  });
const show = (canEdit = true) =>
  renderWithProviders(
    <AssessmentRecordScreen canEdit={canEdit} patientId="FXO-0042" />,
  );

describe("ADM-020 assessment record page", () => {
  it("TC-ADM-020-01 title with the patient's name and the status badge", async () => {
    serve();
    show();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Rohan Desai · Onboarding assessment",
      }),
    ).toBeVisible();
    expect(screen.getByText("Awaiting patient (2/5)")).toBeVisible();
    expect(request.mock.calls[0][0]).toBe("/api/patients/FXO-0042/assessment");
  });

  it("TC-ADM-020-02 eight tabs with their names and a green dot on complete sections only", async () => {
    serve();
    show();
    await screen.findByText("Rohan Desai · Onboarding assessment");
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual([
      "1 About you",
      "2 Your health",
      "3 Daily habits",
      "4 How you're feeling",
      "5 Daily life",
      "6 Body composition",
      "7 Lab results",
      "Review & score",
    ]);
    expect(screen.getAllByRole("img", { name: /, complete$/ })).toHaveLength(1);
    expect(
      within(tabs[0]).getByRole("img", { name: "1 About you, complete" }),
    ).toBeVisible();
  });

  it("TC-ADM-020-03 each section shows its header and the right source badge", async () => {
    serve();
    const u = userEvent.setup();
    show();
    expect(await screen.findByText("About you · Domain 1")).toBeVisible();
    expect(screen.getByText("Entered by patient · 08 Dec")).toBeVisible();
    await u.click(screen.getByRole("tab", { name: /2 Your health/ }));
    expect(
      screen.getByText("Updated by clinic · Meera Iyer · 09 Dec"),
    ).toBeVisible();
    await u.click(screen.getByRole("tab", { name: /3 Daily habits/ }));
    expect(screen.getByText("Not entered yet")).toBeVisible();
  });

  it("TC-ADM-020-09 answers read as text; unanswered shows 'Not answered'; labs show their value", async () => {
    serve({ answers: { height: 172, goal: null, eats: ["a", "b"] } });
    const u = userEvent.setup();
    show(false);
    expect(await screen.findByText("172 cm")).toBeVisible();
    expect(screen.getByText("Rice, Dal")).toBeVisible();
    expect(screen.getByText("Not answered")).toBeVisible();
    await u.click(screen.getByRole("tab", { name: /7 Lab results/ }));
    expect(screen.getByText("6.1 %")).toBeVisible();
  });

  it("TC-ADM-020-05 without assessment.edit there is no Save and a read-only note", async () => {
    serve();
    show(false);
    await screen.findByText("Rohan Desai · Onboarding assessment");
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(
      screen.getByText("You can view this assessment but not change it."),
    ).toBeVisible();
    cleanup();
    serve();
    show(true);
    await screen.findByText("Rohan Desai · Onboarding assessment");
    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
  });

  it("TC-ADM-020-06 an out-of-scope or unknown patient shows the generic not-found state and no data", async () => {
    request.mockRejectedValue(new AppError({ kind: "not_found", status: 404 }));
    show();
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.queryByText(/Onboarding assessment/)).toBeNull();
    expect(screen.getByRole("link", { name: "← Patients" })).toHaveAttribute(
      "href",
      "/patients",
    );
  });

  it("TC-ADM-020-07 '← Patients' returns to the list", async () => {
    serve();
    show();
    expect(
      await screen.findByRole("link", { name: "← Patients" }),
    ).toHaveAttribute("href", "/patients");
  });

  it("TC-ADM-020-08 a server error shows a retry and nothing editable", async () => {
    serve();
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 503 }),
    );
    const u = userEvent.setup();
    show();
    expect(
      await screen.findByText("We could not load the assessment."),
    ).toBeVisible();
    expect(screen.queryByRole("tab")).toBeNull();
    await u.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByText("Rohan Desai · Onboarding assessment"),
    ).toBeVisible();
  });

  it("TC-ADM-020-10 Review & score shows the score or 'No score yet.'", async () => {
    serve({
      score: {
        percent: 57,
        points: 44,
        max: 77,
        band: "High",
        provisional: false,
      },
    });
    const u = userEvent.setup();
    show();
    await u.click(await screen.findByRole("tab", { name: "Review & score" }));
    expect(screen.getByText("57%")).toBeVisible();
    expect(screen.getByText(/44 \/ 77 · High/)).toBeVisible();
  });

  it("TC-ADM-020-11 answerText handles numbers, choices and empty values", () => {
    const q = questions.sections[0].questions;
    const mapped = mapAssessmentRecord(questions, get()).sections[0].questions;
    expect(answerText(mapped[0], 172)).toBe("172 cm");
    expect(answerText(mapped[1], "lose")).toBe("Lose weight");
    expect(answerText(mapped[2], [])).toBe("");
    expect(answerText(mapped[0], null)).toBeNull();
    expect(q).toHaveLength(3);
  });
});
