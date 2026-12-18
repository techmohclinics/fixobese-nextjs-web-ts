import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import AppointmentsList from "@/components/appointments/appointments-list";
import { clinicToday, mapAppointments, mapDayView } from "@/lib/appointments";
const clinicTodayText = () => clinicToday();

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  dayView = dayViewAnswer();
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

const dayViewAnswer = (over: object = {}) => ({
  clinic: "T1",
  days: ["2099-12-15", "2099-12-16"],
  day: "2099-12-15",
  columns: [],
  ...over,
});
let dayView: object = dayViewAnswer();
/** The list answer for the list, the day view's own answer for the day view. */
const serveList = (listAnswer: unknown) =>
  request.mockImplementation(async (path: string) => {
    if (path === "/api/appointments/day-view")
      return { data: mapDayView(dayView) };
    if (path === "/api/patients/clinics")
      return { data: { clinics: [{ id: "T1", name: "Fixobese Surat" }] } };
    return listAnswer;
  });
const show = (canBook = true) =>
  renderWithProviders(<AppointmentsList canBook={canBook} />);

describe("ADM-051 appointments list", () => {
  it("TC-ADM-051-20 the package use the ERP reports (B17) is shown under the visit, and nothing when it is null", async () => {
    serveList(
      answer([
        erpRow({ uses: "1 of 3 endocrinologist visits", trial: false }),
        erpRow({ appointment: "HLC-APP-2", uses: null, trial: null }),
      ]),
    );
    show();
    expect(
      await screen.findByText("1 of 3 endocrinologist visits"),
    ).toBeVisible();
    expect(screen.queryByText(/Not counted against/)).toBeNull();
  });

  it("TC-ADM-051-01 opens on Upcoming, each tab shows its count, and the ERP is asked for the tab", async () => {
    serveList(answer([erpRow()]));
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
    serveList(answer([erpRow()]));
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
    serveList(answer([erpRow()]));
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
    serveList(answer([]));
    show();
    expect(
      await screen.findByText("No appointments in this tab"),
    ).toBeVisible();
  });

  it("TC-ADM-051-07 the Book button shows only with appointment.book", async () => {
    serveList(answer([erpRow()]));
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
    serveList(answer([erpRow()]));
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
    serveList(answer([erpRow()]));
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
    serveList(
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
    serveList(answer([erpRow({ patient: { id: "FXO-9", name: null } })]));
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
    serveList(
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
    serveList(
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
    serveList(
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
    serveList(answer([erpRow()], { needing_outcome: 3 }));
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
    serveList(answer([erpRow()], { needing_outcome: 1 }));
    show();
    expect(
      await screen.findByText(
        "1 past appointment needs an outcome — open it and mark Completed or Didn't attend",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-053-04 with none needing an outcome there is no banner", async () => {
    serveList(answer([erpRow()]));
    show();
    await screen.findByRole("tab", { name: "Upcoming (12)" });
    expect(screen.queryByRole("button", { name: "Show" })).toBeNull();
  });
});

describe("ADM-055 details from the list", () => {
  it("TC-ADM-055-09 the Details button puts the visit in the URL, and the dialog asks for it", async () => {
    request.mockImplementation(async (path: string) =>
      path === "/api/appointments/day-view"
        ? { data: mapDayView(dayView) }
        : path === "/api/patients/clinics"
          ? { data: { clinics: [{ id: "T1", name: "S" }] } }
          : path === "/api/appointments"
            ? answer([erpRow()])
            : {
                data: {
                  id: "HLC-APP-1",
                  patient: {
                    id: "FXO-0012",
                    name: "Rohan Desai",
                    mobile: null,
                  },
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
                  uses: null,
                  trial: null,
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

describe("ADM-054 day view", () => {
  const visit = (over: object = {}) => ({
    appointment: "HLC-APP-7",
    starts_at: "2099-12-15T05:30:00.000Z",
    minutes: 30,
    patient: { id: "FXO-1", name: "Asha Rao" },
    mode: "online",
    status: "Booked",
    link_pending: true,
    ...over,
  });
  const column = (service: string, name: string, visits: object[]) => ({
    practitioner: { id: `P-${name}`, name, role: "x", service },
    visits,
  });

  it("TC-ADM-054-01 shows day chips with Today first and one column per practitioner with ordered tiles", async () => {
    dayView = dayViewAnswer({
      days: [clinicTodayText(), "2099-12-16"],
      day: clinicTodayText(),
      columns: [
        column("endocrinologist", "Dr Rao", [
          visit({
            appointment: "B",
            starts_at: "2099-12-15T06:30:00.000Z",
            patient: { id: "FXO-2", name: "Late Patient" },
            mode: "in_person",
            link_pending: false,
          }),
          visit(),
        ]),
        column("nutritionist", "Hetal", [
          visit({ appointment: "C", link_pending: false, mode: "in_person" }),
        ]),
      ],
    });
    serveList(answer([erpRow()]));
    show();
    const chips = await screen.findByRole("list", { name: "Choose a day" });
    expect(
      within(chips).getByRole("button", { name: "Today" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      await screen.findByRole("heading", { name: "Endocrinologist · Dr Rao" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Dietitian · Hetal" }),
    ).toBeVisible();
    const tiles = screen.getAllByRole("button", {
      name: /, (In person|Online)$/,
    });
    expect(tiles[0]).toHaveAccessibleName("11:00 AM, Asha Rao, Online");
    expect(tiles[1]).toHaveAccessibleName("12:00 PM, Late Patient, In person");
  });

  it("TC-ADM-054-02 an online visit without a link shows 'link pending'", async () => {
    dayView = dayViewAnswer({
      columns: [column("endocrinologist", "Dr Rao", [visit()])],
    });
    serveList(answer([erpRow()]));
    show();
    expect(await screen.findByText("link pending")).toBeVisible();
  });

  it("TC-ADM-054-03 clicking a tile opens that visit's details", async () => {
    dayView = dayViewAnswer({
      columns: [column("endocrinologist", "Dr Rao", [visit()])],
    });
    request.mockImplementation(async (path: string) => {
      if (path === "/api/appointments/day-view")
        return { data: mapDayView(dayView) };
      if (path === "/api/patients/clinics")
        return { data: { clinics: [{ id: "T1", name: "S" }] } };
      if (path.startsWith("/api/appointments/HLC"))
        return new Promise(() => {});
      return answer([erpRow()]);
    });
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "11:00 AM, Asha Rao, Online" }),
    );
    await waitFor(() =>
      expect(navigation.url).toContain("appointment=HLC-APP-7"),
    );
  });

  it("TC-ADM-054-05 a day with no visits says so", async () => {
    serveList(answer([erpRow()]));
    show();
    expect(
      await screen.findByText("No appointments on this day"),
    ).toBeVisible();
  });

  it("TC-ADM-054-06 a clinic outside the user's scope shows the not-found text", async () => {
    request.mockImplementation(async (path: string) => {
      if (path === "/api/appointments/day-view")
        throw new AppError({ kind: "not_found", status: 404 });
      if (path === "/api/patients/clinics")
        return { data: { clinics: [{ id: "T1", name: "S" }] } };
      return answer([erpRow()]);
    });
    show();
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeVisible();
  });

  it("TC-ADM-054-04 with several clinics a selector shows and the day view is asked for the chosen clinic", async () => {
    request.mockImplementation(async (path: string) => {
      if (path === "/api/appointments/day-view")
        return { data: mapDayView(dayView) };
      if (path === "/api/patients/clinics")
        return {
          data: {
            clinics: [
              { id: "T1", name: "Fixobese Surat" },
              { id: "T2", name: "Fixobese Pune" },
            ],
          },
        };
      return answer([erpRow()]);
    });
    show();
    const select = await screen.findByRole("combobox", { name: "Clinic" });
    await userEvent.selectOptions(select, "Fixobese Pune");
    await waitFor(() =>
      expect(
        request.mock.calls.some(
          (c) =>
            c[0] === "/api/appointments/day-view" &&
            c[1]?.params?.clinic === "T2",
        ),
      ).toBe(true),
    );
  });

  it("TC-ADM-054-07 without appointment.book the day view is not drawn and not asked for", async () => {
    serveList(answer([erpRow()]));
    show(false);
    await screen.findByRole("tab", { name: "Upcoming (12)" });
    expect(screen.queryByText("Day view")).toBeNull();
    expect(
      request.mock.calls.some((c) => c[0] === "/api/appointments/day-view"),
    ).toBe(false);
  });
});

describe("HRD-003 appointments accessibility", () => {
  const rules = {
    rules: {
      region: { enabled: false },
      "color-contrast": { enabled: false },
    },
  };
  it("TC-HRD-003-01 the list (rows, empty, failed) and the day view have no axe violations", async () => {
    serveList(
      answer(
        [erpRow(), erpRow({ appointment: "HLC-APP-2", status: "Cancelled" })],
        {
          needing_outcome: 2,
        },
      ),
    );
    const first = show();
    await screen.findAllByText("Rohan Desai");
    expect(await axe(first.container, rules)).toHaveNoViolations();
    cleanup();
    serveList(answer([]));
    const empty = show();
    await screen.findByText("No appointments in this tab");
    expect(await axe(empty.container, rules)).toHaveNoViolations();
    cleanup();
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    const failed = show();
    await screen.findByRole("button", { name: /Try again/ });
    expect(await axe(failed.container, rules)).toHaveNoViolations();
    cleanup();
    dayView = dayViewAnswer({
      days: [clinicTodayText(), "2099-12-16"],
      day: clinicTodayText(),
      columns: [
        {
          practitioner: {
            id: "P-1",
            name: "Dr Rao",
            role: "x",
            service: "endocrinologist",
          },
          visits: [
            {
              appointment: "HLC-APP-7",
              starts_at: "2099-12-15T05:30:00.000Z",
              minutes: 30,
              patient: { id: "FXO-1", name: "Asha Rao" },
              mode: "online",
              status: "Booked",
              link_pending: true,
            },
          ],
        },
      ],
    });
    serveList(answer([erpRow()]));
    const day = show();
    await screen.findByRole("heading", { name: "Endocrinologist · Dr Rao" });
    expect(await axe(day.container, rules)).toHaveNoViolations();
  });
});
