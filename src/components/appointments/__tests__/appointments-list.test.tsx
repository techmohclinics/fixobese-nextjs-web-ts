import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import AppointmentsList from "@/components/appointments/appointments-list";
import { mapAppointments } from "@/lib/appointments";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/appointments");
  cleanup();
  vi.clearAllMocks();
});

const prac = (service = "endocrinologist", name = "Dr Rao") => ({
  id: "HLC-PRAC-1",
  name,
  role: "Endocrinologist",
  service,
});
const erpRow = (over: object = {}) => ({
  appointment: "HLC-APP-1",
  patient: { id: "FXO-0012", name: "Rohan Desai" },
  service: "Consultation",
  practitioner: prac(),
  starts_at: "2099-12-15T05:30:00.000Z",
  minutes: 30,
  attend: {
    mode: "in_person",
    clinic: { id: "T1", name: "Fixobese Surat" },
    link: null,
  },
  booked_by: "Clinic",
  status: "Booked",
  patient_can_change: {
    state: "until",
    until: "2099-12-14T05:30:00.000Z",
    can_change: true,
    can_cancel: false,
  },
  series_label: null,
  trial: null,
  same_visit: null,
  ...over,
});
const answer = (rows: object[], over: object = {}) => ({
  data: mapAppointments({
    tab: "upcoming",
    counts: { upcoming: 12, today: 3, past: 40, cancelled: 2 },
    needing_outcome: 0,
    page: 1,
    page_size: 20,
    total: rows.length,
    rows,
    ...over,
  }),
});
const show = (canBook = true) =>
  renderWithProviders(<AppointmentsList canBook={canBook} />);

describe("ADM-051 appointments list", () => {
  it("TC-ADM-051-01 opens on Upcoming, each tab shows its count, and the ERP is asked for the tab", async () => {
    request.mockResolvedValue(answer([erpRow()]));
    show();
    expect(
      await screen.findByRole("tab", { name: "Upcoming (12)" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Today (3)" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Past (40)" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Cancelled (2)" })).toBeVisible();
    expect(request.mock.calls[0][1].params).toMatchObject({
      tab: "upcoming",
      service: "all",
    });
  });

  it("TC-ADM-051-02 choosing a tab keeps it in the URL and loads that tab", async () => {
    request.mockResolvedValue(answer([erpRow()]));
    show();
    await userEvent.click(
      await screen.findByRole("tab", { name: "Past (40)" }),
    );
    await waitFor(() => expect(navigation.url).toContain("tab=past"));
    await waitFor(() =>
      expect(request.mock.calls.at(-1)?.[1].params.tab).toBe("past"),
    );
  });

  it("TC-ADM-051-03 the service filter is sent to the ERP and kept in the URL", async () => {
    request.mockResolvedValue(answer([erpRow()]));
    show();
    await userEvent.selectOptions(
      await screen.findByRole("combobox", { name: "Service" }),
      "Dietitian",
    );
    await waitFor(() =>
      expect(navigation.url).toContain("service=nutritionist"),
    );
    await waitFor(() =>
      expect(request.mock.calls.at(-1)?.[1].params.service).toBe(
        "nutritionist",
      ),
    );
  });

  it("TC-ADM-051-06 a tab with no rows says 'No appointments in this tab'", async () => {
    request.mockResolvedValue(answer([]));
    show();
    expect(
      await screen.findByText("No appointments in this tab"),
    ).toBeVisible();
  });

  it("TC-ADM-051-07 the Book button shows only with appointment.book", async () => {
    request.mockResolvedValue(answer([erpRow()]));
    show(false);
    await screen.findByRole("tab", { name: "Upcoming (12)" });
    expect(
      screen.queryByRole("button", { name: "+ Book appointment" }),
    ).toBeNull();
    cleanup();
    show(true);
    expect(
      await screen.findByRole("button", { name: "+ Book appointment" }),
    ).toBeVisible();
  });

  it("TC-ADM-051-08 a failed load shows Try again and the tab counts keep their last values", async () => {
    request.mockResolvedValueOnce(answer([erpRow()]));
    show();
    await screen.findByRole("tab", { name: "Upcoming (12)" });
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    await userEvent.click(screen.getByRole("tab", { name: "Today (3)" }));
    expect(
      await screen.findByRole("button", { name: /try again/i }),
    ).toBeVisible();
    expect(screen.getByRole("tab", { name: "Past (40)" })).toBeVisible();
  });
});

describe("ADM-052 appointment rows", () => {
  it("TC-ADM-052-01 a row shows the patient, appointment, time, attend, booked by, status and what the patient can change", async () => {
    request.mockResolvedValue(answer([erpRow()]));
    show();
    const row = (await screen.findByText("Rohan Desai")).closest("tr")!;
    expect(row).toHaveTextContent("FXO-0012");
    expect(row).toHaveTextContent("Endocrinologist · Dr Rao");
    expect(row).toHaveTextContent("In person");
    expect(row).toHaveTextContent("Fixobese Surat");
    expect(row).toHaveTextContent("Clinic");
    expect(within(row).getByText("Booked")).toBeVisible();
    expect(row).toHaveTextContent(/Until 14 Dec · 11:00 AM/);
    expect(row).toHaveTextContent("11:00 AM");
  });

  it("TC-ADM-052-02 an online row says link sent or Link pending and never prints the URL", async () => {
    request.mockResolvedValue(
      answer([
        erpRow({
          appointment: "A1",
          attend: {
            mode: "online",
            clinic: { id: "T1", name: "S" },
            link: { url: "https://meet.example/x", provider: "google_meet" },
          },
        }),
        erpRow({
          appointment: "A2",
          patient: { id: "FXO-2", name: "Asha Rao" },
          attend: {
            mode: "online",
            clinic: { id: "T1", name: "S" },
            link: null,
          },
        }),
      ]),
    );
    show();
    expect(await screen.findByText("Google Meet · link sent")).toBeVisible();
    expect(screen.getByText("Link pending")).toBeVisible();
    expect(document.body.textContent).not.toContain("meet.example");
  });

  it("TC-ADM-052-03 a missing patient record says 'New patient'", async () => {
    request.mockResolvedValue(
      answer([erpRow({ patient: { id: "FXO-9", name: null } })]),
    );
    show();
    expect(await screen.findByText("New patient")).toBeVisible();
  });

  it("TC-ADM-052-04 each status shows as a chip with its exact text", async () => {
    const statuses = [
      "Booked",
      "Moved",
      "Awaiting Outcome",
      "Completed",
      "Didn't Attend",
      "Cancelled",
    ];
    request.mockResolvedValue(
      answer(
        statuses.map((status, i) =>
          erpRow({ appointment: `A${i}`, status, patient_can_change: null }),
        ),
      ),
    );
    show();
    for (const s of statuses)
      expect(await screen.findByText(s, { selector: "span" })).toBeVisible();
  });

  it("TC-ADM-052-05 can-change wording: until, closed, clinic only, change only", async () => {
    const c = (state: string, until: string | null) =>
      erpRow({
        appointment: state,
        patient_can_change: {
          state,
          until,
          can_change: true,
          can_cancel: false,
        },
      });
    request.mockResolvedValue(
      answer([
        c("until", "2099-12-14T05:30:00.000Z"),
        c("closed", null),
        c("clinic_only", null),
        c("change_only", "2099-12-14T05:30:00.000Z"),
      ]),
    );
    show();
    expect(
      await screen.findByText("Closed · Patient calls the clinic"),
    ).toBeVisible();
    expect(screen.getByText("Clinic only")).toBeVisible();
    expect(screen.getByText("Until 14 Dec · 11:00 AM")).toBeVisible();
    expect(
      screen.getByText("Change only · until 14 Dec · 11:00 AM"),
    ).toBeVisible();
  });

  it("TC-ADM-052-06 a paired visit shows 'Same visit' with the other half's service and time", async () => {
    request.mockResolvedValue(
      answer([
        erpRow({
          same_visit: {
            appointment: "A9",
            practitioner: prac("nutritionist", "Hetal"),
            starts_at: "2099-12-15T06:15:00.000Z",
          },
        }),
      ]),
    );
    show();
    expect(
      await screen.findByText("Same visit · Dietitian 11:45 AM"),
    ).toBeVisible();
  });
});

describe("ADM-053 outcome banner", () => {
  it("TC-ADM-053-01 three visits needing an outcome show the plural banner; Show opens the Past tab", async () => {
    request.mockResolvedValue(answer([erpRow()], { needing_outcome: 3 }));
    show();
    expect(
      await screen.findByText(
        "3 past appointments need an outcome — open it and mark Completed or Didn't attend",
      ),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Show" }));
    await waitFor(() => expect(navigation.url).toContain("tab=past"));
  });

  it("TC-ADM-053-02 one visit uses the singular wording", async () => {
    request.mockResolvedValue(answer([erpRow()], { needing_outcome: 1 }));
    show();
    expect(
      await screen.findByText(
        "1 past appointment needs an outcome — open it and mark Completed or Didn't attend",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-053-04 with none needing an outcome there is no banner", async () => {
    request.mockResolvedValue(answer([erpRow()]));
    show();
    await screen.findByRole("tab", { name: "Upcoming (12)" });
    expect(screen.queryByRole("button", { name: "Show" })).toBeNull();
  });
});

describe("ADM-055 details from the list", () => {
  it("TC-ADM-055-09 the Details button puts the visit in the URL, and the dialog asks for it", async () => {
    request.mockImplementation(async (path: string) =>
      path === "/api/appointments"
        ? answer([erpRow()])
        : {
            data: {
              id: "HLC-APP-1",
              patient: { id: "FXO-0012", name: "Rohan Desai", mobile: null },
              service: "endocrinologist",
              practitionerName: "Dr Rao",
              startsAt: "2099-12-15T05:30:00.000Z",
              minutes: 30,
              online: false,
              clinic: "S",
              provider: null,
              linkUrl: null,
              bookedBy: "Clinic",
              status: "Booked",
              canChange: null,
              sameVisit: null,
              cancelled: null,
              history: [],
            },
          },
    );
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Details Rohan Desai" }),
    );
    await waitFor(() =>
      expect(navigation.url).toContain("appointment=HLC-APP-1"),
    );
    expect(await screen.findByRole("dialog")).toBeVisible();
    expect(
      request.mock.calls.some((c) => c[0] === "/api/appointments/HLC-APP-1"),
    ).toBe(true);
  });
});
