import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import { mapConsultations } from "@/lib/consultations";
import ConsultationsList from "@/components/patient/consultations-list";
import DietPlanCard from "@/components/patient/diet-plan-card";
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

const NOW = new Date("2026-12-08T04:00:00Z");
const plan = (over: object = {}) => ({
  id: "P-1",
  version: 1,
  status: "Published",
  name: "Veg plan",
  startDate: "2026-12-01",
  sameEveryDay: true,
  publishedAt: "2026-12-05T05:00:00.000Z",
  publishedBy: "Pooja",
  savedAt: "2026-12-05T05:00:00.000Z",
  savedBy: "Pooja",
  days: [],
  ...over,
});
const builder = (over: object = {}) => ({
  data: {
    hadConsult: true,
    targets: null,
    draft: null,
    published: plan(),
    versions: [],
    ...over,
  },
});

describe("DIE-011 Diet plan card on the Dietitian's Patient details", () => {
  it("TC-DIE-011-05 a published plan shows Published, the date and time, and Open plan and Adjust plan link to the plan and the targets", async () => {
    request.mockResolvedValue(builder());
    renderWithProviders(<DietPlanCard patientId="FXO-0042" />);
    expect(await screen.findByText("Published")).toBeVisible();
    expect(screen.getByText(/05 Dec 2026/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Open plan" })).toHaveAttribute(
      "href",
      "/diet-plans/FXO-0042",
    );
    expect(screen.getByRole("link", { name: "Adjust plan" })).toHaveAttribute(
      "href",
      "/macro-targets?patient=FXO-0042",
    );
    expect(request).toHaveBeenCalledWith("/api/diet-plans/FXO-0042");
  });

  it("TC-DIE-011-06 with no consult the status is Not set and Open plan is disabled with the reason", async () => {
    request.mockResolvedValue(builder({ hadConsult: false, published: null }));
    renderWithProviders(<DietPlanCard patientId="FXO-0042" />);
    expect(await screen.findByText("Not set")).toBeVisible();
    expect(screen.getByRole("button", { name: "Open plan" })).toBeDisabled();
    expect(
      screen.getByText("Book a dietitian consult first to build a diet plan."),
    ).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Adjust plan" }),
    ).not.toBeInTheDocument();
  });

  it("TC-DIE-011-10 a draft shows Draft; a patient with a consult and no plan shows Not set with the dash for last published", async () => {
    request.mockResolvedValue(
      builder({
        draft: plan({ status: "Draft", publishedAt: null }),
        published: null,
      }),
    );
    renderWithProviders(<DietPlanCard patientId="FXO-1" />);
    expect(await screen.findByText("Draft")).toBeVisible();
    expect(screen.getByText("—")).toBeVisible();
    cleanup();
    request.mockResolvedValue(builder({ published: null }));
    renderWithProviders(<DietPlanCard patientId="FXO-1" />);
    expect(await screen.findByText("Not set")).toBeVisible();
    expect(screen.getByRole("link", { name: "Open plan" })).toBeVisible();
  });

  it("TC-DIE-011-11 a failed load says so and offers no links", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "network", code: "network_error" }),
    );
    renderWithProviders(<DietPlanCard patientId="FXO-1" />);
    expect(
      await screen.findByText("The diet plan could not be loaded."),
    ).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Open plan" }),
    ).not.toBeInTheDocument();
  });
});

describe("DIE-010 My patients for the Dietitian", () => {
  const list = (rows: object[], pending: number) => ({
    data: {
      chip: "all",
      page: 1,
      pageSize: 20,
      total: rows.length,
      pending,
      rows,
    },
  });
  const show = () =>
    renderWithProviders(
      <PatientList clinicLabel="Clinic A · Surat" detailsBase="/patients" />,
    );

  it("TC-DIE-010-02 the subtitle names the clinic and uses the plural and the singular exactly, and there is no Add patient button", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(list([], 4));
    show();
    expect(
      await screen.findByText(
        "Patients assigned to you · Clinic A · Surat. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. 4 patients still pending.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /Add patient/ }),
    ).not.toBeInTheDocument();
    cleanup();
    request.mockResolvedValue(list([], 1));
    show();
    expect(
      await screen.findByText(
        /It's complete only when all 7 are done\. 1 patient still pending\.$/,
      ),
    ).toBeVisible();
  });

  it("TC-DIE-010-06 a search with no match says so", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue(list([], 0));
    show();
    expect(
      await screen.findByText("No patients match these filters."),
    ).toBeVisible();
  });
});

describe("DIE-012 Consultations for the Dietitian", () => {
  const row = (over: object = {}) => ({
    appointment: "A1",
    starts_at: "2026-12-08T03:30:00Z",
    minutes: 30,
    patient: { id: "FXO-0042", name: "Anita Rao" },
    mode: "online",
    link: { url: null, provider: "zoom" },
    link_pending: false,
    status: "Due now",
    can_mark_attended: true,
    ...over,
  });
  const data = (today: object[], upcoming: object[] = []) => ({
    data: mapConsultations({
      today: { count: today.length, rows: today, empty: null },
      upcoming: {
        count: upcoming.length,
        page: 1,
        page_size: 25,
        rows: upcoming,
        empty: null,
      },
    }),
  });
  const show = () =>
    renderWithProviders(
      <ConsultationsList
        now={() => NOW}
        openTemplate="/macro-targets?patient={id}"
        role="dietitian"
      />,
    );

  it("TC-DIE-012-01 the subtitle and the info note are the exact texts", async () => {
    request.mockResolvedValue(data([row()]));
    show();
    expect(
      await screen.findByText(
        "Your dietitian visits — join online ones with the link the front desk added, open the patient, and mark them attended.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom.",
      ),
    ).toBeVisible();
  });

  it("TC-DIE-012-02 each visit shows what it counts against: the free trial and a series visit", async () => {
    request.mockResolvedValue(
      data([
        row({ uses: "The nutritionist trial", trial: true }),
        row({
          appointment: "A2",
          patient: { id: "FXO-0043", name: "Dev Shah" },
          uses: "3 of 7 dietitian visits",
          trial: false,
        }),
      ]),
    );
    show();
    expect(await screen.findByText("The nutritionist trial")).toBeVisible();
    expect(screen.getByText("3 of 7 dietitian visits")).toBeVisible();
  });

  it("TC-DIE-012-04 Open goes to Macro targets with the patient chosen", async () => {
    request.mockResolvedValue(data([row()]));
    show();
    const open = await screen.findByRole("link", { name: /Open/ });
    expect(open).toHaveAttribute("href", "/macro-targets?patient=FXO-0042");
  });

  it("TC-DIE-012-11 with no visits both lists say so", async () => {
    request.mockResolvedValue(data([], []));
    show();
    expect(await screen.findByText("No consultations today.")).toBeVisible();
    expect(screen.getByText("No upcoming consultations.")).toBeVisible();
  });
});
