import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import PatientDetails from "@/components/patient/patient-details";
import {
  PATIENT_SECTION_REFUSED,
  reportSectionRefusal,
} from "@/lib/api/scope-lost";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));
vi.mock("@/components/patient/comments-activity", () => ({
  default: () => null,
}));
vi.mock("@/components/patient/prescriptions-card", () => ({
  default: () => null,
}));
vi.mock("@/components/patient/medicines-tab", () => ({
  default: () => <p>medicines tab body</p>,
}));
// The package card has its own tests (package-card.test.tsx).
vi.mock("@/components/patient/package-card", () => ({ default: () => null }));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const header = {
  id: "FXO-0012",
  name: "Rohan Desai",
  sex: "M",
  age: 41,
  clinic: "Clinic A · Surat",
  active: true,
};
const overview = {
  header,
  careTeam: {
    COUNSELLOR: ["Meera Iyer"],
    ENDOCRINOLOGIST: ["Dr Rao"],
    DIETITIAN: ["Kavya N"],
  },
  visits: [],
  assessment: null,
  values: null,
  records: null,
};
const show = (tabs: ("overview" | "activity" | "medicines")[]) =>
  renderWithProviders(
    <PatientDetails listHref="/list" patientId="FXO-0012" tabs={tabs} />,
  );

describe("SHR-002 patient details shell", () => {
  it("TC-SHR-002-01 shows avatar initials, name, Active badge, identity line and subtitle", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockResolvedValue({ data: overview });
    show(["overview", "medicines"]);
    expect(
      await screen.findByRole("heading", { name: "Rohan Desai" }),
    ).toBeVisible();
    expect(screen.getByText("RD")).toBeVisible();
    expect(screen.getByText("Active")).toBeVisible();
    expect(
      screen.getByText("FXO-0012 · M · 41 yrs · Clinic A · Surat"),
    ).toBeVisible();
    expect(screen.getByText(/The same view for every role/)).toBeVisible();
  });

  it("TC-SHR-002-03 shows only the tabs the role has", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockResolvedValue({ data: overview });
    show(["overview", "medicines"]);
    await screen.findByRole("tablist");
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "Overview",
      "Medicines",
    ]);
  });

  it("TC-SHR-002-04 opens ?tab=medicines, and falls back to Overview for a tab the role lacks", async () => {
    request.mockResolvedValue({ data: overview });
    navigation.reset("/patients/FXO-0012?tab=medicines");
    const first = show(["overview", "medicines"]);
    await screen.findByRole("tablist");
    expect(screen.getByRole("tab", { name: "Medicines" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    first.unmount();
    navigation.reset("/patients/FXO-0012?tab=activity");
    show(["overview", "medicines"]);
    await screen.findByRole("tablist");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByRole("tab", { name: "Activity" })).toBeNull();
  });

  it("TC-SHR-009-15 the Medicines tab mounts the medicines body", async () => {
    navigation.reset("/patients/FXO-0012?tab=medicines");
    request.mockResolvedValue({ data: overview });
    show(["overview", "medicines"]);
    expect(await screen.findByText("medicines tab body")).toBeVisible();
  });

  it("TC-SHR-002-07 not-found and forbidden look the same and show no patient data", async () => {
    navigation.reset("/patients/FXO-0999");
    const texts: string[] = [];
    for (const kind of ["not_found", "forbidden"] as const) {
      request.mockRejectedValueOnce(new AppError({ kind, status: 404 }));
      const view = show(["overview"]);
      await screen.findByRole("alert");
      texts.push(screen.getByRole("alert").textContent ?? "");
      view.unmount();
    }
    expect(texts[0]).toBe(texts[1]);
    expect(texts[0]).not.toContain("FXO-0999");
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("TC-SHR-012-20 when a section of the open patient is refused and the patient is gone from scope, the page flips to not-found and shows no patient data", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockResolvedValueOnce({ data: overview });
    show(["overview", "medicines"]);
    expect(
      await screen.findByRole("heading", { name: "Rohan Desai" }),
    ).toBeVisible();
    request.mockRejectedValue(new AppError({ kind: "not_found", status: 404 }));
    act(() => reportSectionRefusal("/api/patients/FXO-0012/records", 404));
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeVisible();
    expect(screen.queryByText("Rohan Desai")).toBeNull();
  });

  it("TC-SHR-012-21 a missing file or row for a patient still in scope does not flip the page, and another patient's refusal is ignored", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockResolvedValue({ data: overview });
    show(["overview", "medicines"]);
    await screen.findByRole("heading", { name: "Rohan Desai" });
    act(() => reportSectionRefusal("/api/patients/FXO-0012/records/x", 404));
    act(() => reportSectionRefusal("/api/patients/FXO-0099/records", 404));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("heading", { name: "Rohan Desai" })).toBeVisible();
  });

  it("TC-SHR-012-22 only a 404 on a section path of a patient is reported", () => {
    const seen: string[] = [];
    const on = (e: Event) =>
      seen.push((e as CustomEvent<{ patientId: string }>).detail.patientId);
    window.addEventListener(PATIENT_SECTION_REFUSED, on);
    reportSectionRefusal("/api/patients/FXO-1/records", 404);
    reportSectionRefusal("/api/patients/FXO-1", 404);
    reportSectionRefusal("/api/patients/FXO-2/records", 500);
    reportSectionRefusal("/api/appointments/FXO-3/x", 404);
    reportSectionRefusal("/api/patients/FXO%2D4/comments?x=1", 404);
    window.removeEventListener(PATIENT_SECTION_REFUSED, on);
    expect(seen).toEqual(["FXO-1", "FXO-4"]);
  });

  it("TC-ADM-010-08 the Mark inactive button is drawn only with patient.set_active, and reloads the patient after a change", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockResolvedValue({ data: overview });
    const { unmount } = show(["overview"]);
    await screen.findByRole("heading", { name: "Rohan Desai" });
    expect(screen.queryByRole("button", { name: "Mark inactive" })).toBeNull();
    unmount();
    renderWithProviders(
      <PatientDetails
        canSetActive
        listHref="/list"
        patientId="FXO-0012"
        tabs={["overview"]}
      />,
    );
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "Mark inactive" }));
    request.mockResolvedValue({
      data: { ...overview, header: { ...header, active: false } },
    });
    request.mockResolvedValueOnce({ data: { id: "FXO-0012", active: false } });
    await u.click(screen.getByRole("button", { name: "Confirm" }));
    expect(await screen.findByText("Inactive")).toBeVisible();
  });

  it("TC-SHR-002-09 a network failure shows an error with Try again, not not-found", async () => {
    navigation.reset("/patients/FXO-0012");
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    request.mockResolvedValue({ data: overview });
    const u = userEvent.setup();
    show(["overview"]);
    await screen.findByRole("alert");
    await u.click(screen.getByRole("button", { name: /try again/i }));
    expect(
      await screen.findByRole("heading", { name: "Rohan Desai" }),
    ).toBeVisible();
  });
});

describe("END-010 record reading button", () => {
  const withValues = {
    ...overview,
    values: {
      months: ["2026-10", "2026-11", "2026-12"],
      labs: [],
      body: [
        { id: "bf", type: "body_fat", latest: null, values: [] },
        { id: "mm", type: "muscle_mass", latest: null, values: [] },
      ],
    },
  };
  it("TC-END-010-01 the button shows only when the person may record readings", async () => {
    request.mockResolvedValue({ data: withValues });
    renderWithProviders(
      <PatientDetails
        canRecordReading
        listHref="/list"
        patientId="FXO-0012"
        tabs={["overview"]}
      />,
    );
    expect(
      await screen.findByRole("button", { name: "+ Record reading" }),
    ).toBeVisible();
    cleanup();
    request.mockResolvedValue({ data: withValues });
    show(["overview"]);
    await screen.findByText("Rohan Desai");
    expect(
      screen.queryByRole("button", { name: "+ Record reading" }),
    ).toBeNull();
  });
});

describe("ADM-015 card gating", () => {
  it("TC-ADM-015-07 the App account card is drawn only with app_account.manage", async () => {
    request.mockImplementation(async (path: string) =>
      path.endsWith("/app-account")
        ? {
            data: {
              status: "no_app_account",
              joined: null,
              mobile: null,
              whatsapp: null,
              reminders: null,
              signedUpAt: null,
              lastActiveAt: null,
              linkSentAt: null,
              canSendLink: false,
              consent: null,
            },
          }
        : { data: overview },
    );
    renderWithProviders(
      <PatientDetails
        canManageApp
        listHref="/list"
        patientId="FXO-0012"
        tabs={["overview"]}
      />,
    );
    expect(await screen.findByText("App account & consent")).toBeVisible();
    cleanup();
    show(["overview"]);
    await screen.findByText("Rohan Desai");
    expect(screen.queryByText("App account & consent")).toBeNull();
  });

  it("TC-ADM-057-07 the Book appointment button shows only with appointment.book and opens the dialog for this patient", async () => {
    request.mockImplementation(async (path: string) =>
      path.startsWith("/api/patients/clinics")
        ? { data: { clinics: [] } }
        : { data: overview },
    );
    show(["overview"]);
    await screen.findByText("Rohan Desai");
    expect(
      screen.queryByRole("button", { name: "+ Book appointment" }),
    ).toBeNull();
    cleanup();
    renderWithProviders(
      <PatientDetails
        canBook
        listHref="/list"
        patientId="FXO-0012"
        tabs={["overview"]}
      />,
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "+ Book appointment" }),
    );
    expect(await screen.findByText(/Rohan Desai · FXO-0012/)).toBeVisible();
  });
});
