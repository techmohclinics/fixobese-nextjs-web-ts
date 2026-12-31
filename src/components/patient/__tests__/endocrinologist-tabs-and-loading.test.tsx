import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PatientDetails from "@/components/patient/patient-details";
import PrescriptionsCard from "@/components/patient/prescriptions-card";
import { patientViewFor } from "@/lib/patient/view";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("FRD 4 Patient Details tabs and loading", () => {
  it("TC-END-009-30 the Endocrinologist's Patient details has Overview, Activity and Medicines and no Profile & settings; other roles keep theirs", () => {
    expect(patientViewFor(["endocrinologist"]).tabs).toEqual([
      "overview",
      "activity",
      "medicines",
    ]);
    expect(patientViewFor(["dietitian"]).tabs).toContain("profile");
    expect(patientViewFor(["admin"]).tabs).toContain("profile");
  });

  it("TC-END-009-31 while the patient loads the page shows a placeholder shaped like the page, not an empty table", () => {
    navigation.reset("/patients/FXO-0012");
    request.mockReturnValue(new Promise(() => {}));
    renderWithProviders(
      <PatientDetails
        listHref="/list"
        patientId="FXO-0012"
        tabs={["overview", "activity", "medicines"]}
      />,
    );
    const frame = screen.getByRole("status", { name: "Loading" });
    expect(frame.querySelectorAll(".rounded-xl.border").length).toBeGreaterThan(
      3,
    );
  });

  it("TC-END-009-32 a card that loads its own data shows lines while it waits, then its content", async () => {
    let done: (v: unknown) => void = () => {};
    request.mockReturnValue(new Promise((r) => (done = r)));
    renderWithProviders(<PrescriptionsCard patientId="FXO-0012" />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    done({ data: { prescriptions: [], medicines: [] } });
    expect(await screen.findByText(/No prescriptions/i)).toBeVisible();
    expect(screen.queryByRole("status", { name: "Loading" })).toBeNull();
  });
});
