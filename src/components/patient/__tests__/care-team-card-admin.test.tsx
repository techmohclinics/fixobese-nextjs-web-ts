import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import CareTeamCard from "@/components/patient/care-team-card";
import type { CareTeam } from "@/lib/patient";

afterEach(cleanup);
const team = {
  COUNSELLOR: ["Kiran Shah"],
  ENDOCRINOLOGIST: ["Dr Rao"],
  DIETITIAN: ["Hetal Parikh"],
  PERSONAL_TRAINER: [],
} as unknown as CareTeam;

describe("ADM-019 care team is read only and comes from the clinic", () => {
  it("TC-ADM-019-01 the card has no button, link or input for changing staff", () => {
    renderWithProviders(<CareTeamCard helper team={team} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
  });

  it("TC-ADM-019-02 the helper line shows, and links only when a Staff & clinics address is given", () => {
    renderWithProviders(<CareTeamCard helper team={team} />);
    expect(
      screen.getByText(
        /The care team comes from the clinic\. Change it in Staff & clinics\./,
      ),
    ).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
    cleanup();
    renderWithProviders(
      <CareTeamCard helper staffClinicsHref="/x" team={team} />,
    );
    expect(
      screen.getByRole("link", { name: "Staff & clinics" }),
    ).toHaveAttribute("href", "/x");
  });

  it("TC-ADM-019-04 an empty role shows the dash, and without the helper flag no helper is drawn", () => {
    renderWithProviders(<CareTeamCard team={team} />);
    expect(screen.getByText("Hetal Parikh")).toBeVisible();
    expect(screen.queryByText(/comes from the clinic/)).toBeNull();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});
