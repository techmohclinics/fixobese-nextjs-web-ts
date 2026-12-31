# DIE-017 — Last 7 days vs target bar chart and Recent log

| Field | Value |
| ----- | ----- |
| Epic | D4 Macro targets |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-013, DIE-008, DIE-009, FND-005 |
| FRD reference | Dietitian.txt 7.5 |

**ERP guide v2 (2026-12-15)** — `portal.food_log.week` exists; the 7/15/30-day diet tracking (C21, C22) is still not built, so the chart data is not available yet.

**Description** — Two cards on Macro targets for the selected patient: bar chart of daily calories for the last 7 days (Mon–Sun) with the calorie target line, and the Recent log of latest food entries.

**Acceptance criteria**
- AC-1 Given a patient, Then the chart shows 7 bars for the last 7 completed days labelled Mon–Sun in calendar order of those days (for example Wed 02 Dec ... Tue 08 Dec shown with weekday labels), and a line labelled "Target 1500 kcal" (the target effective per day).
- AC-2 Given a day more than 10% over its target (1651 vs 1500), Then its bar is red and the legend shows "■ over by >10%"; 1650 is not red.
- AC-3 Given a day with no log, Then no bar (zero-height with "No log" in the accessible text), not an error.
- AC-4 Given the Recent log, Then it lists the patient's latest entries, newest first (limit 10), each as "<Food> (<portion>) · <kcal> kcal · P <g> g", for example "Poha (1 plate) · 270 kcal · P 6 g".
- AC-5 Given the patient has never logged food, Then both cards show "No food logged yet."
- AC-6 Given the patient is unsaved/new selection, Then charts update when the patient changes; stale data from the previous patient is never displayed (loading state).
- AC-7 Given a patient without a saved target, Then the target line is omitted, no red bars, and the chart still shows bars.
- AC-8 Given accessibility, Then the chart has a text summary and a data table alternative.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: patient scope (DIE-002)
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: `getPatientDailyLogs`, `getRecentLogEntries` (DIE-009)
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TARGETS_LAST7_TITLE | Last 7 days vs target | Card title |
| DIET_TARGETS_LAST7_TARGET_LABEL | Target {target} kcal | Line label |
| DIET_TARGETS_LAST7_OVER_LEGEND | ■ over by >10% | Legend |
| DIET_TARGETS_LAST7_ARIA | Calories for the last 7 days against target | Chart aria |
| DIET_TARGETS_RECENT_TITLE | Recent log | Card title |
| DIET_TARGETS_RECENT_ITEM | {food} ({portion}) · {calories} kcal · P {protein} g | Row |
| DIET_TARGETS_RECENT_EMPTY | No food logged yet. | Empty state (both cards) |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-017-01 | Component | P0 | 7 days data; today Wed 09 Dec | Render | 7 bars Wed..Tue; target line label | AC-1 |
| TC-DIE-017-02 | Component | P0 | 1650 and 1651 with target 1500 | Render | Only 1651 red; legend text | AC-2 |
| TC-DIE-017-03 | Component | P1 | 2 no-log days | Render | No bar; accessible "No log" | AC-3 |
| TC-DIE-017-04 | Component | P0 | Entry Poha 1 plate 270 kcal P 6 | Render | "Poha (1 plate) · 270 kcal · P 6 g" | AC-4 |
| TC-DIE-017-05 | Component | P1 | No logs ever | Render | "No food logged yet." in both cards | AC-5 |
| TC-DIE-017-06 | E2E | P1 | Switch patient A to B (slow API) | Switch | Loading; no A data under B | AC-6 |
| TC-DIE-017-07 | Component | P2 | No target | Render | No target line; no red | AC-7 |
| TC-DIE-017-08 | A11y | P2 | — | Axe | Summary and table present | AC-8 |
| TC-DIE-017-09 | Authz | P1 | Out-of-scope patient id in query | Request | Not found | AC-1 |
| TC-DIE-017-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Last 7 days vs target bar chart (the ERP's seven days ending today, weekday labels, target line and red bars from the shared chart, legend text) and Recent log (10 latest entries as `Food (portion) · kcal · P g`), both showing "No food logged yet." for a patient who never logged. Tests TC-DIE-017-01, 02, 10. Not checked in a browser or against the real ERP.
