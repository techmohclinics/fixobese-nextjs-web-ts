import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import KpiStrip, { KPI_REFRESH_MS } from "@/components/home/kpi-strip";
import {
  ClinicContext,
  makeClinicValue,
} from "@/components/shell/clinic-context";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

const row = (status: string) => ({ status });
let counselling = [row("Booked"), row("Completed"), row("Awaiting Outcome")];
let today = 7;
let newCount = 4;
const serve = () =>
  request.mockImplementation(
    async (path: string, opts?: { params?: Record<string, unknown> }) => {
      if (path === "/api/callbacks") return { data: { newCount } };
      if (opts?.params?.service === "counselling")
        return { data: { counts: { today: 3 }, rows: counselling } };
      return { data: { counts: { today }, rows: [] } };
    },
  );
const show = (
  caps = { canAppointments: true, canCallbacks: true, canFlags: true },
) =>
  renderWithProviders(
    <ClinicContext.Provider
      value={makeClinicValue("T1", [{ id: "T1", name: "Surat", isLive: true }])}
    >
      <KpiStrip {...caps} />
    </ClinicContext.Provider>,
  );
const tile = (name: RegExp) => screen.getByRole("img", { name });

describe("ADM-002 Today KPI strip", () => {
  it("TC-ADM-002-01 Appointments today shows the ERP's count for today", async () => {
    today = 7;
    serve();
    show();
    expect(
      await screen.findByRole("img", { name: "Appointments today: 7" }),
    ).toBeTruthy();
    const call = request.mock.calls.find(
      (c) => c[1]?.params?.tab === "today" && !c[1]?.params?.service,
    );
    expect(call![1].params).toMatchObject({ tab: "today", clinic: "T1" });
  });

  it("TC-ADM-002-02 First-consult requests shows the new count and links to Counselling sessions", async () => {
    newCount = 4;
    serve();
    show();
    expect(
      await screen.findByRole("img", { name: "First-consult requests: 4" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /First-consult requests/ }),
    ).toHaveAttribute("href", "/counselling-sessions");
  });

  it("TC-ADM-002-03 Red flags open shows a dash and is not a link", async () => {
    serve();
    show();
    expect(
      await screen.findByRole("img", { name: "Red flags open: —" }),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Red flags/ })).toBeNull();
  });

  it("TC-ADM-002-04 a tile without its capability is not drawn and its data is not requested", async () => {
    serve();
    show({ canAppointments: true, canCallbacks: false, canFlags: false });
    await screen.findByRole("img", { name: "Appointments today: 7" });
    expect(screen.queryByText("First-consult requests")).toBeNull();
    expect(screen.queryByText("Red flags open")).toBeNull();
    expect(request.mock.calls.some((c) => c[0] === "/api/callbacks")).toBe(
      false,
    );
    cleanup();
    request.mockClear();
    serve();
    show({ canAppointments: false, canCallbacks: true, canFlags: false });
    await screen.findByRole("img", { name: /First-consult requests/ });
    expect(request.mock.calls.some((c) => c[0] === "/api/appointments")).toBe(
      false,
    );
  });

  it("TC-ADM-002-05 one failing source errors only its own tile, and Try again recovers it", async () => {
    serve();
    let fail = true;
    request.mockImplementation(
      async (path: string, opts?: { params?: Record<string, unknown> }) => {
        if (opts?.params?.service === "counselling") {
          if (fail)
            throw new AppError({
              kind: "server",
              status: 500,
              code: "internal",
            });
          return { data: { counts: { today: 3 }, rows: counselling } };
        }
        if (path === "/api/callbacks") return { data: { newCount: 4 } };
        return { data: { counts: { today: 7 }, rows: [] } };
      },
    );
    show();
    expect(await screen.findByText("Could not load. Try again.")).toBeTruthy();
    expect(
      await screen.findByRole("img", { name: "Appointments today: 7" }),
    ).toBeTruthy();
    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("img", { name: "Counsellor consults open: 2" }),
    ).toBeTruthy();
  });

  it("TC-ADM-002-06 the tiles refetch every 60 seconds while the tab is visible, not while hidden", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve();
    show();
    await screen.findByRole("img", { name: "Appointments today: 7" });
    const base = request.mock.calls.length;
    today = 9;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(KPI_REFRESH_MS + 100);
    });
    await waitFor(() =>
      expect(request.mock.calls.length).toBeGreaterThan(base),
    );
    expect(
      await screen.findByRole("img", { name: "Appointments today: 9" }),
    ).toBeTruthy();
    const after = request.mock.calls.length;
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(KPI_REFRESH_MS * 2);
    });
    expect(request.mock.calls.length).toBe(after);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    today = 7;
  });

  it("TC-ADM-002-07 a count of zero shows 0, not a dash", async () => {
    today = 0;
    newCount = 0;
    counselling = [];
    serve();
    show();
    expect(
      await screen.findByRole("img", { name: "Appointments today: 0" }),
    ).toBeTruthy();
    expect(tile(/First-consult requests: 0/)).toBeTruthy();
    expect(tile(/Counsellor consults open: 0/)).toBeTruthy();
    today = 7;
    newCount = 4;
    counselling = [row("Booked"), row("Completed"), row("Awaiting Outcome")];
  });

  it("TC-ADM-002-08 Counsellor consults open counts only today's counselling visits still to be recorded", async () => {
    serve();
    show();
    expect(
      await screen.findByRole("img", { name: "Counsellor consults open: 2" }),
    ).toBeTruthy();
  });
});
