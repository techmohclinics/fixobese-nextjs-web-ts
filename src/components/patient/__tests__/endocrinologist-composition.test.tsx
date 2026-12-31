import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PatientList from "@/components/patient/patient-list";
import PatientDetails from "@/components/patient/patient-details";
import ConsultationsList from "@/components/patient/consultations-list";
import { mapConsultations } from "@/lib/consultations";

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
vi.mock("@/components/patient/comments-activity", () => ({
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

const listResult = (pending: number, total = 1) => ({
  data: {
    chip: "all",
    page: 1,
    pageSize: 20,
    total,
    pending,
    rows: [
      {
        id: "FXO-0012",
        name: "Rohan Desai",
        onboarding: { status: "PENDING_CLINIC", done: 5 },
        score: null,
        active: true,
        nextVisit: null,
      },
    ],
  },
});

describe("END-008 My Patients for the Endocrinologist", () => {
  it("TC-END-008-02 the subtitle is the FRD sentence ending with the pending count, and there is no Add patient button", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(listResult(3));
    renderWithProviders(
      <PatientList clinicLabel="Clinic A · Surat" detailsBase="/patients" />,
    );
    expect(
      await screen.findByText(
        "Patients assigned to you · Clinic A · Surat. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. 3 patients still pending.",
      ),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /add patient/i })).toBeNull();
  });

  it("TC-END-008-03 the pending count reads 0 patients, 1 patient, 2 patients", async () => {
    navigation.reset("/patients");
    for (const [count, text] of [
      [0, "0 patients still pending."],
      [1, "1 patient still pending."],
      [2, "2 patients still pending."],
    ] as const) {
      request.mockResolvedValue(listResult(count));
      const view = renderWithProviders(
        <PatientList clinicLabel="Clinic A" detailsBase="/patients" />,
      );
      expect(
        await screen.findByText(new RegExp(`${text.replace(".", "\\.")}$`)),
      ).toBeVisible();
      view.unmount();
    }
  });

  it("TC-END-008-04 two clinics are joined with ' / ' in the subtitle and the footer reads N of M · clinics", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(listResult(1, 1));
    renderWithProviders(
      <PatientList clinicLabel="Clinic A / Clinic B" detailsBase="/patients" />,
    );
    expect(
      await screen.findByText(
        /Patients assigned to you · Clinic A \/ Clinic B\./,
      ),
    ).toBeVisible();
    expect(screen.getByText("1 of 1 · Clinic A / Clinic B")).toBeVisible();
  });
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
const serveDetails = (canPrescribe: boolean, active = true) =>
  request.mockImplementation(async (path: string) =>
    path.endsWith("/prescriptions")
      ? { data: { canPrescribe, prescriptions: [], medicines: [] } }
      : { data: { ...overview, header: { ...header, active } } },
  );
const details = (canPrescribe: boolean) =>
  renderWithProviders(
    <PatientDetails
      canPrescribe={canPrescribe}
      listHref="/patients"
      patientId="FXO-0012"
      tabs={["overview", "activity", "medicines"]}
    />,
  );

describe("END-009 patient details actions for the Endocrinologist", () => {
  it("TC-END-009-02 the header has Prescribe & Titrate pointing at Prescribe with the patient chosen", async () => {
    navigation.reset("/patients/FXO-0012");
    serveDetails(true);
    details(true);
    const link = await screen.findByRole("link", {
      name: "Prescribe for Rohan Desai",
    });
    expect(link).toHaveTextContent("Prescribe & Titrate");
    expect(link).toHaveAttribute("href", "/prescribe?patient=FXO-0012");
  });

  it("TC-END-009-03 the Prescriptions card shows Prescribe only when the ERP allows, and See dose history opens the Medicines tab", async () => {
    navigation.reset("/patients/FXO-0012");
    serveDetails(true);
    const u = userEvent.setup();
    details(true);
    const card = (
      await screen.findByRole("heading", { name: "Prescriptions" })
    ).closest("div")!.parentElement!;
    expect(
      await within(card).findByRole("link", {
        name: "Prescribe for Rohan Desai",
      }),
    ).toHaveAttribute("href", "/prescribe?patient=FXO-0012");
    await u.click(
      within(card).getByRole("button", { name: "See dose history" }),
    );
    expect(screen.getByRole("tab", { name: "Medicines" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("TC-END-009-04 the view has no edit controls for care team, upcoming visits or the like", async () => {
    navigation.reset("/patients/FXO-0012");
    serveDetails(true);
    details(true);
    const team = (await screen.findByRole("heading", { name: "Care team" }))
      .parentElement!;
    expect(within(team).queryAllByRole("button")).toHaveLength(0);
    expect(within(team).queryAllByRole("textbox")).toHaveLength(0);
  });

  it("TC-END-009-06 without the capability no Prescribe button is drawn, anywhere", async () => {
    navigation.reset("/patients/FXO-0012");
    serveDetails(true);
    details(false);
    await screen.findByRole("heading", { name: "Rohan Desai" });
    expect(screen.queryByRole("link", { name: /Prescribe/ })).toBeNull();
    expect(screen.queryByText("Prescribe & Titrate")).toBeNull();
  });

  it("TC-END-009-07 an inactive patient keeps the Prescribe buttons", async () => {
    navigation.reset("/patients/FXO-0012");
    serveDetails(true, false);
    details(true);
    expect(await screen.findByText("Inactive")).toBeVisible();
    expect(
      screen.getAllByRole("link", { name: "Prescribe for Rohan Desai" }).length,
    ).toBeGreaterThanOrEqual(1);
  });
});

const NOW = new Date("2026-12-08T04:00:00Z");
const visit = (over: object = {}) => ({
  appointment: "A1",
  starts_at: "2026-12-08T03:30:00Z",
  minutes: 30,
  patient: { id: "FXO-0012", name: "Rohan Desai" },
  mode: "online",
  link: { url: null, provider: "zoom" },
  link_pending: true,
  status: "Due now",
  can_mark_attended: true,
  service: "Follow-up",
  ...over,
});

describe("END-024 consultations for the Endocrinologist", () => {
  it("TC-END-024-01 the subtitle and the info note are the FRD strings", async () => {
    request.mockResolvedValue({
      data: mapConsultations({
        today: { count: 1, rows: [visit()], empty: null },
        upcoming: { count: 0, page: 1, page_size: 25, rows: [], empty: null },
      }),
    });
    renderWithProviders(
      <ConsultationsList
        now={() => NOW}
        openTemplate="/patients/{id}"
        role="endocrinologist"
      />,
    );
    expect(
      await screen.findByText(
        "Your endocrinologist visits — join online ones with the link the front desk added, open the patient, and mark them attended.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom.",
      ),
    ).toBeVisible();
  });

  it("TC-END-024-04 and TC-END-024-08 a link-pending visit has no Join, and Open goes to Patient Details", async () => {
    request.mockResolvedValue({
      data: mapConsultations({
        today: { count: 1, rows: [visit()], empty: null },
        upcoming: { count: 0, page: 1, page_size: 25, rows: [], empty: null },
      }),
    });
    renderWithProviders(
      <ConsultationsList
        now={() => NOW}
        openTemplate="/patients/{id}"
        role="endocrinologist"
      />,
    );
    await screen.findByText("Rohan Desai");
    expect(screen.queryByRole("link", { name: /^Join/ })).toBeNull();
    expect(screen.getByText("Link pending")).toBeVisible();
    expect(screen.getByRole("link", { name: /Open/ })).toHaveAttribute(
      "href",
      "/patients/FXO-0012",
    );
    expect(
      screen.getByRole("button", {
        name: /Mark consultation with Rohan Desai as attended/,
      }),
    ).toBeVisible();
  });
});
