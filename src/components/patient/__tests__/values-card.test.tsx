import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import ValuesCard from "@/components/patient/values-card";
import { mapPatientOverview, type ValuesCard as Data } from "@/lib/patient";

afterEach(cleanup);

const data = (over: Partial<Data> = {}): Data => ({
  months: ["2026-07", "2026-08", "2026-09"],
  labs: [
    { id: "HbA1c", label: "HbA1c", unit: "%", values: [null, 7.1, 6.8] },
    {
      id: "FG",
      label: "Fasting glucose",
      unit: "mg/dL",
      values: [null, null, 98],
    },
    { id: "TSH", label: "TSH", unit: "uIU/mL", values: [null, null, null] },
  ],
  body: [
    {
      id: "body_fat",
      type: "body_fat",
      label: "Body fat",
      unit: "%",
      values: [null, null, 31.2],
      latest: { value: 31.2, measuredOn: "2026-09-05", source: "app" },
    },
    {
      id: "muscle_mass",
      type: "muscle_mass",
      label: "Muscle mass",
      unit: "%",
      values: [null, null, null],
      latest: null,
    },
  ],
  ...over,
});

describe("SHR-005 lab and body-composition values", () => {
  it("TC-SHR-005-01 shows the title, tag and the month columns, then Trend", () => {
    renderWithProviders(<ValuesCard data={data()} />);
    expect(screen.getByText("Lab & body-composition values")).toBeVisible();
    expect(screen.getByText("Manual entry · Phase 1")).toBeVisible();
    const table = screen.getAllByRole("table")[0];
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Parameter", "Jul", "Aug", "Sep", "Trend"]);
  });

  it("TC-SHR-005-02 an empty month is a dash and values show as entered", () => {
    renderWithProviders(<ValuesCard data={data()} />);
    const row = screen.getByRole("row", { name: /HbA1c %/ });
    expect(
      within(row)
        .getAllByRole("cell")
        .slice(0, 3)
        .map((c) => c.textContent),
    ).toEqual(["—", "7.1", "6.8"]);
  });

  it("TC-SHR-005-03 no values: no sparkline but the row stays; one value: a dot", () => {
    renderWithProviders(<ValuesCard data={data()} />);
    const tsh = screen.getByRole("row", { name: /TSH/ });
    expect(within(tsh).queryByRole("img")).toBeNull();
    const fg = screen.getByRole("row", { name: /Fasting glucose/ });
    expect(fg.querySelector('[data-sparkline="flat"]')).not.toBeNull();
  });

  it("TC-SHR-005-04 the sparkline text alternative names the parameter and its values", () => {
    renderWithProviders(<ValuesCard data={data()} />);
    const row = screen.getByRole("row", { name: /HbA1c %/ });
    expect(within(row).getByRole("img").getAttribute("aria-label")).toMatch(
      /^HbA1c %: /,
    );
  });

  it("TC-SHR-005-05 no labs: the empty text, and the tag stays", () => {
    renderWithProviders(<ValuesCard data={data({ labs: [] })} />);
    expect(screen.getByText("No values entered yet.")).toBeVisible();
    expect(screen.getByText("Manual entry · Phase 1")).toBeVisible();
  });

  it("TC-SHR-005-06 shows the helper and the OASIS note", () => {
    renderWithProviders(<ValuesCard data={data()} />);
    expect(screen.getByText(/Values are entered by Admin/)).toBeVisible();
    expect(screen.getByText(/do not change the OASIS score/)).toBeVisible();
  });

  it("TC-SHR-005-08 body rows show the latest value and source; none shows dashes", () => {
    renderWithProviders(<ValuesCard data={data()} />);
    const fat = screen.getByRole("row", { name: /Body fat %/ });
    expect(within(fat).getByText("31.2%")).toBeVisible();
    expect(within(fat).getByText("Added by patient")).toBeVisible();
    const muscle = screen.getByRole("row", { name: /Muscle mass %/ });
    expect(within(muscle).getAllByText("—")).toHaveLength(2);
  });

  it("TC-SHR-005-09 no Record reading control unless the portal supplies the slot", () => {
    const view = renderWithProviders(<ValuesCard data={data()} />);
    expect(view.container.querySelector("button")).toBeNull();
    cleanup();
    renderWithProviders(
      <ValuesCard data={data()} readingActions={<button>Slot</button>} />,
    );
    expect(screen.getByRole("button", { name: "Slot" })).toBeVisible();
  });

  it("TC-SHR-005-12 maps the ERP months to columns; a card the user may not see stays null", () => {
    const header = { id: "F", full_name: "A B", is_active: true };
    const out = mapPatientOverview({
      header,
      values: {
        months: ["2026-07", "2026-08", "2026-09"],
        labs: [
          {
            lab_test: "HbA1c",
            label: "HbA1c",
            unit: "%",
            values: { "2026-08": 7.1 },
          },
        ],
        body: [],
      },
    });
    expect(out.values?.labs[0].values).toEqual([null, 7.1, null]);
    expect(mapPatientOverview({ header }).values).toBeNull();
  });
});
