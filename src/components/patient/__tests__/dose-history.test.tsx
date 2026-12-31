import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import DoseHistory from "@/components/patient/dose-history";
import { mapDoseHistory } from "@/lib/patient";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const step = (over: object) => ({
  start: "2026-07-01",
  end: "2026-07-28",
  dates: "01 – 28 Jul 2026",
  length: "4 weeks",
  dose: "0.25 mg · once a week",
  change_label: "Starting dose",
  when: "After food · every Wednesday",
  starts: null,
  current: false,
  prescriber: "Dr Rao",
  prescription: "P1",
  rx_number: "RX-2026-0042",
  file_name: "RX-2026-0042.pdf",
  ...over,
});
const sema = {
  name: "Semaglutide",
  form: "Weekly injection",
  status: "Ongoing",
  stop_detail: null,
  steps: [
    step({
      start: "2026-08-26",
      dates: "26 Aug – 22 Sep 2026",
      dose: "1.0 mg · once a week",
      change_label: "Dose increased",
      current: true,
      prescription: "P3",
      rx_number: "RX-2026-0044",
      file_name: "RX-2026-0044.pdf",
    }),
    step({}),
    step({
      start: "2026-12-15",
      dates: "15 Dec – 11 Jan 2027",
      starts: "Starts 15 Dec",
      prescription: "P4",
      change_label: "Dose increased",
    }),
  ],
};
const stopped = {
  name: "Ondansetron",
  form: "Tablet",
  status: "Stopped",
  stop_detail: "Stopped on 14 Nov · Side effects · Dr Rao",
  steps: [step({ prescription: "P9", rx_number: null, file_name: null })],
};
const history = (courses: object[], empty: string | null = null) => ({
  data: mapDoseHistory({ courses, empty }),
});

describe("SHR-009b dose history", () => {
  it("TC-SHR-009b-02 shows the name, form and status badge; a stopped course shows its stop line", async () => {
    request.mockResolvedValue(history([sema, stopped]));
    renderWithProviders(<DoseHistory patientId="F1" />);
    expect(
      await screen.findByRole("heading", {
        name: "Semaglutide · Weekly injection",
      }),
    ).toBeVisible();
    const cards = screen.getAllByRole("article");
    expect(within(cards[0]).getByText("Ongoing")).toBeVisible();
    expect(within(cards[1]).getByText("Stopped")).toBeVisible();
    expect(
      within(cards[1]).getByText("Stopped on 14 Nov · Side effects · Dr Rao"),
    ).toBeVisible();
  });

  it("TC-SHR-009b-04 steps run oldest first with dates, dose, change label, when, prescriber and a PDF chip", async () => {
    request.mockResolvedValue(history([sema]));
    renderWithProviders(<DoseHistory patientId="F1" />);
    await screen.findByRole("article");
    const rows = screen.getAllByRole("listitem");
    expect(rows[0].textContent).toContain("01 – 28 Jul 2026 · 4 weeks");
    expect(rows[0].textContent).toContain(
      "0.25 mg · once a week · Starting dose",
    );
    expect(rows[0].textContent).toContain("After food · every Wednesday");
    expect(rows[0].textContent).toContain("Prescribed by Dr Rao");
    expect(
      within(rows[0]).getByRole("button", { name: /RX-2026-0042/ }),
    ).toBeVisible();
    expect(rows[1].textContent).toContain("26 Aug – 22 Sep 2026");
  });

  it("TC-SHR-009b-05 only the current step is marked and highlighted; a future step shows 'Starts'", async () => {
    request.mockResolvedValue(history([sema]));
    renderWithProviders(<DoseHistory patientId="F1" />);
    await screen.findByRole("article");
    const rows = screen.getAllByRole("listitem");
    expect(within(rows[1]).getByText("Current step")).toBeInTheDocument();
    expect(rows[1]).toHaveClass("bg-accent");
    expect(rows[0]).not.toHaveClass("bg-accent");
    expect(rows[2].textContent).toContain("Starts 15 Dec");
    expect(rows[2]).not.toHaveClass("bg-accent");
  });

  it("TC-SHR-009b-01 each chip asks the ERP for that status; All sends none", async () => {
    request.mockResolvedValue(history([sema]));
    const u = userEvent.setup();
    renderWithProviders(<DoseHistory patientId="F1" />);
    await screen.findByRole("article");
    expect(screen.getByRole("radio", { name: "All" })).toBeChecked();
    await u.click(screen.getByRole("radio", { name: "Finished" }));
    await waitFor(() =>
      expect(request).toHaveBeenLastCalledWith(
        "/api/patients/F1/medicines/history",
        { params: { status: "Finished" } },
      ),
    );
    expect(screen.getByRole("radio", { name: "Finished" })).toBeChecked();
  });

  it("TC-SHR-009b-09 no medicines shows one message; an empty filter shows its own text and the hint", async () => {
    request.mockResolvedValueOnce(
      history([], "No medicines have been prescribed for this patient yet."),
    );
    const u = userEvent.setup();
    renderWithProviders(<DoseHistory patientId="F1" />);
    expect(
      await screen.findByText(
        "No medicines have been prescribed for this patient yet.",
      ),
    ).toBeVisible();
    cleanup();
    request.mockResolvedValue(history([]));
    renderWithProviders(<DoseHistory patientId="F1" />);
    await u.click(await screen.findByRole("radio", { name: "Stopped" }));
    expect(await screen.findByText("No stopped medicines")).toBeVisible();
    expect(
      screen.getByText("Prescriptions from your clinic show here."),
    ).toBeVisible();
  });

  it("TC-SHR-009b-10 is view-only: no edit, stop or prescribe control", async () => {
    request.mockResolvedValue(history([sema]));
    renderWithProviders(<DoseHistory patientId="F1" />);
    await screen.findByRole("article");
    expect(
      screen.queryByRole("button", { name: /edit|stop medicine|prescribe/i }),
    ).toBeNull();
  });

  it("TC-SHR-009b-13 a failed load shows an error with Try again", async () => {
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    request.mockResolvedValue(history([sema]));
    const u = userEvent.setup();
    renderWithProviders(<DoseHistory patientId="F1" />);
    await screen.findByRole("alert");
    await u.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByRole("article")).toBeVisible();
  });
});
