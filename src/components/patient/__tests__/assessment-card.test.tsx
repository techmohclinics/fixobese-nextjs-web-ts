import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api/client";
import userEvent from "@testing-library/user-event";
import { cleanup, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import AssessmentCard, {
  domainTone,
} from "@/components/patient/assessment-card";
import { mapPatientOverview, type AssessmentCard as Data } from "@/lib/patient";

vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/client")>()),
  apiRequest: vi.fn(),
}));
afterEach(cleanup);

const data = (over: Partial<Data> = {}): Data => ({
  history: [],
  nextRetakeAt: null,
  retakeRequestedAt: null,
  status: "PENDING_CLINIC",
  done: 5,
  submittedAt: "2026-07-14T05:00:00.000Z",
  score: { percent: 49, band: "MODERATE" },
  domains: [
    { number: 1, points: 4, max: 15 },
    { number: 2, points: 11, max: 15 },
    { number: 3, points: 5, max: 20 },
    { number: 6, points: null, max: null },
  ],
  ...over,
});

describe("SHR-004 score history", () => {
  const history = [
    { at: "2026-07-14T05:00:00.000Z", points: 44, max: 77 },
    { at: "2026-10-14T05:00:00.000Z", points: 38, max: 77 },
    { at: "2027-01-14T05:00:00.000Z", points: 38, max: 77 },
  ];

  it("TC-SHR-004-10 lists one row per assessment, newest first, with change versus the previous one", () => {
    renderWithProviders(<AssessmentCard data={data({ history })} />);
    const table = screen
      .getAllByRole("table")
      .find((t) => t.textContent?.includes("Points"))!;
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((r) => r.textContent)).toEqual([
      "14 Jan38 / 7749%ModerateNo change",
      "14 Oct38 / 7749%Moderate↓ 6 points",
      "14 Jul44 / 7757%High—",
    ]);
  });

  it("TC-SHR-004-04 shows onboarded, last re-take and the next mandatory re-take", () => {
    renderWithProviders(
      <AssessmentCard
        data={data({ history, nextRetakeAt: "2027-04-14T05:00:00.000Z" })}
      />,
    );
    expect(
      screen.getByText("Onboarded 14 Jul · Last re-take 14 Jan"),
    ).toBeVisible();
    expect(screen.getByText("Next mandatory re-take: 14 Apr")).toBeVisible();
  });

  it("TC-SHR-004-11 one assessment shows the table but no chart", () => {
    renderWithProviders(
      <AssessmentCard data={data({ history: history.slice(0, 1) })} />,
    );
    expect(screen.queryByRole("img", { name: /score percentage/i })).toBeNull();
    const table = screen
      .getAllByRole("table")
      .find((t) => t.textContent?.includes("Points"))!;
    expect(within(table).getAllByRole("row")).toHaveLength(2);
  });
});

describe("SHR-004 assessment card", () => {
  it("TC-SHR-004-03 shows the score, the band word, status badge, onboarded date and the note without edit controls", () => {
    const { container } = renderWithProviders(<AssessmentCard data={data()} />);
    expect(screen.getByText("49")).toBeVisible();
    expect(screen.getByText("Obesity Score")).toBeVisible();
    expect(screen.getByText("Moderate")).toBeVisible();
    expect(screen.getByText(/Pending clinic/)).toBeVisible();
    expect(screen.getByText("Onboarded 14 Jul")).toBeVisible();
    expect(
      screen.getByText(/Steps 1–5 are filled by the patient/),
    ).toBeVisible();
    expect(container.querySelector("button, input, a")).toBeNull();
  });

  it("TC-SHR-004-03 without a score the figure is a dash and there is no band", () => {
    renderWithProviders(
      <AssessmentCard
        data={data({
          score: null,
          domains: [],
          status: "AWAITING_PATIENT",
          done: 2,
        })}
      />,
    );
    expect(screen.getByText("—")).toBeVisible();
    expect(screen.getByText("Awaiting patient (2/5)")).toBeVisible();
    expect(screen.queryByText("Moderate")).toBeNull();
  });

  it("TC-SHR-004-07 colours follow the 25 % and 50 % limits on the unrounded ratio", () => {
    expect(domainTone(5, 20)).toBe("green");
    expect(domainTone(4, 15)).toBe("orange");
    expect(domainTone(10, 20)).toBe("orange");
    expect(domainTone(11, 15)).toBe("red");
  });

  it("TC-SHR-004-06 prints each domain value and uses meters; max comes from the data", () => {
    renderWithProviders(<AssessmentCard data={data()} />);
    expect(screen.getByText("4 / 15 · 27%")).toBeVisible();
    const meter = screen.getByRole("meter", {
      name: "Comorbidities: 11 of 15 points",
    });
    expect(meter).toHaveAttribute("aria-valuemax", "15");
  });

  it("TC-SHR-004-09 a domain with nothing entered says Not entered, with no bar and no 0%", () => {
    renderWithProviders(<AssessmentCard data={data()} />);
    expect(screen.getByText("Not entered")).toBeVisible();
    expect(screen.queryByText(/0%/)).toBeNull();
    expect(screen.getAllByRole("meter")).toHaveLength(3);
  });

  it("TC-SHR-004-12 nothing submitted shows the empty text", () => {
    renderWithProviders(
      <AssessmentCard
        data={data({
          submittedAt: null,
          score: null,
          domains: [],
          status: "AWAITING_PATIENT",
          done: 0,
        })}
      />,
    );
    expect(screen.getByText("No assessment submitted yet.")).toBeVisible();
  });

  it("TC-SHR-004-14 the ERP band wins over the percentage, and a null card stays null", () => {
    const header = { id: "F", full_name: "A B", is_active: true };
    const out = mapPatientOverview({
      header,
      assessment: {
        status: "Onboarding complete",
        sections_done: 5,
        submitted_at: null,
        score: 80,
        band: "High",
        domains: null,
      },
    });
    expect(out.assessment?.score).toEqual({ percent: 80, band: "HIGH" });
    expect(mapPatientOverview({ header }).assessment).toBeNull();
  });
});

describe("ADM-018 admin card actions", () => {
  it("TC-ADM-018-01 with assessment.edit the card has the 7-step title, the FRD note and Open & edit all 7 steps", async () => {
    const open = vi.fn();
    renderWithProviders(<AssessmentCard data={data()} onOpenRecord={open} />);
    expect(
      screen.getByRole("heading", {
        name: "Onboarding assessment (OASIS · 7 steps)",
      }),
    ).toBeVisible();
    expect(
      screen.getByText(/Admin and super-admin can edit all 7\./),
    ).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Open & edit all 7 steps" }),
    );
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("TC-ADM-018-03 without assessment.edit the card keeps its read-only title and has no Open or re-take button", () => {
    renderWithProviders(<AssessmentCard data={data()} />);
    expect(
      screen.getByRole("heading", { name: "Onboarding assessment (OASIS)" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Open & edit all 7 steps" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /re-take/i })).toBeNull();
  });

  it("TC-ADM-018-10 Trigger re-take shows only with the capability and a submitted assessment, sends a new Idempotency-Key, then says who asked and hides the button", async () => {
    renderWithProviders(<AssessmentCard data={data()} patientId="FXO-1" />);
    expect(
      screen.queryByRole("button", { name: "Trigger re-take" }),
    ).toBeNull();
    cleanup();
    renderWithProviders(
      <AssessmentCard
        canRequestRetake
        data={data({ submittedAt: null, score: null })}
        patientId="FXO-1"
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Trigger re-take" }),
    ).toBeNull();
    cleanup();
    vi.mocked(apiRequest).mockResolvedValue({
      data: {
        requestedAt: "2026-12-30T05:00:00.000Z",
        requestedBy: "Saumil Shah",
      },
    } as never);
    renderWithProviders(
      <AssessmentCard canRequestRetake data={data()} patientId="FXO-1" />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Trigger re-take" }),
    );
    const [path, init] = vi.mocked(apiRequest).mock.calls[0] as [
      string,
      { method: string; headers: Record<string, string> },
    ];
    expect(path).toBe("/api/patients/FXO-1/assessment/retake");
    expect(init.method).toBe("POST");
    expect(init.headers["Idempotency-Key"]).toBeTruthy();
    expect(
      await screen.findByText("Re-take requested by Saumil Shah · 30 Dec"),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Trigger re-take" }),
    ).toBeNull();
  });

  it("TC-ADM-018-11 an open request from the overview shows its date without the button; a refusal before submission says so", async () => {
    renderWithProviders(
      <AssessmentCard
        canRequestRetake
        data={data({ retakeRequestedAt: "2026-12-29T05:00:00.000Z" })}
        patientId="FXO-1"
      />,
    );
    expect(screen.getByText("Re-take requested · 29 Dec")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Trigger re-take" }),
    ).toBeNull();
    cleanup();
    vi.mocked(apiRequest).mockRejectedValue(
      Object.assign(new Error("x"), { code: "not_submitted" }),
    );
    renderWithProviders(
      <AssessmentCard canRequestRetake data={data()} patientId="FXO-1" />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Trigger re-take" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The patient hasn't submitted the assessment yet.",
    );
  });
});
