import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import labelsJson from "../../../../public/ui-labels-en.json";
import AdherenceCard from "@/components/patient/adherence-card";
import UpcomingVisitsCard from "@/components/patient/upcoming-visits-card";
import PatientList from "@/components/patient/patient-list";
import { formatIdentityLine } from "@/lib/patient";
import { portalShellUser } from "@/lib/portal-user";
import type { Me } from "@/lib/auth/types";
import type { LabelTranslator, UiLabels } from "@/types";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const t = ((key: never, values?: never) =>
  getUiLabelValue(
    labelsJson as unknown as UiLabels,
    key,
    values,
  )) as unknown as LabelTranslator;

const me = (clinics: { is_live?: boolean | null }[]) =>
  ({
    user: { full_name: "Dr. Rohan Mehta" },
    capabilities: [],
    clinics: clinics.map((c, i) => ({
      id: `T${i}`,
      name: `Clinic ${i}`,
      ...c,
    })),
  }) as unknown as Me;

describe("FRD 2.1 clinic status in the profile card", () => {
  it("TC-END-001-41 open when a linked clinic is live, closed when none is", () => {
    expect(
      portalShellUser(me([{ is_live: true }]), ["endocrinologist"]).clinicOpen,
    ).toBe(true);
    expect(
      portalShellUser(me([{ is_live: false }]), ["endocrinologist"]).clinicOpen,
    ).toBe(false);
    expect(
      portalShellUser(me([{ is_live: false }, { is_live: true }]), [
        "endocrinologist",
      ]).clinicOpen,
    ).toBe(true);
  });
  it("TC-END-001-42 unknown when the ERP sent no live flag", () => {
    expect(
      portalShellUser(me([{}]), ["endocrinologist"]).clinicOpen,
    ).toBeNull();
    expect(portalShellUser(me([]), ["endocrinologist"]).clinicOpen).toBeNull();
  });
});

describe("FRD 4.7 activity adherence", () => {
  it("TC-SHR-006-11 shows the activity percentage when the ERP sends it", () => {
    renderWithProviders(
      <AdherenceCard
        activity={{ percent: 40, days: 30 }}
        diet={{ percent: 75, days: 30 }}
      />,
    );
    expect(screen.getByText("40%")).toBeVisible();
    expect(
      screen.getByRole("progressbar", { name: "Activity adherence: 40%" }),
    ).toHaveAttribute("aria-valuenow", "40");
  });
  it("TC-SHR-006-12 keeps the dash until the ERP sends it", () => {
    renderWithProviders(<AdherenceCard diet={{ percent: 75, days: 30 }} />);
    expect(screen.getByText(/Not available yet/)).toBeVisible();
  });
});

describe("FRD 4.1 identity line without an age", () => {
  it("TC-SHR-013-21 leaves a missing age out instead of '0 yrs'", () => {
    const base = { id: "FXO-0042", clinic: "Clinic A", age: null };
    expect(formatIdentityLine({ ...base, sex: "F" }, t)).toBe(
      "FXO-0042 · F · Clinic A",
    );
    expect(formatIdentityLine({ ...base, sex: null }, t)).toBe(
      "FXO-0042 · Clinic A",
    );
  });
});

describe("FRD 4.3 visit row without a consultant role", () => {
  it("TC-SHR-003-21 has no doubled separator", () => {
    renderWithProviders(
      <UpcomingVisitsCard
        now={() => new Date("2026-12-10T00:00:00Z")}
        visits={[
          {
            id: "V1",
            startsAt: "2026-12-15T05:30:00Z",
            role: null,
            mode: "online",
          },
        ]}
      />,
    );
    const item = screen.getByRole("listitem");
    expect(item.textContent).not.toMatch(/·\s*·/);
    expect(item.textContent).toMatch(/Online/);
  });
});

describe("FRD 3 row click", () => {
  it("TC-SHR-001-21 clicking a patient row anywhere opens the patient", async () => {
    navigation.reset("/patients");
    request.mockResolvedValue({
      data: {
        chip: "all",
        page: 1,
        pageSize: 20,
        total: 1,
        pending: 0,
        rows: [
          {
            id: "FXO-0012",
            name: "Rohan Desai",
            onboarding: { status: "COMPLETE", done: 5 },
            score: { percent: 57, band: "HIGH" },
            active: true,
            nextVisit: null,
          },
        ],
      },
    });
    renderWithProviders(
      <PatientList clinicLabel="Clinic A" detailsBase="/patients" />,
    );
    const cell = await screen.findByText("57% High");
    await userEvent.click(cell);
    expect(navigation.url).toBe("/patients/FXO-0012");
  });
});
