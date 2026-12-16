import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import HealthCard from "@/components/patient/health-card";
import { checkMeasurement, mapHealthData } from "@/lib/patient/health-data";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const r = (
  value: number,
  on: string,
  by: "patient" | "clinic" = "clinic",
  unit = "kg",
) => ({ added_by: by, measured_on: on, unit, value });
const item = (
  kind: string,
  unit: string,
  recent: object[],
  check: boolean | null = null,
) => ({
  kind,
  unit,
  latest: recent[0] ?? null,
  recent,
  trend: null,
  check_at_next_visit: check,
});
const summary = (over: Record<string, object> = {}) => ({
  items: [
    item(
      "weight",
      "kg",
      Array.from({ length: 8 }, (_, i) =>
        r(
          80 - i,
          `2026-12-${String(14 - i).padStart(2, "0")}`,
          i % 2 ? "patient" : "clinic",
        ),
      ),
      null,
    ),
    item("waist", "cm", [r(95, "2026-12-10", "clinic", "cm")]),
    item("height", "cm", [r(172, "2026-12-01", "patient", "cm")], true),
    item("body_fat", "%", []),
    item("muscle_mass", "%", []),
  ].map((i) => over[i.kind] ?? i),
});
const serve = (data: unknown, post?: () => unknown) =>
  request.mockImplementation(async (_p: string, init?: { method?: string }) =>
    init?.method === "POST"
      ? post
        ? post()
        : { data: { recorded: true } }
      : { data: { items: mapHealthData(data) } },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("ADM-032 health data card", () => {
  it("TC-ADM-032-01 lists the six newest readings per measurement with the source text", async () => {
    serve(summary());
    renderWithProviders(
      <HealthCard canRecord canRecordBodyComp patientId="FXO-1" />,
    );
    const weight = await screen.findByRole("region", { name: "Weight" });
    const rows = within(weight).getAllByRole("row");
    expect(rows).toHaveLength(6);
    expect(rows[0]).toHaveTextContent("80 kg");
    expect(rows[0]).toHaveTextContent("Recorded at clinic");
    expect(rows[1]).toHaveTextContent("Added by you");
  });

  it("TC-ADM-032-02 a patient-changed height carries the tag; a clinic height does not", async () => {
    serve(summary());
    renderWithProviders(
      <HealthCard canRecord canRecordBodyComp patientId="FXO-1" />,
    );
    expect(
      await screen.findByText(/Height 172 cm · changed by the patient/),
    ).toBeVisible();
    expect(screen.getByText("Check at next visit")).toBeVisible();
    cleanup();
    serve(
      summary({
        height: item("height", "cm", [r(172, "2026-12-01", "clinic", "cm")]),
      }),
    );
    renderWithProviders(
      <HealthCard canRecord canRecordBodyComp patientId="FXO-1" />,
    );
    expect(await screen.findByText(/recorded at clinic/)).toBeVisible();
    expect(screen.queryByText("Check at next visit")).toBeNull();
  });

  it("TC-ADM-032-03 the limits and the one-decimal rule", () => {
    expect(checkMeasurement("weight", "30")).toEqual({ ok: true, value: 30 });
    expect(checkMeasurement("weight", "29.9")).toEqual({
      ok: false,
      reason: "range",
    });
    expect(checkMeasurement("weight", "250.1")).toEqual({
      ok: false,
      reason: "range",
    });
    expect(checkMeasurement("waist", "50")).toEqual({ ok: true, value: 50 });
    expect(checkMeasurement("height", "220")).toEqual({ ok: true, value: 220 });
    expect(checkMeasurement("body_fat", "70.55")).toEqual({
      ok: false,
      reason: "decimal",
    });
    expect(checkMeasurement("muscle_mass", "9.9")).toEqual({
      ok: false,
      reason: "range",
    });
    expect(checkMeasurement("weight", "")).toEqual({
      ok: false,
      reason: "required",
    });
  });

  it("TC-ADM-032-04 an out-of-range value is refused in the dialog; a valid one is added only after the answer", async () => {
    let release: (v: unknown) => void = () => {};
    serve(summary(), () => new Promise((res) => (release = res)));
    const u = userEvent.setup();
    renderWithProviders(
      <HealthCard canRecord canRecordBodyComp patientId="FXO-1" />,
    );
    await u.click(
      await screen.findByRole("button", { name: "Record a reading" }),
    );
    const dialog = await screen.findByRole("dialog");
    const value = within(dialog).getByLabelText(/Value/);
    await u.type(value, "400");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Enter a value from 30 to 250 kg."),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
    await u.clear(value);
    await u.type(value, "72.4");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({ kind: "weight", value: 72.4 });
    expect(posts()[0][1].headers["Idempotency-Key"]).toBeTruthy();
    expect(screen.queryByText("Reading recorded.")).toBeNull();
    release({ data: { recorded: true } });
    expect(await screen.findByText("Reading recorded.")).toBeVisible();
  });

  it("TC-ADM-032-05 with only the body-composition capability the dialog offers two measurements", async () => {
    serve(summary());
    const u = userEvent.setup();
    renderWithProviders(
      <HealthCard canRecord={false} canRecordBodyComp patientId="FXO-1" />,
    );
    await u.click(
      await screen.findByRole("button", { name: "Record a reading" }),
    );
    const options = within(await screen.findByRole("dialog"))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).toEqual(["Body fat (%)", "Muscle mass (%)"]);
  });

  it("TC-ADM-032-06 with neither capability there is no Record a reading button", async () => {
    serve(summary());
    renderWithProviders(
      <HealthCard
        canRecord={false}
        canRecordBodyComp={false}
        patientId="FXO-1"
      />,
    );
    await screen.findByRole("region", { name: "Weight" });
    expect(
      screen.queryByRole("button", { name: "Record a reading" }),
    ).toBeNull();
  });

  it("TC-ADM-032-07 a measurement without readings says so", async () => {
    serve(summary());
    renderWithProviders(
      <HealthCard canRecord canRecordBodyComp patientId="FXO-1" />,
    );
    const fat = await screen.findByRole("region", { name: "Body Fat" });
    expect(within(fat).getByText("No readings yet.")).toBeVisible();
  });
});
