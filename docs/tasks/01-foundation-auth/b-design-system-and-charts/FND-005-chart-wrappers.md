# FND-005 — Chart wrappers

| Field | Value |
| ----- | ----- |
| Epic | B — Design system and charts |
| Portal | Dietitian (primary), Endocrinologist, Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | TO DO |
| Blocked by | none |
| Depends on | FND-003, FND-004 |
| FRD reference | Dietitian FRD 3.3 and 4 (calorie chart, macro charts, Last 7 Days); Endocrinologist FRD 4 (OASIS score line chart, labs sparklines); Trainer FRD 4.5 / 2.2 (progress ring, weight line) |

**Description** — Extend `src/components/ui/charts.tsx` (today `BarChart`, `LineChart`, `DonutChart` with simple label/value points) into typed wrappers that implement FRD chart rules: target line (dashed), solid actual line, red-dot markers for values over a threshold, line breaks with a "·" marker on days without data, bar chart with target line and red bars, sparkline, and ring/progress. Own no data fetching and no domain maths.

**Scope**
- In: `LineChartWithTarget` (actual solid, target dashed, red marker when value > target x 1.10 via `markerRule` prop, gaps where `value === null`, "·" on gap days, hover tooltip "{label}: {value} {unit}", legend); `BarChartWithTarget` (bars, target line, red bar when `value > target x 1.10`); `Sparkline` (no axes, trend only, decorative with text alternative); `Ring` (percent 0-100, colours grey 0%, yellow 1-99%, blue 100% per Trainer FRD 2.2, centre text "x / y"); chart data table alternative for screen readers; responsive width; skeleton and empty state; reduced-motion; no external chart library requirement decided here (either SVG in-house or a library, must keep bundle small).
- Out: dietitian-specific aggregation, status thresholds and effective-date target lookup (DIE tasks).

**Acceptance criteria**
- AC-1 Given a series with values [1500, 1700, null, 1450] and target 1500, when rendered, then a solid actual line is drawn through points 1-2, the line breaks at index 3 (no interpolation), a "·" glyph marks the missing day, and the line resumes at index 4.
- AC-2 Given value 1700 with target 1500 and rule "over by more than 10%" (1650), then that point has a red dot; value 1650 exactly has no red dot (strictly greater than); value 1651 has one.
- AC-3 Given a hover or keyboard focus on a point, then a tooltip shows `{label}: {value} {unit}` (for example "Mon 05 Jan: 1521 kcal"); missing points show "·" and the "no data" text.
- AC-4 Given a target that changes per day (effective-dated targets), then the wrapper accepts a per-point `target` and draws a stepped dashed line instead of one constant line.
- AC-5 Given the bar chart with target line, then bars over target x 1.10 are red, others the default colour, and the legend shows Actual and Target.
- AC-6 Given the ring with value 0, 40, 100, then colours are grey, yellow, blue respectively and centre text reads `x / y` from props.
- AC-7 Given a sparkline with 1 point, 0 points, or all null, then it renders a flat dash or empty placeholder without errors; with 2+ points it renders a polyline.
- AC-8 Given any chart, then it exposes `role="img"` with an `aria-label` from a label key and a visually-hidden data table (or `aria-describedby` summary) listing every point so values are readable without the graphic.
- AC-9 Given container widths 320, 768 and 1280, then charts scale without horizontal scroll and axis labels never overlap (labels thinned if necessary).
- AC-10 Given 90 points (30 days x 3 series) or 2500-row-adjacent pages, then render time stays under 100 ms (benchmark in HRD-004).
- AC-11 Given loading and empty data, then a skeleton or a "no data" empty message from a label is shown instead of an empty axis.

**Checklist**
- [ ] Dev · [ ] Labels · [ ] Authorization: n/a · [ ] Audit: n/a · [ ] Notifications: n/a · [ ] API adapter: n/a · [ ] Accessibility (data table alt, keyboard focus on points) · [ ] Responsive · [ ] Tests written (visual + unit on geometry) · [ ] Docs (TSDoc, showcase section)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| COMMON_CHART_LEGEND_ACTUAL | Consumed | Legend (Dietitian wording; domain tasks may override with their own key) |
| COMMON_CHART_LEGEND_TARGET | Target | Legend |
| COMMON_CHART_NO_DATA | No data | Tooltip/empty |
| COMMON_CHART_GAP_MARKER | · | Missing-data marker (FRD "·") |
| COMMON_CHART_TOOLTIP | {label}: {value} {unit} | Tooltip (FRD "Ddd DD Mon: N kcal") |
| COMMON_CHART_OVER_TARGET_ARIA | More than 10% over target | Red marker SR text |
| COMMON_CHART_TABLE_ARIA | Chart data | Hidden table caption |
| COMMON_CHART_RING_VALUE | {done} / {total} | Ring centre text |
| COMMON_CHART_RING_ARIA | {percent}% complete | Ring SR text |
| COMMON_CHART_EMPTY | Nothing to chart yet. (proposed) | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-005-01 | Unit | P0 | Series [1500,1700,null,1450], target 1500 | Compute path segments | 2 segments ([0,1] and [3]); one gap marker at index 2 | AC-1 |
| TC-FND-005-02 | Unit | P0 | Target 1500, values 1650, 1651, 1700 | Evaluate marker rule | Markers only for 1651 and 1700 | AC-2 |
| TC-FND-005-03 | Component | P1 | Chart with point "Mon 05 Jan" 1521 kcal | Hover/focus point | Tooltip "Mon 05 Jan: 1521 kcal"; gap point tooltip "No data" | AC-3 |
| TC-FND-005-04 | Unit | P1 | Per-point targets [1500,1500,1800] | Render | Dashed path steps from 1500 to 1800 at index 2 | AC-4 |
| TC-FND-005-05 | Component | P1 | Bar chart values [1000,1640,1660], target 1500 | Render | Only 1660 bar red (1640 < 1650) | AC-5 |
| TC-FND-005-06 | Component | P1 | Ring 0/4, 2/4, 4/4 | Render | grey, yellow, blue; text "0 / 4", "2 / 4", "4 / 4" | AC-6 |
| TC-FND-005-07 | Unit | P2 | Sparkline with [], [5], [null,null], [1,2,3] | Render | No crash; placeholder for first three; polyline for last | AC-7 |
| TC-FND-005-08 | A11y | P1 | Line chart 7 points | Run axe; read hidden table | `role=img` with label; table has 7 rows with value and status | AC-8 |
| TC-FND-005-09 | Component | P2 | Container 320/768/1280 | Resize | No horizontal scroll; no label overlap | AC-9 |
| TC-FND-005-10 | Component | P2 | Data `[]` and `loading` | Render | Skeleton for loading; "Nothing to chart yet." for empty | AC-11 |
| TC-FND-005-11 | Unit | P2 | 90 points | Benchmark render in test | < 100 ms on CI | AC-10 |
| TC-FND-005-LBL | Unit | P1 | Catalogue | All chart keys exist; no English literal in chart components | Pass | All |
