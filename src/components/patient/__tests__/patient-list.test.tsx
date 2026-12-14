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
    <PatientList
      clinicLabel="Clinic A · Surat"
      patientDetails={(id) => `/patients/${id}`}
    />,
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
