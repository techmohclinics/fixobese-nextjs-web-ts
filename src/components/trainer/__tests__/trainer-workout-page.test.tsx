import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import TrainerWorkoutPage from "@/components/trainer/trainer-workout-page";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
// The shared sections have their own tests (ADM-080 to 084, SHR-003, SHR-008): here only how the trainer's page puts them together.
vi.mock("@/components/patient/activity-summary", () => ({
  default: ({ onLoaded }: { onLoaded: (d: string) => void }) => {
    queueMicrotask(() => onLoaded("2026-12-24"));
    return <div>summary</div>;
  },
}));
vi.mock("@/components/patient/activity-day", () => ({
  default: (p: { fixedMode: string; patientId: string; today: string }) => (
    <div>{`day ${p.fixedMode} ${p.patientId} ${p.today}`}</div>
  ),
}));
vi.mock("@/components/patient/plan-panel", () => ({
  default: (p: { fixedView: string; canEnd: boolean; canExtend: boolean }) => (
    <div>{`plan ${p.fixedView} end=${p.canEnd} extend=${p.canExtend}`}</div>
  ),
}));
vi.mock("@/components/patient/prescriptions-card", () => ({
  default: (p: { viewOnly?: boolean; prescribe?: unknown }) => (
    <div>{`rx viewOnly=${p.viewOnly} prescribe=${p.prescribe ? "yes" : "no"}`}</div>
  ),
}));
vi.mock("@/components/patient/care-team-card", () => ({
  default: (p: { variant?: string }) => <div>{`care ${p.variant}`}</div>,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const overview = {
  header: {
    id: "FX-1042",
    name: "Anita Rao",
    sex: "F",
    age: 42,
    clinic: "Clinic A · Surat",
    active: true,
  },
  careTeam: { endocrinologist: ["Dr Shah"], dietitian: [] },
};
const plansAware = async (url: string) =>
  url.endsWith("/workout-plans") ? { data: { plans: [] } } : { data: overview };
const show = (url = "/patients/FX-1042") => {
  navigation.reset(url);
  return renderWithProviders(<TrainerWorkoutPage patientId="FX-1042" />);
};

describe("TRN-007 to TRN-009 trainer's patient page", () => {
  it("TC-TRN-007-01 the header shows the name, ID, clinic and the identity line; the care team is the trainer's variant; the prescriptions are view only with no way to prescribe", async () => {
    request.mockImplementation(plansAware);
    show();
    expect(
      await screen.findByRole("heading", { name: "Anita Rao" }),
    ).toBeVisible();
    expect(screen.getByText(/FX-1042 ·/)).toBeVisible();
    expect(screen.getByText(/Clinic A/)).toBeVisible();
    expect(screen.getByText("care trainer")).toBeVisible();
    expect(screen.getByText("rx viewOnly=true prescribe=no")).toBeVisible();
    expect(screen.getByText(/You can't change them/)).toBeVisible();
    expect(request).toHaveBeenCalledWith("/api/patients/FX-1042");
    expect(
      screen.getByRole("link", { name: "Mark exercises" }),
    ).toHaveAttribute("href", "/patients/FX-1042/mark");
  });

  it("TC-TRN-007-07 the tabs are Today, Plan, Personal Plan and Progress with Today first; Today shows the day view for today's date, read only", async () => {
    request.mockImplementation(plansAware);
    show();
    expect(await screen.findByRole("tab", { name: "Today" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Plan" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Personal Plan" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Progress" })).toBeVisible();
    expect(await screen.findByText("day day FX-1042 2026-12-24")).toBeVisible();
  });

  it("TC-TRN-007-12 a tab is kept in the address: choosing Plan sets ?tab=plan, and a link with ?tab=plan opens it; no plan control (end or extend) is offered", async () => {
    request.mockImplementation(plansAware);
    show();
    await userEvent.click(await screen.findByRole("tab", { name: "Plan" }));
    expect(navigation.url).toContain("tab=plan");
    cleanup();
    show("/patients/FX-1042?tab=personal");
    expect(
      await screen.findByText("plan personal end=false extend=false"),
    ).toBeVisible();
    cleanup();
    show("/patients/FX-1042?tab=plan");
    expect(
      await screen.findByText("plan trainer end=false extend=false"),
    ).toBeVisible();
  });

  it("TC-TRN-007-08 a patient who is not theirs shows the not-found text and no data; Back is offered", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "not_found", code: "not_found", status: 404 }),
    );
    show();
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeVisible();
    expect(screen.queryByText("Anita Rao")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Back to patients" }),
    ).toBeVisible();
  });

  it("TC-TRN-007-11 a failed load shows an error with Try again, then the page", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "network", code: "network_error" }),
    );
    request.mockImplementation(plansAware);
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Try again" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Anita Rao" }),
    ).toBeVisible();
  });
});
