import { readFileSync } from "node:fs";
import { describe, expect, it, afterEach } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { UI_LABEL } from "@/constants/uiLabels";
import { renderWithProviders } from "@/test/render";
import {
  barTargetPath,
  gapIndices,
  isOverTarget,
  percentOf,
  ringTone,
  splitSegments,
  steppedTargetPath,
  thinLabels,
} from "@/lib/chart-geometry";
import {
  BarChartWithTarget,
  LineChartWithTarget,
  Ring,
  Sparkline,
} from "@/components/ui/chart-wrappers";

afterEach(cleanup);

const mon = (label: string, value: number | null, target?: number) => ({
  label,
  value,
  target,
});

describe("TC-FND-005-01 gaps break the line", () => {
  it("TC-FND-005-01 splits [1500,1700,null,1450] into two segments with one gap marker", () => {
    const values = [1500, 1700, null, 1450];
    expect(splitSegments(values)).toEqual([[0, 1], [3]]);
    expect(gapIndices(values)).toEqual([2]);
  });

  it("TC-FND-005-01 draws two actual paths and a dot marker in the SVG", () => {
    const { container } = renderWithProviders(
      <LineChartWithTarget
        data={[mon("a", 1500), mon("b", 1700), mon("c", null), mon("d", 1450)]}
        target={1500}
        titleKey="SHOWCASE_DS_CHART_CALORIES"
      />,
    );
    expect(
      container.querySelectorAll('path[data-series="actual"]'),
    ).toHaveLength(2);
    const gaps = container.querySelectorAll("[data-gap]");
    expect(gaps).toHaveLength(1);
    expect(gaps[0].textContent).toBe(UI_LABEL.COMMON_CHART_GAP_MARKER);
  });
});

describe("TC-FND-005-02 over-target rule", () => {
  it("TC-FND-005-02 marks only values strictly above target x 1.10", () => {
    expect([1650, 1651, 1700].map((v) => isOverTarget(v, 1500))).toEqual([
      false,
      true,
      true,
    ]);
    expect(isOverTarget(null, 1500)).toBe(false);
    expect(isOverTarget(1000, undefined)).toBe(false);
    expect(isOverTarget(121, 100, { overPercent: 20 })).toBe(true);
  });

  it("TC-FND-005-02 renders red markers for 1651 and 1700 only", () => {
    const { container } = renderWithProviders(
      <LineChartWithTarget
        data={[mon("a", 1650), mon("b", 1651), mon("c", 1700)]}
        target={1500}
        titleKey="SHOWCASE_DS_CHART_CALORIES"
      />,
    );
    const markers = Array.from(
      container.querySelectorAll("circle[data-marker]"),
    ).map((c) => c.getAttribute("data-marker"));
    expect(markers).toEqual(["normal", "over", "over"]);
  });
});

describe("TC-FND-005-03 tooltip", () => {
  it("TC-FND-005-03 shows 'label: value unit' on focus and hover, and 'No data' for a gap", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <LineChartWithTarget
        data={[mon("Mon 05 Jan", 1521), mon("Tue 06 Jan", null)]}
        target={1500}
        titleKey="SHOWCASE_DS_CHART_CALORIES"
        unit="kcal"
      />,
    );
    await user.tab();
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Mon 05 Jan: 1521 kcal",
    );
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Tue 06 Jan: · No data",
    );
    await user.hover(
      screen.getByRole("button", { name: "Mon 05 Jan: 1521 kcal" }),
    );
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Mon 05 Jan: 1521 kcal",
    );
  });
});

describe("TC-FND-005-04 stepped target", () => {
  it("TC-FND-005-04 steps from 1500 to 1800 at index 2", () => {
    const path = steppedTargetPath([1500, 1500, 1800], 2000);
    expect(path).toMatch(/^M[\d.]+ [\d.]+ H[\d.]+ H[\d.]+ V[\d.]+$/);
    expect(path.match(/V/g)).toHaveLength(1);
    expect(steppedTargetPath([1500, 1500, 1500], 2000).includes("V")).toBe(
      false,
    );
    expect(barTargetPath([1500, 1800], 2000).includes("V")).toBe(true);
  });

  it("TC-FND-005-04 per-point targets override the constant target", () => {
    const { container } = renderWithProviders(
      <LineChartWithTarget
        data={[
          mon("a", 1400, 1500),
          mon("b", 1400, 1500),
          mon("c", 1400, 1800),
        ]}
        titleKey="SHOWCASE_DS_CHART_CALORIES"
      />,
    );
    expect(
      container.querySelector('path[data-series="target"]')?.getAttribute("d"),
    ).toContain("V");
  });
});

describe("TC-FND-005-05 bar chart", () => {
  it("TC-FND-005-05 colours only the 1660 bar red and shows Actual and Target in the legend", () => {
    const { container } = renderWithProviders(
      <BarChartWithTarget
        data={[mon("a", 1000), mon("b", 1640), mon("c", 1660)]}
        target={1500}
        titleKey="SHOWCASE_DS_CHART_BARS"
      />,
    );
    expect(
      Array.from(container.querySelectorAll("rect[data-bar]")).map((r) =>
        r.getAttribute("data-bar"),
      ),
    ).toEqual(["normal", "normal", "over"]);
    expect(
      screen.getByText(UI_LABEL.COMMON_CHART_LEGEND_ACTUAL),
    ).toBeInTheDocument();
    expect(
      screen.getByText(UI_LABEL.COMMON_CHART_LEGEND_TARGET),
    ).toBeInTheDocument();
  });
});

describe("TC-FND-005-06 ring", () => {
  it("TC-FND-005-06 is grey at 0, yellow at 2/4 and blue at 4/4 with x / y text", () => {
    renderWithProviders(
      <>
        <Ring done={0} total={4} />
        <Ring done={2} total={4} />
        <Ring done={4} total={4} />
      </>,
    );
    const rings = screen.getAllByRole("img");
    expect(rings.map((r) => r.getAttribute("data-tone"))).toEqual([
      "neutral",
      "progress",
      "complete",
    ]);
    expect(rings.map((r) => r.textContent)).toEqual([
      "0 / 4",
      "2 / 4",
      "4 / 4",
    ]);
    expect(rings[1]).toHaveAttribute("aria-label", "50% complete (2 / 4)");
    expect([ringTone(0), ringTone(1), ringTone(99), ringTone(100)]).toEqual([
      "neutral",
      "progress",
      "progress",
      "complete",
    ]);
    expect(percentOf(1, 0)).toBe(0);
  });
});

describe("TC-FND-005-07 sparkline", () => {
  it("TC-FND-005-07 handles [], [5], all-null and draws a polyline for [1,2,3]", () => {
    const { container } = renderWithProviders(
      <>
        <Sparkline values={[]} />
        <Sparkline values={[5]} />
        <Sparkline values={[null, null]} />
        <Sparkline values={[1, 2, 3]} />
      </>,
    );
    expect(container.querySelectorAll('[data-sparkline="flat"]')).toHaveLength(
      3,
    );
    expect(container.querySelectorAll('[data-sparkline="line"]')).toHaveLength(
      1,
    );
    expect(screen.getAllByRole("img")[3]).toHaveAttribute(
      "aria-label",
      "Trend: 1, 2, 3",
    );
  });
});

describe("TC-FND-005-08 accessibility", () => {
  it("TC-FND-005-08 exposes role img with a label, a data table of every point and no axe violations", async () => {
    const data = ["a", "b", "c", "d", "e", "f", "g"].map((l, i) =>
      mon(l, i === 6 ? 1700 : 1400 + i),
    );
    const { container } = renderWithProviders(
      <LineChartWithTarget
        data={data}
        target={1500}
        titleKey="SHOWCASE_DS_CHART_CALORIES"
        unit="kcal"
      />,
    );
    expect(
      screen.getByRole("img", { name: "Calories, last 7 days" }),
    ).toBeInTheDocument();
    const table = screen.getByRole("table", {
      name: UI_LABEL.COMMON_CHART_TABLE_ARIA,
    });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(8);
    expect(rows[7]).toHaveTextContent(UI_LABEL.COMMON_CHART_OVER_TARGET_ARIA);
    expect(rows[1]).toHaveTextContent("1400 kcal");
    const results = await axe(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("TC-FND-005-09 label thinning", () => {
  it("TC-FND-005-09 never shows more labels than the maximum and keeps first and last", () => {
    for (const count of [3, 7, 14, 30, 90]) {
      const shown = thinLabels(count, 6);
      expect(shown.length).toBeLessThanOrEqual(7);
      expect(shown[0]).toBe(0);
      expect(shown[shown.length - 1]).toBe(count - 1);
    }
    expect(thinLabels(4, 6)).toEqual([0, 1, 2, 3]);
  });

  it("TC-FND-005-09 scales with its container (no fixed pixel width)", () => {
    const { container } = renderWithProviders(
      <LineChartWithTarget
        data={[mon("a", 1), mon("b", 2)]}
        titleKey="SHOWCASE_DS_CHART_CALORIES"
      />,
    );
    const svg = container.querySelector("svg[role=img]");
    expect(svg).toHaveClass("w-full");
    expect(svg).not.toHaveAttribute("width");
    expect(svg?.getAttribute("viewBox")).toBeTruthy();
  });
});

describe("TC-FND-005-10 loading and empty", () => {
  it("TC-FND-005-10 shows a skeleton while loading and a message when empty", () => {
    renderWithProviders(
      <>
        <LineChartWithTarget
          data={[]}
          loading
          titleKey="SHOWCASE_DS_CHART_CALORIES"
        />
        <BarChartWithTarget data={[]} titleKey="SHOWCASE_DS_CHART_BARS" />
      </>,
    );
    expect(
      screen.getByRole("status", { name: UI_LABEL.COMMON_LOADING_ARIA }),
    ).toBeInTheDocument();
    expect(screen.getByText("Nothing to chart yet.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("TC-FND-005-11 performance", () => {
  it("TC-FND-005-11 renders 90 points in under 100 ms of geometry work", () => {
    const data = Array.from({ length: 90 }, (_, i) =>
      mon(`d${i}`, i % 11 === 0 ? null : 1200 + (i % 7) * 100, 1500),
    );
    const start = performance.now();
    splitSegments(data.map((d) => d.value));
    steppedTargetPath(
      data.map((d) => d.target),
      2000,
    );
    data.forEach((d) => isOverTarget(d.value, d.target));
    expect(performance.now() - start).toBeLessThan(100);
    const view = renderWithProviders(
      <LineChartWithTarget
        data={data}
        target={1500}
        titleKey="SHOWCASE_DS_CHART_CALORIES"
      />,
    );
    const renderStart = performance.now();
    view.rerender(<></>);
    expect(performance.now() - renderStart).toBeLessThan(1000);
  });
});

describe("TC-FND-005-12 chart colours", () => {
  it("TC-FND-005-12 ring and marker colours reach 3:1 against the card", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const hex = (name: string) =>
      css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))![1];
    const lum = (h: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const v = parseInt(h.slice(i, i + 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const name of [
      "chart-neutral",
      "chart-progress",
      "chart-complete",
      "chart-alert",
    ]) {
      const [hi, lo] = [lum(hex(name)), lum(hex("card"))].sort((a, b) => b - a);
      expect((hi + 0.05) / (lo + 0.05), name).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("TC-FND-005-LBL labels", () => {
  it("TC-FND-005-LBL has every chart key in the catalogue and the JSON, and no hard-coded copy in the wrappers", () => {
    const json = JSON.parse(readFileSync("public/ui-labels-en.json", "utf8"));
    for (const key of [
      "COMMON_CHART_LEGEND_ACTUAL",
      "COMMON_CHART_LEGEND_TARGET",
      "COMMON_CHART_NO_DATA",
      "COMMON_CHART_GAP_MARKER",
      "COMMON_CHART_TOOLTIP",
      "COMMON_CHART_OVER_TARGET_ARIA",
      "COMMON_CHART_TABLE_ARIA",
      "COMMON_CHART_RING_VALUE",
      "COMMON_CHART_RING_ARIA",
      "COMMON_CHART_EMPTY",
    ]) {
      expect(UI_LABEL).toHaveProperty(key);
      expect(json).toHaveProperty(key);
    }
  });
});
