import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import AdminToday from "@/components/home/admin-today";
import {
  ClinicContext,
  makeClinicValue,
} from "@/components/shell/clinic-context";
import { mapAppointments } from "@/lib/appointments";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/home");
  cleanup();
  vi.clearAllMocks();
});

const visit = (id: string, at: string, over: object = {}) => ({
  appointment: id,
  patient: { id: `FXO-${id}`, name: `Patient ${id}` },
  service: "Consultation",
  practitioner: {
    id: "P",
    name: "Dr Rao",
    role: "Endocrinologist",
    service: "endocrinologist",
  },
  starts_at: at,
  minutes: 30,
  attend: { mode: "in_person", clinic: { id: "T1", name: "S" }, link: null },
  booked_by: "Clinic",
  status: "Booked",
  patient_can_change: null,
  same_visit: null,
  ...over,
});
const today = (rows: object[]) =>
  mapAppointments({
    counts: { upcoming: 0, today: rows.length, past: 0, cancelled: 0 },
    needing_outcome: 0,
    page: 1,
    page_size: 100,
    total: rows.length,
    rows,
  });
const serve = (rows: object[], patients: { id: string; name: string }[] = []) =>
  request.mockImplementation(async (path: string) => {
    if (path.startsWith("/api/patients?")) return { data: { rows: patients } };
    if (path === "/api/patients/clinics") return { data: { clinics: [] } };
    return { data: today(rows) };
  });
const show = (
  caps = { canBook: true, canCreate: true, canView: true },
  clinic = "T1",
) =>
  renderWithProviders(
    <ClinicContext.Provider
      value={makeClinicValue(clinic, [
        { id: "T1", name: "Fixobese Surat", isLive: true },
        { id: "T2", name: "Fixobese Pune", isLive: true },
      ])}
    >
      <AdminToday {...caps} />
    </ClinicContext.Provider>,
  );

describe("ADM-001 today header, search and quick actions", () => {
  it("TC-ADM-001-01 the header names the chosen clinic and shows today's date", async () => {
    serve([]);
    show();
    expect(
      await screen.findByRole("heading", { name: "Today at Fixobese Surat" }),
    ).toBeVisible();
    expect(screen.getByText(/^\w+day, \d{1,2} \w+ \d{4}$/)).toBeVisible();
    cleanup();
    show(undefined, "*");
    expect(await screen.findByRole("heading", { name: "Today" })).toBeVisible();
  });

  it("TC-ADM-001-12 the header names the clinic's city when the ERP sends one", async () => {
    serve([]);
    renderWithProviders(
      <ClinicContext.Provider
        value={makeClinicValue("T1", [
          { id: "T1", name: "Fixobese Surat", isLive: true, city: "Surat" },
        ])}
      >
        <AdminToday canBook canCreate canView />
      </ClinicContext.Provider>,
    );
    expect(
      await screen.findByRole("heading", { name: "Today at Surat" }),
    ).toBeVisible();
  });

  it("TC-ADM-001-02 search waits for 2 characters, is debounced, lists matches and links to the patient", async () => {
    serve([], [{ id: "FXO-0012", name: "Sharma Rao" }]);
    show();
    const u = userEvent.setup();
    const box = screen.getByRole("searchbox", { name: "Search patients" });
    await u.type(box, "s");
    expect(
      request.mock.calls.some((c) => String(c[0]).startsWith("/api/patients?")),
    ).toBe(false);
    await u.type(box, "ha");
    const link = await screen.findByRole("link", { name: /Sharma Rao/ });
    expect(link).toHaveAttribute("href", "/patients/FXO-0012");
    expect(
      request.mock.calls
        .filter((c) => String(c[0]).startsWith("/api/patients?"))
        .at(-1)![0],
    ).toContain("search=sha");
    expect(box).toHaveAttribute("maxlength", "140");
  });

  it("TC-ADM-001-03 Enter opens the first match", async () => {
    serve([], [{ id: "FXO-0012", name: "Sharma Rao" }]);
    show();
    const u = userEvent.setup();
    await u.type(screen.getByRole("searchbox"), "sha");
    await screen.findByRole("link", { name: /Sharma Rao/ });
    await u.type(screen.getByRole("searchbox"), "{Enter}");
    await waitFor(() => expect(navigation.url).toBe("/patients/FXO-0012"));
  });

  it("TC-ADM-001-04 no match says so", async () => {
    serve([], []);
    show();
    await userEvent.type(screen.getByRole("searchbox"), "zzzz");
    expect(
      await screen.findByText("No patients match these filters."),
    ).toBeVisible();
  });

  it("TC-ADM-001-05 buttons are drawn only with their capability", async () => {
    serve([]);
    show({ canBook: false, canCreate: false, canView: true });
    await screen.findByRole("heading", { level: 1 });
    expect(
      screen.queryByRole("button", { name: "Book appointment" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "New patient" })).toBeNull();
    cleanup();
    show();
    expect(
      screen.getByRole("button", { name: "Book appointment" }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "New patient" }));
    expect(navigation.url).toBe("/patients/new");
  });

  it("TC-ADM-001-06 a failed search shows our line and Try again, never the raw text", async () => {
    request.mockImplementation(async (path: string) => {
      if (path.startsWith("/api/patients?"))
        throw new AppError({ kind: "server", status: 503 });
      return { data: today([]) };
    });
    show();
    await userEvent.type(screen.getByRole("searchbox"), "sha");
    const alert = await screen.findByText(
      "We could not search patients. Try again.",
    );
    expect(alert).toBeVisible();
    expect(
      within(alert.parentElement as HTMLElement).getByRole("button", {
        name: "Try again",
      }),
    ).toBeVisible();
  });
});

describe("ADM-003 today's schedule", () => {
  it("TC-ADM-003-01 rows are in time order, cancelled visits are hidden, and today's visits are asked for with the clinic", async () => {
    serve([
      visit("B", "2099-12-15T05:00:00.000Z"),
      visit("A", "2099-12-15T03:30:00.000Z"),
      visit("C", "2099-12-15T08:45:00.000Z", { status: "Cancelled" }),
    ]);
    show();
    const rows = await screen.findAllByRole("button", {
      name: /Dr Rao|Patient|Endocrinologist/,
    });
    expect(rows.map((r) => r.getAttribute("aria-label"))).toEqual([
      "9:00 AM, Patient A, Endocrinologist, In-person, Booked",
      "10:30 AM, Patient B, Endocrinologist, In-person, Booked",
    ]);
    const call = request.mock.calls.find((c) => c[0] === "/api/appointments")!;
    expect(call[1].params).toMatchObject({ tab: "today", clinic: "T1" });
    cleanup();
    request.mockClear();
    serve([]);
    show(undefined, "*");
    await waitFor(() =>
      expect(request.mock.calls.some((c) => c[0] === "/api/appointments")).toBe(
        true,
      ),
    );
    expect(
      request.mock.calls.find((c) => c[0] === "/api/appointments")![1].params
        .clinic,
    ).toBeUndefined();
  });

  it("TC-ADM-003-02 an online visit says Online and the meeting URL is never in the page", async () => {
    serve([
      visit("A", "2099-12-15T03:30:00.000Z", {
        attend: {
          mode: "online",
          clinic: { id: "T1", name: "S" },
          link: { url: "https://zoom.us/j/1", provider: "zoom" },
        },
      }),
    ]);
    const { container } = show();
    expect(await screen.findByText(/Online/)).toBeVisible();
    expect(container.innerHTML).not.toContain("zoom.us");
  });

  it("TC-ADM-003-04 no visits says 'No appointments today.'", async () => {
    serve([]);
    show();
    expect(await screen.findByText("No appointments today.")).toBeVisible();
  });

  it("TC-ADM-003-05 a failed load shows our text and Try again", async () => {
    request.mockImplementation(async () => {
      throw new AppError({ kind: "server", status: 503 });
    });
    show();
    expect(
      await screen.findByText("We could not load today's schedule."),
    ).toBeVisible();
    // The KPI tiles fail too (the mock fails every call); the schedule card is the last block.
    expect(
      screen.getAllByRole("button", { name: "Try again" }).at(-1),
    ).toBeVisible();
  });

  it("TC-ADM-003-06 without appointment.view the panel is not drawn and nothing is requested", async () => {
    serve([]);
    show({ canBook: true, canCreate: true, canView: false });
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Today's schedule")).toBeNull();
    expect(request.mock.calls.some((c) => c[0] === "/api/appointments")).toBe(
      false,
    );
  });

  it("TC-ADM-003-07 clicking a row opens that visit's details", async () => {
    serve([visit("HLC-APP-9", "2099-12-15T03:30:00.000Z")]);
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: /Patient HLC-APP-9/ }),
    );
    expect(navigation.url).toBe("/appointments?appointment=HLC-APP-9");
  });
});

describe("HRD-003 Today accessibility", () => {
  const rules = {
    rules: {
      region: { enabled: false },
      "color-contrast": { enabled: false },
    },
  };
  it("TC-HRD-003-01 Today with visits, with none, with search results and failed has no axe violations", async () => {
    serve(
      [
        visit("A", "2099-12-15T05:30:00.000Z"),
        visit("B", "2099-12-15T06:30:00.000Z"),
      ],
      [{ id: "FXO-1", name: "Asha Rao" }],
    );
    const a = show();
    await screen.findByText("Patient A");
    expect(await axe(a.container, rules)).toHaveNoViolations();
    await userEvent.type(screen.getByRole("searchbox"), "Asha");
    await screen.findByText(/Asha Rao/);
    expect(await axe(a.container, rules)).toHaveNoViolations();
    cleanup();
    serve([]);
    const b = show();
    await screen.findByText("No appointments today.");
    expect(await axe(b.container, rules)).toHaveNoViolations();
    cleanup();
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    const c = show();
    await screen.findAllByRole("button", { name: /Try again/ });
    expect(await axe(c.container, rules)).toHaveNoViolations();
  });
});
