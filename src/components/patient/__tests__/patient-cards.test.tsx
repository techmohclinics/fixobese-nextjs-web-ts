import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import CareTeamCard from "@/components/patient/care-team-card";
import UpcomingVisitsCard from "@/components/patient/upcoming-visits-card";
import { mapPatientOverview } from "@/lib/patient";

afterEach(cleanup);

const team = {
  COUNSELLOR: ["Meera Iyer"],
  ENDOCRINOLOGIST: ["Dr Rao"],
  DIETITIAN: ["Kavya N"],
};

describe("SHR-003 care team", () => {
  it("TC-SHR-003-01 lists four roles in order; an unassigned one is a dash", () => {
    renderWithProviders(<CareTeamCard team={team} />);
    const terms = screen.getAllByRole("term").map((t) => t.textContent);
    expect(terms).toEqual([
      "Counsellor",
      "Endocrinologist",
      "Dietitian",
      "Personal trainer",
    ]);
    const trainer = screen.getByText("Personal trainer").parentElement!;
    expect(within(trainer).getByText("—")).toBeVisible();
  });

  it("TC-SHR-003-02 has no button, input or link", () => {
    const { container } = renderWithProviders(<CareTeamCard team={team} />);
    expect(container.querySelector("button, input, a")).toBeNull();
  });

  it("TC-SHR-003-04 the trainer variant lists only Endocrinologist and Dietitian", () => {
    renderWithProviders(<CareTeamCard team={team} variant="trainer" />);
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Endocrinologist",
      "Dietitian",
    ]);
  });

  it("TC-SHR-003-08 a long name is cut with the full text available", () => {
    const long = "A".repeat(60);
    renderWithProviders(<CareTeamCard team={{ ENDOCRINOLOGIST: [long] }} />);
    expect(screen.getByTitle(long)).toHaveClass("truncate");
  });
});

describe("SHR-003 upcoming visits", () => {
  const now = () => new Date("2026-12-08T04:00:00Z");
  const visit = (id: string, startsAt: string, role: never, mode: never) => ({
    id,
    startsAt,
    role,
    mode,
  });

  it("TC-SHR-003-05 sorts soonest first with role and mode, all consultants", () => {
    renderWithProviders(
      <UpcomingVisitsCard
        now={now}
        visits={[
          visit(
            "c",
            "2026-12-12T03:30:00Z",
            "DIETITIAN" as never,
            "in_person" as never,
          ),
          visit(
            "a",
            "2026-12-08T12:00:00Z",
            "ENDOCRINOLOGIST" as never,
            "online" as never,
          ),
          visit(
            "b",
            "2026-12-10T05:30:00Z",
            "COUNSELLOR" as never,
            "online" as never,
          ),
        ]}
      />,
    );
    expect(screen.getAllByRole("listitem").map((l) => l.textContent)).toEqual([
      "Today · 17:30 · Endocrinologist · Online",
      "Thu 10 Dec · 11:00 · Counsellor · Online",
      "Sat 12 Dec · 09:00 · Dietitian · In-person",
    ]);
  });

  it("TC-SHR-003-06 says there are none", () => {
    renderWithProviders(<UpcomingVisitsCard now={now} visits={[]} />);
    expect(screen.getByText("No upcoming visits.")).toBeVisible();
  });

  it("TC-SHR-003-07 a visit already in the past is not shown", () => {
    renderWithProviders(
      <UpcomingVisitsCard
        now={now}
        visits={[
          visit(
            "p",
            "2026-12-07T05:00:00Z",
            "DIETITIAN" as never,
            "online" as never,
          ),
        ]}
      />,
    );
    expect(screen.getByText("No upcoming visits.")).toBeVisible();
  });
});

describe("SHR-003 overview mapping", () => {
  const header = { id: "FXO-1", full_name: "A B", is_active: true };
  it("TC-SHR-003-09 a card the user may not see stays null (not drawn); roles map to the UI names", () => {
    const hidden = mapPatientOverview({ header });
    expect(hidden.careTeam).toBeNull();
    expect(hidden.visits).toBeNull();
    const shown = mapPatientOverview({
      header,
      care_team: { "Gym Trainer": [{ staff: "s", name: "Tara" }], Other: [] },
      upcoming_visits: [
        {
          appointment: "A1",
          starts_at: "2026-12-09T05:00:00Z",
          consultant_role: "Gym Trainer",
          mode: "Online",
        },
      ],
    });
    expect(shown.careTeam).toEqual({ PERSONAL_TRAINER: ["Tara"] });
    expect(shown.visits?.[0]).toMatchObject({
      role: "PERSONAL_TRAINER",
      mode: "online",
    });
  });
});
