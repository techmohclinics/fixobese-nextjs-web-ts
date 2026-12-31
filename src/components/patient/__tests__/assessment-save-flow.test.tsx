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

const base = { unit: null, units: [], low: null, high: null, female_only: [] };
const single = (code: string, label: string) => ({
  ...base,
  code,
  label,
  kind: "single",
  options: [
    { code: "a", label: "Alpha" },
    { code: "b", label: "Beta" },
  ],
});
const questions = {
  version: 1,
  sections: [
    {
      number: 3,
      name: "Daily habits",
      domain: "d",
      labs: [],
      questions: [single("sleep", "Sleep Quality")],
    },
    {
      number: 4,
      name: "Feeling",
      domain: "d",
      labs: [],
      questions: [single("mood", "Mood")],
    },
  ],
};
const get = (score: object | null = null) => ({
  patient: "FXO-1",
  patient_name: "Meera Shah",
  status: "Pending clinic",
  sections_done: 2,
  sex: "Female",
  answers: { sleep: null, mood: null },
  answers_modified: "tok-1",
  complete: {},
  badges: {},
  labs: {},
  score,
});
const sc = {
  percent: 57,
  points: 44,
  max: 77,
  band: "High",
  provisional: false,
  domains: [],
  flags: [],
};
const open = async (onPost: (init: { body: unknown }) => unknown) => {
  request.mockImplementation(
    async (_p: string, init?: { method?: string; body?: unknown }) => {
      if (init?.method === "POST") return onPost(init as { body: unknown });
      return { data: mapAssessmentRecord(questions, get()) };
    },
  );
  const u = userEvent.setup();
  renderWithProviders(<AssessmentRecordScreen canEdit patientId="FXO-1" />);
  await screen.findByText("Meera Shah · Onboarding assessment");
  await u.click(screen.getByRole("tab", { name: /3 Daily habits/ }));
  return u;
};
const ok = (score: object | null, changed = [3]) => {
  const { sections: _s, ...state } = mapAssessmentRecord(
    questions,
    get(score) as never,
  );
  void _s;
  return { data: { state, changedSections: changed } };
};
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("ADM-026 save flow", () => {
  it("TC-ADM-026-01 only the changed answers go with the token, and nothing is shown as saved before the answer", async () => {
    let release: (v: unknown) => void = () => {};
    const u = await open(() => new Promise((r) => (release = r)));
    await u.click(
      within(
        screen.getByRole("radiogroup", { name: "Sleep Quality" }),
      ).getByRole("radio", { name: "Beta" }),
    );
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.queryByText(/^Saved/)).toBeNull();
    expect(posts()[0][1].body).toEqual({
      answers: { sleep: "b" },
      expectedModified: "tok-1",
    });
    release(ok(null));
    await screen.findByText("Saved");
  });

  it("TC-ADM-026-02 a score in the answer gives 'Saved · OASIS N% (band)'", async () => {
    const u = await open(() => ok(sc));
    await u.click(screen.getByRole("radio", { name: "Alpha" }));
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved · OASIS 57% (High)")).toBeVisible();
    expect(screen.queryByText("Not Saved")).toBeNull();
  });

  it("TC-ADM-026-03 Save with nothing changed sends nothing and says so", async () => {
    const u = await open(() => ok(null));
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("No changes to save")).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-026-04 a conflict opens a dialog, the entries stay until Reload drops them", async () => {
    const u = await open(() => {
      throw new AppError({ kind: "conflict", status: 409, code: "conflict" });
    });
    await u.click(screen.getByRole("radio", { name: "Beta" }));
    await u.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText("This assessment was changed"),
    ).toBeVisible();
    expect(
      screen.getByRole("radio", { name: "Beta", hidden: true }),
    ).toBeChecked();
    await u.click(within(dialog).getByRole("button", { name: "Reload" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await screen.findByRole("radio", { name: "Beta" });
    expect(screen.getByRole("radio", { name: "Beta" })).not.toBeChecked();
  });

  it("TC-ADM-026-05 several wrong fields mark each tab, list them and open the first", async () => {
    const u = await open(() => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: { mood: "choice", sleep: "choice" } },
      });
    });
    await u.click(screen.getByRole("radio", { name: "Beta" }));
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText(
        /Some answers need attention: 3 Daily habits, 4 Feeling/,
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "4 Feeling, has errors to fix" }),
    ).toBeVisible();
    expect(screen.getByRole("tab", { name: /3 Daily habits/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("TC-ADM-026-06 a 403 explains labs and sex cannot be changed and keeps the other edits", async () => {
    const u = await open(() => {
      throw new AppError({ kind: "forbidden", status: 403, code: "forbidden" });
    });
    await u.click(screen.getByRole("radio", { name: "Beta" }));
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText(
        "You cannot change lab values or sex with this account.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("radio", { name: "Beta" })).toBeChecked();
  });

  it("TC-ADM-026-07 two quick clicks send one request", async () => {
    let release: (v: unknown) => void = () => {};
    const u = await open(() => new Promise((r) => (release = r)));
    await u.click(screen.getByRole("radio", { name: "Beta" }));
    const save = screen.getByRole("button", { name: "Save" });
    await u.dblClick(save);
    expect(posts()).toHaveLength(1);
    release(ok(null));
  });

  it("TC-ADM-026-08 no score in the answer gives a plain 'Saved'", async () => {
    const u = await open(() => ok(null));
    await u.click(screen.getByRole("radio", { name: "Beta" }));
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved")).toBeVisible();
  });
});
