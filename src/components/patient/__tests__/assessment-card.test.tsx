import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import AssessmentCard, {
  domainTone,
} from "@/components/patient/assessment-card";
import { mapPatientOverview, type AssessmentCard as Data } from "@/lib/patient";

afterEach(cleanup);

const data = (over: Partial<Data> = {}): Data => ({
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
