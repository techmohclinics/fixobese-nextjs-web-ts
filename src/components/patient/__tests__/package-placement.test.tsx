import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PatientDetails from "@/components/patient/patient-details";
import ProfileTab from "@/components/patient/profile-tab";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
vi.mock("@/components/patient/package-card", () => ({
  default: () => <section>Package card marker</section>,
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

const overview = {
  header: {
    id: "FXO-0012",
    name: "Rohan Desai",
    sex: "M",
    age: 41,
    clinic: "Clinic A · Surat",
    active: true,
  },
  careTeam: {},
  visits: [],
  assessment: null,
  values: null,
  records: null,
};

describe("FRD 4.13 package placement", () => {
  it("TC-END-012-20 the Endocrinologist's Package card is on Overview, not in Profile & settings", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockResolvedValue({ data: overview });
    renderWithProviders(
      <PatientDetails
        listHref="/list"
        packageOnOverview
        patientId="FXO-0012"
        tabs={["overview", "profile"]}
      />,
    );
    expect(await screen.findByText("Package card marker")).toBeVisible();
    cleanup();
    renderWithProviders(
      <ProfileTab canEdit={false} patientId="FXO-0012" showPackage={false} />,
    );
    expect(screen.queryByText("Package card marker")).toBeNull();
  });

  it("TC-END-012-21 other roles keep the Package card in Profile & settings", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockResolvedValue({ data: overview });
    renderWithProviders(
      <PatientDetails
        listHref="/list"
        patientId="FXO-0012"
        tabs={["overview", "profile"]}
      />,
    );
    await screen.findByRole("tablist");
    expect(screen.queryByText("Package card marker")).toBeNull();
    cleanup();
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-0012" />);
    expect(screen.getByText("Package card marker")).toBeVisible();
  });
});
