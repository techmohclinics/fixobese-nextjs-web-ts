import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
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

const AREAS = [
  ["physical", "Physical activities"],
  ["work", "Work or daily responsibilities"],
  ["social", "Social life & relationships"],
  ["intimate", "Intimate life or sexual wellbeing"],
  ["emotional", "Emotional wellbeing & self-worth"],
];
const LEVELS = ["Not at all", "A little", "Quite a bit", "A great deal"];
const base = { unit: null, units: [], low: null, high: null, female_only: [] };
const questions = {
  version: 1,
  sections: [
    {
      number: 5,
      name: "Daily life",
      domain: "Quality of life impact",
      labs: [],
      questions: [
        ...AREAS.map(([code, label]) => ({
          ...base,
          code,
          label,
          kind: "single",
          options: LEVELS.map((l, i) => ({ code: `l${i + 1}`, label: l })),
        })),
        {
          ...base,
          code: "overall",
          label: "Overall Quality of Life Right Now",
          kind: "rating",
          options: [1, 2, 3, 4, 5].map((n) => ({
            code: String(n),
            label: String(n),
          })),
        },
      ],
    },
  ],
};
const get = (answers: object = {}) => ({
  patient: "FXO-1",
  patient_name: "Meera Shah",
  status: "Awaiting patient",
  sections_done: 0,
  sex: "Female",
  answers: {
    physical: null,
    work: null,
    social: null,
    intimate: null,
    emotional: null,
    overall: null,
    ...answers,
  },
  answers_modified: "tok-1",
  complete: {},
  badges: {},
  labs: {},
  score: null,
});
const open = async (canEdit = true, answers: object = {}) => {
  request.mockImplementation(async (_p: string, init?: { method?: string }) => {
    if (init?.method === "POST") {
      const { sections: _s, ...state } = mapAssessmentRecord(questions, get());
      void _s;
      return { data: { state, changedSections: [5] } };
    }
    return { data: mapAssessmentRecord(questions, get(answers)) };
  });
  const u = userEvent.setup();
  renderWithProviders(
    <AssessmentRecordScreen canEdit={canEdit} patientId="FXO-1" />,
  );
  await screen.findByText("Meera Shah · Onboarding assessment");
  await u.click(screen.getByRole("tab", { name: /5 Daily life/ }));
  return u;
};

describe("ADM-023 section 5 daily life grid", () => {
  it("TC-ADM-023-01 five rows by four columns with one radio group per row", async () => {
    await open();
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .slice(1)
        .map((h) => h.textContent),
    ).toEqual(LEVELS);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(5);
    for (const row of rows)
      expect(within(row).getAllByRole("radio")).toHaveLength(4);
    expect(
      screen.getByText(
        "Think about the past month. Choose one option for each area.",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-023-02 the counter reads 'N of 5 areas rated' and updates at once", async () => {
    const u = await open();
    expect(screen.getByText("0 of 5 areas rated")).toBeVisible();
    for (const [i, [, label]] of AREAS.slice(0, 3).entries())
      await u.click(
        screen.getByRole("radio", { name: `${label}: ${LEVELS[i]}` }),
      );
    expect(screen.getByText("3 of 5 areas rated")).toBeVisible();
  });

  it("TC-ADM-023-03 only one choice per row, and the choices are sent as answers", async () => {
    const u = await open();
    await u.click(
      screen.getByRole("radio", { name: "Physical activities: Not at all" }),
    );
    await u.click(
      screen.getByRole("radio", { name: "Physical activities: A little" }),
    );
    expect(
      screen.getByRole("radio", { name: "Physical activities: Not at all" }),
    ).not.toBeChecked();
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(request.mock.calls.some((c) => c[1]?.method === "POST")).toBe(
        true,
      ),
    );
    expect(
      request.mock.calls.find((c) => c[1]?.method === "POST")![1].body.answers,
    ).toEqual({ physical: "l2" });
  });

  it("TC-ADM-023-04 the overall rating is 1 to 5 with 'Very poor' and 'Excellent' at the ends", async () => {
    await open();
    const group = screen.getByRole("radiogroup", {
      name: "Overall Quality of Life Right Now",
    });
    expect(within(group).getAllByRole("radio")).toHaveLength(5);
    expect(within(group).getByText("Very poor")).toBeVisible();
    expect(within(group).getByText("Excellent")).toBeVisible();
  });

  it("TC-ADM-023-05 every cell is a named radio and each row shares one group, so the arrow keys work", async () => {
    await open();
    const row = screen.getByRole("radio", {
      name: "Work or daily responsibilities: A little",
    });
    const sameRow = screen.getAllByRole("radio", {
      name: /^Work or daily responsibilities:/,
    });
    expect(new Set(sameRow.map((r) => (r as HTMLInputElement).name)).size).toBe(
      1,
    );
    expect((row as HTMLInputElement).name).not.toBe(
      (
        screen.getByRole("radio", {
          name: "Physical activities: A little",
        }) as HTMLInputElement
      ).name,
    );
  });

  it("TC-ADM-023-06 without assessment.edit the grid is not drawn; the answers read as text", async () => {
    await open(false, { physical: "l3" });
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("Quite a bit")).toBeVisible();
  });
});
