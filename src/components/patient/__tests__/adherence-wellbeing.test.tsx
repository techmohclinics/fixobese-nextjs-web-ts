import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { mapPatientOverview } from "@/lib/patient";
import AdherenceCard from "@/components/patient/adherence-card";
import WellbeingCard from "@/components/patient/wellbeing-card";

afterEach(cleanup);

describe("SHR-006 adherence card", () => {
  it("TC-SHR-006-01 titled, exactly two bars, no Medication anywhere", () => {
    renderWithProviders(<AdherenceCard diet={{ percent: 75, days: 30 }} />);
    expect(screen.getByText("Adherence (30 days)")).toBeVisible();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
    expect(document.body.textContent).not.toMatch(/medication/i);
  });
  it("TC-SHR-006-02 shows the diet percentage and bar length", () => {
    renderWithProviders(<AdherenceCard diet={{ percent: 64, days: 30 }} />);
    expect(screen.getByText("64%")).toBeVisible();
    expect(
      screen.getByRole("progressbar", { name: "Diet adherence: 64%" }),
    ).toHaveAttribute("aria-valuenow", "64");
  });
  it("TC-SHR-006-03 no plan shows a dash and 'No plan', not 0%; 0 stays 0%", () => {
    const first = renderWithProviders(
      <AdherenceCard diet={{ percent: null, days: 30 }} />,
    );
    expect(screen.getByText("— · No plan")).toBeVisible();
    first.unmount();
    renderWithProviders(<AdherenceCard diet={{ percent: 0, days: 30 }} />);
    expect(screen.getByText("0%")).toBeVisible();
  });
  it("TC-SHR-006-04 values above 100 are clamped", () => {
    renderWithProviders(<AdherenceCard diet={{ percent: 130, days: 30 }} />);
    expect(screen.getByText("100%")).toBeVisible();
  });
});

describe("SHR-006 wellbeing card", () => {
  const entries = [
    { date: "2026-12-08", text: "Nausea, Fatigue", flag: false },
    { date: "2026-12-07", text: "—", flag: false },
    { date: "2026-12-06", text: "Persistent nausea", flag: true },
    { date: "2026-12-05", text: "Older", flag: false },
  ];
  it("TC-SHR-006-05 lists the three newest, 'No side effects' for a dash, a Flag badge on red-flag entries", () => {
    renderWithProviders(<WellbeingCard entries={entries} />);
    expect(screen.getByText("Wellbeing (last 3)")).toBeVisible();
    expect(screen.getByText("08 Dec · Nausea, Fatigue")).toBeVisible();
    expect(screen.getByText("07 Dec · No side effects")).toBeVisible();
    expect(screen.getAllByText("Flag")).toHaveLength(1);
    expect(screen.queryByText(/Older/)).toBeNull();
  });
  it("TC-SHR-006-06 nothing logged shows the empty text", () => {
    renderWithProviders(<WellbeingCard entries={[]} />);
    expect(screen.getByText("Nothing logged yet.")).toBeVisible();
  });
  it("TC-SHR-006-07 free text is shown literally", () => {
    renderWithProviders(
      <WellbeingCard
        entries={[
          {
            date: "2026-12-08",
            text: "<img src=x onerror=alert(1)>",
            flag: false,
          },
        ]}
      />,
    );
    expect(screen.getByText(/<img src=x onerror=alert\(1\)>/)).toBeVisible();
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("SHR-004 / SHR-006 overview mapping", () => {
  const base = {
    header: { id: "P1", full_name: "A", is_active: true },
    assessment: {
      status: "Onboarding complete",
      sections_done: 7,
      submitted_at: "2026-10-14T05:00:00.000Z",
      score: 49,
      band: "High",
      domains: [],
      next_retake_due: "2027-01-14",
      history: [
        {
          round: 1,
          submitted_at: "2026-10-14T05:00:00.000Z",
          points: 38,
          max: 77,
          percent: 49,
        },
        {
          round: 0,
          submitted_at: "2026-07-14T05:00:00.000Z",
          points: 44,
          max: 77,
          percent: 57,
        },
        {
          round: 2,
          submitted_at: "2026-12-01T05:00:00.000Z",
          points: null,
          max: null,
          percent: null,
        },
      ],
    },
    wellbeing: [
      { date: "2026-12-14", side_effects_text: "Headache", flag: true },
    ],
    diet_adherence: { logged: 18, planned: 28, percent: 64, days: 30 },
  };
  it("TC-SHR-004-30 history is oldest first, drops unscored rounds, and the re-take date comes through", () => {
    const o = mapPatientOverview(base);
    expect(o.assessment?.history.map((h) => h.points)).toEqual([44, 38]);
    expect(o.assessment?.nextRetakeAt).toBe("2027-01-14");
  });
  it("TC-SHR-006-08 wellbeing and diet map; null without the capability", () => {
    const o = mapPatientOverview(base);
    expect(o.wellbeing).toEqual([
      { date: "2026-12-14", text: "Headache", flag: true },
    ]);
    expect(o.diet).toEqual({ percent: 64, days: 30 });
    const none = mapPatientOverview({
      ...base,
      wellbeing: null,
      diet_adherence: null,
    });
    expect(none.wellbeing).toBeNull();
    expect(none.diet).toBeNull();
  });
});
