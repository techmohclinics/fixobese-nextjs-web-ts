import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PatientList from "@/components/patient/patient-list";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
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

const row = (over: object = {}) => ({
  id: "FXO-0012",
  name: "Rohan Desai",
  onboarding: { status: "PENDING_CLINIC", done: 5 },
  score: { percent: 57, band: "HIGH" },
  active: true,
  nextVisit: { startsAt: "2026-12-15T05:30:00Z", mode: "Online" },
  ...over,
});
const result = (rows: object[], pending = 9, total = rows.length) => ({
  data: { chip: "all", page: 1, pageSize: 20, total, pending, rows },
});

const show = () =>
  renderWithProviders(
    <PatientList clinicLabel="Clinic A · Surat" detailsBase="/patients" />,
  );

describe("SHR-001 patient list", () => {
  it("TC-SHR-001-03 shows the columns, badges, band word and next visit", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(
      result([
        row(),
        row({
          id: "FXO-0013",
          name: "Asha Rao",
          onboarding: { status: "AWAITING_PATIENT", done: 2 },
          score: null,
          active: false,
          nextVisit: null,
        }),
      ]),
    );
    show();
    const link = await screen.findByRole("link", {
      name: /Open details for Rohan Desai/,
    });
    expect(link).toHaveAttribute("href", "/patients/FXO-0012");
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("57% High")).toBeVisible();
    expect(within(rows[1]).getByText(/Pending clinic/)).toBeVisible();
    expect(within(rows[2]).getByText("Awaiting patient (2/5)")).toBeVisible();
    expect(within(rows[2]).getByText("Inactive")).toBeVisible();
    expect(
      screen.getByRole("columnheader", { name: "Next Visit" }),
    ).toBeVisible();
    expect(screen.queryByText(/add patient/i)).toBeNull();
  });

  it("TC-SHR-001-35 the score shows for a complete record even when the ERP counts 4 sections, stays a dash while awaiting the patient, and next visit mode reads online or in person", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(
      result([
        row({
          id: "FXO-26663",
          name: "Shivam K Lad",
          onboarding: { status: "COMPLETE", done: 4 },
          score: { percent: 25, band: "LOW" },
          nextVisit: null,
        }),
        row({
          id: "FXO-2240",
          name: "Deepak Chauhan",
          onboarding: { status: "AWAITING_PATIENT", done: 0 },
          score: null,
          nextVisit: { startsAt: "2027-01-02T04:30:00.000Z", mode: "online" },
        }),
        row({
          id: "FXO-3524",
          name: "Shivam Lad",
          onboarding: { status: "PENDING_CLINIC", done: 5 },
          score: { percent: 22, band: "LOW" },
          nextVisit: {
            startsAt: "2026-12-30T04:30:00.000Z",
            mode: "in_person",
          },
        }),
      ]),
    );
    show();
    await screen.findByRole("link", { name: /Open details for Shivam K Lad/ });
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("25% Low")).toBeVisible();
    expect(within(rows[2]).queryByText(/%/)).toBeNull();
    expect(within(rows[2]).getByText(/10:00 · Online/)).toBeVisible();
    expect(within(rows[3]).getByText("22% Low")).toBeVisible();
    expect(within(rows[3]).getByText(/10:00 · In-person/)).toBeVisible();
  });

  it("TC-SHR-001-11 subtitle carries the clinic and the whole-scope pending count", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([row()], 9));
    show();
    expect(
      await screen.findByText(/Patients assigned to you · Clinic A · Surat/),
    ).toBeVisible();
    expect(screen.getByText(/9 patients still pending\./)).toBeVisible();
  });

  it("TC-SHR-001-17 says '1 patient still pending.' for one", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([row()], 1));
    show();
    expect(await screen.findByText(/1 patient still pending\./)).toBeVisible();
  });

  it("TC-SHR-001-09 one chip at a time; picking one asks the server with that chip and page 1", async () => {
    navigation.reset("/patients?page=3");
    request.mockResolvedValue(result([row()]));
    const u = userEvent.setup();
    show();
    await screen.findByRole("link", { name: /Rohan/ });
    expect(screen.getByRole("radio", { name: "All" })).toBeChecked();
    await u.click(screen.getByRole("radio", { name: "Inactive" }));
    await waitFor(() => expect(navigation.url).toContain("chip=inactive"));
    expect(navigation.url).not.toContain("page=3");
    await waitFor(() =>
      expect(request).toHaveBeenLastCalledWith(
        "/api/patients",
        expect.objectContaining({
          params: expect.objectContaining({ chip: "inactive", page: 1 }),
        }),
      ),
    );
    expect(screen.getByRole("radio", { name: "Inactive" })).toBeChecked();
  });

  it("TC-SHR-001-10 empty result shows the no-match text", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([], 0));
    show();
    expect(
      await screen.findByText("No patients match these filters."),
    ).toBeVisible();
  });

  it("TC-SHR-001-16 a failed load shows an error with Try again, not old rows", async () => {
    navigation.reset("/patients");
    request.mockRejectedValueOnce(new Error("boom"));
    request.mockResolvedValue(result([row()]));
    const u = userEvent.setup();
    show();
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.queryByText("Rohan Desai")).toBeNull();
    await u.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByText("Rohan Desai")).toBeVisible();
  });

  it("TC-SHR-001-13 sends no scope parameters, and a slow earlier response never wins", async () => {
    navigation.reset("/patients?q=sharma");
    let first: (v: unknown) => void = () => {};
    request.mockImplementationOnce(() => new Promise((r) => (first = r)));
    request.mockResolvedValueOnce(
      result([row({ id: "FXO-0099", name: "Newer Result" })]),
    );
    show();
    await waitFor(() => expect(request).toHaveBeenCalled());
    const params = request.mock.calls[0][1].params;
    expect(Object.keys(params).sort()).toEqual(
      ["chip", "page", "pageSize", "search"].sort(),
    );
    navigation.reset("/patients?q=sharma&page=2");
    await screen.findByText("Newer Result");
    first(result([row({ name: "Stale Result" })]));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByText("Stale Result")).toBeNull();
  });
});

describe("ADM-009 admin extras on the patient list", () => {
  const showAdmin = (props: object = {}) =>
    renderWithProviders(
      <PatientList
        addHref="/patients/new"
        clinicLabel="Clinic A · Surat"
        detailsBase="/patients"
        pendingBase="/onboarding"
        {...props}
      />,
    );

  it("TC-ADM-009-01 the Add patient button is drawn only when the page gives an address, and opens it", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([row()]));
    const u = userEvent.setup();
    showAdmin();
    await screen.findByText("Rohan Desai");
    await u.click(screen.getByRole("button", { name: "+ Add patient" }));
    expect(navigation.url).toBe("/patients/new");
    cleanup();
    show();
    await screen.findByText("Rohan Desai");
    expect(screen.queryByRole("button", { name: "+ Add patient" })).toBeNull();
  });

  it("TC-ADM-009-02 a patient whose onboarding is not complete opens the assessment record; a complete one opens Patient details", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(
      result([
        row({ id: "FXO-1", name: "Pending Clinic" }),
        row({
          id: "FXO-2",
          name: "Awaiting Patient",
          onboarding: { status: "AWAITING_PATIENT", done: 2 },
        }),
        row({
          id: "FXO-3",
          name: "All Done",
          onboarding: { status: "COMPLETE", done: 5 },
        }),
      ]),
    );
    showAdmin();
    const href = async (name: RegExp) =>
      (await screen.findByRole("link", { name })).getAttribute("href");
    expect(await href(/Pending Clinic/)).toBe("/onboarding/FXO-1");
    expect(await href(/Awaiting Patient/)).toBe("/onboarding/FXO-2");
    expect(await href(/All Done/)).toBe("/patients/FXO-3");
  });

  it("TC-ADM-009-03 without a pending address (other roles) every row opens Patient details", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([row()]));
    show();
    expect(
      (await screen.findByRole("link", { name: /Rohan Desai/ })).getAttribute(
        "href",
      ),
    ).toBe("/patients/FXO-0012");
  });

  it("TC-ADM-009-05 showing the page again after 30 s or more hidden refetches; a short absence does not", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([row()]));
    const now = vi.spyOn(Date, "now");
    now.mockReturnValue(1_000_000);
    showAdmin();
    await screen.findByText("Rohan Desai");
    const calls = request.mock.calls.length;
    const visibility = (state: "hidden" | "visible") => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        value: state,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    };
    visibility("hidden");
    now.mockReturnValue(1_010_000);
    visibility("visible");
    expect(request.mock.calls.length).toBe(calls);
    visibility("hidden");
    now.mockReturnValue(1_050_000);
    visibility("visible");
    await waitFor(() => expect(request.mock.calls.length).toBe(calls + 1));
    now.mockRestore();
  });

  it("TC-ADM-009-06 a failed load shows an error with retry and the Add button still works", async () => {
    navigation.reset("/patients");
    request.mockRejectedValue(new Error("boom"));
    const u = userEvent.setup();
    showAdmin();
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.queryByText(/boom/)).toBeNull();
    await u.click(screen.getByRole("button", { name: "+ Add patient" }));
    expect(navigation.url).toBe("/patients/new");
  });

  it("TC-ADM-009-07 the Flag column shows a dash while the ERP sends no flags", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([row()]));
    showAdmin();
    await screen.findByText("Rohan Desai");
    const body = screen.getAllByRole("row")[1];
    expect(within(body).getAllByText("—").length).toBeGreaterThan(0);
  });
});

describe("guide v2 list changes", () => {
  it("TC-SHR-001-30 an open wellbeing flag shows its reasons in the Flag column, with the day it covers from; a skipped onboarding has its own badge", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(
      result([
        row({
          flag: {
            reasons: ["Persistent nausea", "Very bad mood"],
            since: "2026-12-13",
          },
        }),
        row({
          id: "FXO-0013",
          name: "Asha Rao",
          onboarding: { status: "SKIPPED_BY_PATIENT", done: 2 },
          flag: null,
        }),
      ]),
    );
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-16T09:00:00Z"),
    });
    show();
    const flag = await screen.findByText(
      "Persistent nausea, Very bad mood · 3 days",
    );
    vi.useRealTimers();
    expect(flag).toHaveAttribute("title", "Open since 2026-12-13");
    expect(screen.getByText("Skipped by patient")).toBeVisible();
  });
});

describe("flag days", () => {
  it("TC-SHR-001-31 counts the flag's days in clinic time: today shows none, yesterday '1 day'", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(
      result([
        row({ flag: { reasons: ["Low mood"], since: "2026-12-16" } }),
        row({
          id: "FXO-0014",
          name: "Meera Iyer",
          flag: { reasons: ["Nausea"], since: "2026-12-15" },
        }),
      ]),
    );
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-16T09:00:00Z"),
    });
    show();
    expect(await screen.findByText("Low mood")).toBeVisible();
    expect(screen.getByText("Nausea · 1 day")).toBeVisible();
    vi.useRealTimers();
  });
});

describe("guide v5 list changes", () => {
  it("TC-SHR-001-33 the Flag column shows each reason with the days the ERP counts for it", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(
      result([
        row({
          flag: {
            reasons: ["Persistent nausea", "Very bad mood"],
            since: "2026-12-13",
            entries: [
              { reason: "Persistent nausea", days: 3 },
              { reason: "Very bad mood", days: 1 },
            ],
          },
        }),
      ]),
    );
    show();
    expect(
      await screen.findByText(
        "Persistent nausea · 3 days, Very bad mood · 1 day",
      ),
    ).toBeVisible();
  });

  it("TC-SHR-001-34 choosing a sort sends it to the list and keeps it in the address", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(result([row()]));
    show();
    await screen.findByText("Rohan Desai");
    await userEvent.selectOptions(screen.getByLabelText("Sort by"), "Name A–Z");
    expect(navigation.url).toContain("order=name");
  });
});
