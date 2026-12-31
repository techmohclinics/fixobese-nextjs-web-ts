import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import PrescriptionsCard from "@/components/patient/prescriptions-card";
import { mapPrescriptionsCard } from "@/lib/patient";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const erpCard = {
  can_prescribe: true,
  prescriptions: [
    {
      prescription: "P1",
      rx_number: "RX-2026-0031",
      file_name: "RX-2026-0031.pdf",
      issued_on: "2026-11-20",
      prescriber: "Dr Rao",
      pdf: "f1",
    },
    {
      prescription: "P2",
      rx_number: "RX-2026-0042",
      file_name: "RX-2026-0042.pdf",
      issued_on: "2026-12-01",
      prescriber: "Dr Rao",
      pdf: "f2",
    },
    {
      prescription: "P0",
      rx_number: null,
      file_name: null,
      issued_on: "2026-01-01",
      prescriber: null,
      pdf: null,
    },
  ],
  medicines: [
    {
      name: "Metformin",
      medication: "M1",
      dose: "500 mg · Twice daily",
      issued_on: "2026-11-20",
      prescriber: "Dr Rao",
      status: "Finished",
      steps: ["01 Nov – 20 Nov 2026"],
    },
    {
      name: "Semaglutide",
      medication: "M2",
      dose: "1.0 mg · Once weekly",
      issued_on: "2026-12-01",
      prescriber: "Dr Rao",
      status: "Ongoing",
      steps: ["22 Sep – 19 Oct 2026"],
    },
  ],
};
const card = () => ({ data: mapPrescriptionsCard(erpCard) });

describe("SHR-008 prescriptions card", () => {
  it("TC-SHR-008-01 one chip per prescription with a PDF, newest first", async () => {
    request.mockResolvedValue(card());
    renderWithProviders(<PrescriptionsCard patientId="F1" />);
    await screen.findByText("RX-2026-0042.pdf");
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "RX-2026-0042.pdf",
      "RX-2026-0031.pdf",
    ]);
  });

  it("TC-SHR-008-03 medicine rows show dose, issue date, prescriber and status; Current only on the latest", async () => {
    request.mockResolvedValue(card());
    renderWithProviders(<PrescriptionsCard patientId="F1" />);
    await screen.findByText(/Semaglutide/);
    const [metformin, sema] = screen.getAllByRole("listitem");
    expect(within(sema).getByText("Ongoing")).toBeVisible();
    expect(within(sema).getByText("Current")).toBeVisible();
    expect(within(sema).getByText("Issued 01 Dec · Dr Rao")).toBeVisible();
    expect(within(sema).getByText("22 Sep – 19 Oct 2026")).toBeVisible();
    expect(within(metformin).getByText("Finished")).toBeVisible();
    expect(within(metformin).queryByText("Current")).toBeNull();
  });

  it("TC-SHR-008-06 view-only shows the note and no prescribe, edit or stop control", async () => {
    request.mockResolvedValue(card());
    renderWithProviders(<PrescriptionsCard patientId="F1" viewOnly />);
    await screen.findByText(/Semaglutide/);
    expect(screen.getByText("View only — so you know")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /prescribe|edit|stop|issue/i }),
    ).toBeNull();
  });

  it("TC-SHR-008-07 the portal slot is rendered, and the card calls only the read route", async () => {
    request.mockResolvedValue(card());
    renderWithProviders(
      <PrescriptionsCard
        patientId="F1"
        prescriptionActions={<button>Prescribe</button>}
      />,
    );
    expect(
      await screen.findByRole("button", { name: "Prescribe" }),
    ).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe("/api/patients/F1/prescriptions");
  });

  it("TC-SHR-008-08 no prescriptions or medicines shows the empty text", async () => {
    request.mockResolvedValue({
      data: mapPrescriptionsCard({
        ...erpCard,
        prescriptions: [],
        medicines: [],
      }),
    });
    renderWithProviders(<PrescriptionsCard patientId="F1" />);
    expect(await screen.findByText("No prescriptions yet.")).toBeVisible();
  });

  it("TC-SHR-008-09 a failed load shows an error with Try again inside the card", async () => {
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    request.mockResolvedValue(card());
    const u = userEvent.setup();
    renderWithProviders(<PrescriptionsCard patientId="F1" />);
    await screen.findByRole("alert");
    await u.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByText(/Semaglutide/)).toBeVisible();
  });

  it("TC-SHR-008-11 the heading can be replaced for the trainer variant", async () => {
    request.mockResolvedValue(card());
    renderWithProviders(
      <PrescriptionsCard
        patientId="F1"
        titleKey="PATIENT_RX_CURRENT_MEDICINES_TITLE"
      />,
    );
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Current medicines",
      }),
    ).toBeVisible();
  });
});
