import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import MedicinesTab from "@/components/patient/medicines-tab";
import { mapMedicineSchedule, mapMedicineSummary } from "@/lib/patient";

vi.mock("@/components/patient/dose-history", () => ({ default: () => null }));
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

const summary = {
  can_prescribe: true,
  ongoing: ["Semaglutide", "Metformin"],
  ending_soon: [{ name: "Semaglutide", medication: "M", end: "2026-12-15" }],
  last_prescription: {
    prescription: "P2",
    rx_number: "RX-2026-0042",
    file_name: "RX-2026-0042.pdf",
    issued_on: "2026-12-01",
    prescriber: "Dr Rao",
    pdf: "f",
  },
  next_dose: {
    summary: "After dinner · Metformin",
    text: "Next dose: x",
    medicines: [],
    tomorrow: false,
    when: "",
  },
};
const day = (iso: string, groups: object[] = []) => ({
  day: iso,
  empty: groups.length ? null : "No medicines are due on this date.",
  groups,
});
const morning = {
  heading: "Morning · After breakfast",
  window: "05:00 – 11:59",
  slot: "Morning",
  doses: [
    {
      name: "Metformin",
      strength: "500 mg",
      frequency: "Twice daily",
      form: "Tablet",
      medication: "M",
      amount: 1,
      change_label: "",
      colour: 0,
      instructions: null,
      label_colour: "",
      time: null,
    },
  ],
};

function serve(schedule: (url: string) => unknown, sum: unknown = summary) {
  request.mockImplementation(async (url: string) => ({
    data: url.includes("/summary")
      ? mapMedicineSummary(sum)
      : mapMedicineSchedule(schedule(url)),
  }));
}
const show = () =>
  renderWithProviders(
    <MedicinesTab patientId="F1" today={() => "2026-12-08"} />,
  );

describe("SHR-009 medicines tab", () => {
  it("TC-SHR-009-01 summary shows ongoing, next dose, last prescription with chip, and ending soon", async () => {
    navigation.reset("/p?tab=medicines");
    serve((u) => day("2026-12-08", [morning]));
    show();
    expect(await screen.findByText("2 · Semaglutide, Metformin")).toBeVisible();
    expect(screen.getByText("After dinner · Metformin")).toBeVisible();
    expect(
      screen.getByText("RX-2026-0042 · 01 Dec 2026 · Dr Rao"),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /RX-2026-0042/ })).toBeVisible();
    expect(screen.getByText("Semaglutide · ends 15 Dec")).toBeVisible();
  });

  it("TC-SHR-009-20 the next dose lists its slot with each dose's strength when the ERP sends groups, and still works without them", async () => {
    serve(() => day("2026-12-30"), {
      ...summary,
      next_dose: {
        ...summary.next_dose,
        groups: [
          {
            slot: "dinner",
            heading: "After dinner",
            window: "8 to 9 pm",
            doses: [
              { name: "Metformin", strength: "500 mg" },
              { name: "Vitamin D", strength: null },
            ],
          },
        ],
      },
    });
    show();
    expect(await screen.findByText("After dinner · Metformin")).toBeVisible();
    expect(
      screen.getByText("After dinner: Metformin 500 mg, Vitamin D"),
    ).toBeVisible();
  });

  it("TC-SHR-009-04 the portal's own Prescribe slot is shown when it passes one", async () => {
    navigation.reset("/p");
    serve(() => day("2026-12-08", [morning]), {
      ...summary,
      can_prescribe: false,
    });
    renderWithProviders(
      <MedicinesTab
        medicinesTabActions={<button>Prescribe</button>}
        patientId="F1"
        today={() => "2026-12-08"}
      />,
    );
    expect(
      await screen.findByRole("button", { name: "Prescribe" }),
    ).toBeVisible();
  });

  it("TC-ADM-100-05 the Prescribe link shows only when the ERP says can_prescribe, and goes to the prescribe screen for this patient", async () => {
    navigation.reset("/p");
    serve(() => day("2026-12-08", [morning]), {
      ...summary,
      can_prescribe: false,
    });
    show();
    await screen.findByText(/Semaglutide, Metformin/);
    expect(screen.queryByRole("link", { name: "Prescribe" })).toBeNull();
    cleanup();
    serve(() => day("2026-12-08", [morning]));
    show();
    expect(
      await screen.findByRole("link", { name: "Prescribe" }),
    ).toHaveAttribute("href", "/prescribe?patient=F1");
  });

  it("TC-ADM-102-05 a prescription file the ERP says is missing shows 'The prescription file isn't available.' and no frame", async () => {
    navigation.reset("/p");
    serve(() => day("2026-12-08", [morning]));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 404 })),
    );
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: /RX-2026-0042/ }),
    );
    expect(
      await screen.findByText("The prescription file isn't available."),
    ).toBeVisible();
    expect(document.querySelector("iframe")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("TC-SHR-009-06 groups doses by slot heading with the window and shows strength, frequency and form", async () => {
    navigation.reset("/p");
    serve(() => day("2026-12-08", [morning]));
    show();
    const heading = await screen.findByRole("heading", {
      name: /Morning · After breakfast/,
    });
    expect(heading.textContent).toContain("(05:00 – 11:59)");
    expect(screen.getByText("Metformin · 500 mg · Twice daily")).toBeVisible();
    expect(screen.getByText("Tablet")).toBeVisible();
  });

  it("TC-SHR-009-05 opens on today with Today disabled; arrows move one day and update the URL", async () => {
    navigation.reset("/p");
    serve((u) =>
      day(u.includes("2026-12-09") ? "2026-12-09" : "2026-12-08", [morning]),
    );
    const u = userEvent.setup();
    show();
    await screen.findByText(/Metformin · 500 mg/);
    expect(screen.getByRole("button", { name: "Today" })).toBeDisabled();
    await u.click(screen.getByRole("button", { name: "Next day" }));
    await waitFor(() => expect(navigation.url).toContain("date=2026-12-09"));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        expect.stringContaining("day?date=2026-12-09"),
      ),
    );
    expect(screen.getByRole("button", { name: "Today" })).toBeEnabled();
    await u.click(screen.getByRole("button", { name: "Today" }));
    await waitFor(() => expect(navigation.url).not.toContain("date="));
  });

  it("TC-SHR-009-09 a day with no doses shows the empty text", async () => {
    navigation.reset("/p");
    serve(() => day("2026-12-08", []));
    show();
    expect(
      await screen.findByText("No medicines are due on this date."),
    ).toBeVisible();
  });

  it("TC-SHR-009-11 no prescriptions at all: one empty message, no schedule", async () => {
    navigation.reset("/p");
    serve(() => day("2026-12-08"), {
      ...summary,
      ongoing: [],
      ending_soon: [],
      last_prescription: null,
      next_dose: null,
    });
    show();
    expect(
      await screen.findByText(
        "No medicines have been prescribed for this patient yet.",
      ),
    ).toBeVisible();
    expect(screen.queryByText("Schedule")).toBeNull();
  });

  it("TC-SHR-009-12 an invalid date in the URL falls back to today", async () => {
    navigation.reset("/p?date=banana");
    serve(() => day("2026-12-08", [morning]));
    show();
    await screen.findByText(/Metformin · 500 mg/);
    expect(request).toHaveBeenCalledWith(
      expect.stringContaining("day?date=2026-12-08"),
    );
    expect(screen.getByLabelText("Select date")).toHaveValue("2026-12-08");
  });

  it("TC-SHR-009-13 a failed summary shows an error inside the card; the schedule still works", async () => {
    navigation.reset("/p");
    request.mockImplementation(async (url: string) => {
      if (url.includes("/summary")) throw new Error("boom");
      return { data: mapMedicineSchedule(day("2026-12-08", [morning])) };
    });
    show();
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(await screen.findByText(/Metformin · 500 mg/)).toBeVisible();
    expect(
      within(screen.getByRole("alert")).getByRole("button", {
        name: /try again/i,
      }),
    ).toBeVisible();
  });
});
