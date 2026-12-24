# DIE-006 — Trend charts

| Field | Value |
| ----- | ----- |
| Epic | D2 Diet Tracking |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-005, DIE-008, FND-005 (chart components) |
| FRD reference | Dietitian.txt 3.4 |

**Description** — Calories line chart (full width) and four macro charts for the selected patient and period. All render the black consumed line, red dashed target line, no-log gaps and over-target markers.

**Scope** — In: calories chart, protein/carbs/fat/fibre charts, tooltips, legend, accessible data-table alternative, effective-dated target line (steps on the change date). Out: Last 7 days bar chart (DIE-017).

**Acceptance criteria**
- AC-1 Given the calorie chart, Then X-axis shows dates ("Ddd DD Mon", ticks thinned for 30 days), Y-axis kcal; consumed is a black solid line; target is a red dashed line labelled "Target 1500 kcal" (N = latest target in the window).
- AC-2 Given a day more than 10% over its day's target (1651 vs 1500), Then it has a red dot; 1650 has no red dot.
- AC-3 Given a day with no entries, Then the line breaks (no interpolation) and the day is marked "·"; a single logged day between two no-log days still shows as a point.
- AC-4 Given hover or keyboard focus on a point, Then the tooltip reads "Tue 29 Sep: 1521 kcal"; a no-log day reads "Tue 29 Sep: No log".
- AC-5 Given the legend, Then it reads "━ Consumed · ┅ Target · ● Over target by >10% · · No log that day" (four legend items).
- AC-6 Given the macro charts, Then each has the same consumed/target lines and titles "Protein avg 84 / 90 g", "Carbs avg … g", "Fat avg … g", "Fibre avg … g" using the period average over logged days vs the latest target.
- AC-7 Given the target changed mid-window (1800 until 3 Dec, 1500 from 4 Dec), Then the dashed line steps on 4 Dec and over-target dots use each day's own target.
- AC-8 Given all days are no-log, Then charts show only the target line and "·" markers and macro titles show "—" averages.
- AC-9 Given a screen reader, Then each chart has a text summary and a visually hidden table of the same data.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: data from DIE-003
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: N/A (uses DIE-003 data)
- [ ] Accessibility: dot has shape plus tooltip (not colour-only); table fallback
- [ ] Responsive: macro charts 4, 2, 1 columns
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_CHART_CALORIES_TITLE | Calories | Chart title |
| DIET_CHART_TARGET_LABEL | Target {target} kcal | Dashed line label |
| DIET_CHART_TOOLTIP_VALUE | {date}: {value} kcal | Hover |
| DIET_CHART_TOOLTIP_NO_LOG | {date}: No log | Hover on no-log day |
| DIET_CHART_LEGEND_CONSUMED | Consumed | Legend |
| DIET_CHART_LEGEND_TARGET | Target | Legend |
| DIET_CHART_LEGEND_OVER | Over target by >10% | Legend |
| DIET_CHART_LEGEND_NO_LOG | No log that day | Legend |
| DIET_CHART_PROTEIN_TITLE | Protein avg {avg} / {target} g | Macro chart |
| DIET_CHART_CARBS_TITLE | Carbs avg {avg} / {target} g | Macro chart |
| DIET_CHART_FAT_TITLE | Fat avg {avg} / {target} g | Macro chart |
| DIET_CHART_FIBRE_TITLE | Fibre avg {avg} / {target} g | Macro chart |
| DIET_CHART_NO_LOG_MARK | · | No-log marker |
| DIET_CHART_ARIA | {name} chart for {patient}, {days} days | Chart aria-label |
| DIET_CHART_SUMMARY_ARIA | {logged} of {days} days logged, average {avg} against target {target} | SR summary |
| DIET_CHART_TABLE_CAPTION | Chart data | Hidden table caption |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-006-01 | Component | P0 | Target 1500, 15 days | Render | Black solid series, red dashed "Target 1500 kcal", date ticks | AC-1 |
| TC-DIE-006-02 | Component | P0 | Days 1650 and 1651 | Render | Red dot only on the 1651 day | AC-2 |
| TC-DIE-006-03 | Component | P0 | Days 4 and 5 no log | Render | Gap in line, "·" at both days | AC-3 |
| TC-DIE-006-04 | Component | P1 | Day 29 Sep 1521 kcal; a no-log day | Hover each | "Tue 29 Sep: 1521 kcal"; "Tue 29 Sep: No log" | AC-4 |
| TC-DIE-006-05 | Component | P1 | — | Read legend | Four items with exact text | AC-5 |
| TC-DIE-006-06 | Component | P0 | Avg protein 84.2, target 90 | Render | "Protein avg 84 / 90 g"; carbs/fat/fibre analogous | AC-6 |
| TC-DIE-006-07 | Unit | P1 | Target 1800 to 3 Dec, 1500 from 4 Dec; 3 Dec and 4 Dec both 1700 kcal | Compute | Step at 4 Dec; 4 Dec red dot (1700 > 1650); 3 Dec none | AC-7 |
| TC-DIE-006-08 | Component | P2 | All no-log | Render | Only target line; averages "—" | AC-8 |
| TC-DIE-006-09 | A11y | P2 | — | Axe and screen reader | Summary and table present, no violations | AC-9 |
| TC-DIE-006-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Five line charts (Calories, Protein, Carbs, Fat, Fibre) with each day's own target and the average against target below each chart, using the shared `LineChartWithTarget`. Tests TC-DIE-005-02. Not checked in a browser or against the real ERP.
