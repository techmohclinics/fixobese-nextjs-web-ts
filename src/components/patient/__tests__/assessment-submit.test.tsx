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
const questions = {
  version: 1,
  sections: [
    {
      number: 3,
      name: "Daily habits",
      domain: "d",
      labs: [],
      questions: [
        {
          ...base,
          code: "sleep",
          label: "Sleep Quality",
          kind: "single",
          options: [{ code: "a", label: "Alpha" }],
        },
      ],
    },
  ],
};
const get = (status: string) => ({
  patient: "FXO-1",
  patient_name: "Meera Shah",
  status,
  sections_done: 3,
  sex: "Female",
  answers: { sleep: null },
  answers_modified: "tok-1",
  complete: {},
  badges: {},
  labs: {},
  score: null,
});
let status = "Awaiting patient";
const open = async (
  onSubmit: (init: {
    headers: Record<string, string>;
    body: unknown;
  }) => unknown,
  canEdit = true,
) => {
  status = "Awaiting patient";
  request.mockImplementation(
    async (
      path: string,
      init?: {
        method?: string;
        headers?: Record<string, string>;
        body?: unknown;
      },
    ) => {
      if (init?.method === "POST" && path.endsWith("/submit")) {
        const out = await onSubmit(init as never);
        status = "Pending clinic";
        return out;
      }
      return { data: mapAssessmentRecord(questions, get(status) as never) };
    },
  );
  const u = userEvent.setup();
  renderWithProviders(
    <AssessmentRecordScreen canEdit={canEdit} patientId="FXO-1" />,
  );
  await screen.findByText("Meera Shah · Onboarding assessment");
  return u;
};
const submits = () =>
  request.mock.calls.filter((c) => String(c[0]).endsWith("/submit"));

describe("Submit for the patient", () => {
  it("TC-ADM-026-09 asks first, then submits once with the token and a key, and reloads", async () => {
    const u = await open(() => ({ data: { state: {} } }));
    await u.click(
      screen.getByRole("button", { name: "Submit for the patient" }),
    );
    const dialog = screen.getByRole("alertdialog");
    expect(submits()).toHaveLength(0);
    await u.click(within(dialog).getByRole("button", { name: "Submit" }));
    await screen.findByText("Assessment submitted");
    expect(submits()).toHaveLength(1);
    expect(submits()[0][1].body).toEqual({ expectedModified: "tok-1" });
    expect(submits()[0][1].headers["Idempotency-Key"]).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Submit for the patient" }),
      ).toBeNull(),
    );
  });

  it("TC-ADM-026-10 the button is hidden without assessment.edit and once submitted", async () => {
    await open(() => ({ data: {} }), false);
    expect(
      screen.queryByRole("button", { name: "Submit for the patient" }),
    ).toBeNull();
    cleanup();
    request.mockImplementation(async () => ({
      data: mapAssessmentRecord(questions, get("Pending clinic") as never),
    }));
    renderWithProviders(<AssessmentRecordScreen canEdit patientId="FXO-1" />);
    await screen.findByText("Meera Shah · Onboarding assessment");
    expect(
      screen.queryByRole("button", { name: "Submit for the patient" }),
    ).toBeNull();
  });

  it("TC-ADM-026-11 unsaved changes block the Submit button", async () => {
    const u = await open(() => ({ data: {} }));
    await u.click(screen.getByRole("tab", { name: /3 Daily habits/ }));
    await u.click(screen.getByRole("radio", { name: "Alpha" }));
    expect(
      screen.getByRole("button", { name: "Submit for the patient" }),
    ).toBeDisabled();
  });

  it("TC-ADM-026-12 a refusal shows its reason and a conflict opens the reload dialog", async () => {
    const u = await open(() => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: { submit: "too_few_sections" } },
      });
    });
    await u.click(
      screen.getByRole("button", { name: "Submit for the patient" }),
    );
    await u.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Submit",
      }),
    );
    expect(
      await screen.findByText(
        "Answer at least 3 of the 5 patient sections before submitting.",
      ),
    ).toBeVisible();
    cleanup();
    const u2 = await open(() => {
      throw new AppError({ kind: "conflict", status: 409, code: "conflict" });
    });
    await u2.click(
      screen.getByRole("button", { name: "Submit for the patient" }),
    );
    await u2.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Submit",
      }),
    );
    expect(
      await screen.findByText("This assessment was changed"),
    ).toBeVisible();
  });
});
