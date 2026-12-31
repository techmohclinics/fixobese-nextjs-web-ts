# DIE-003 — Period selector and data aggregation

| Field | Value |
| ----- | ----- |
| Epic | D2 Diet Tracking |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-002, DIE-008, FND-004 |
| FRD reference | Dietitian.txt 3, 3.1 |

**Description** — The Diet Tracking page frame: title/subtitle, 7/15/30 segmented control (default 15), and a single aggregation hook that fetches the period data once and feeds summary table, review panel, charts and daily log, so changing the period recalculates every widget consistently.

**Scope**
- In: page `/diet-tracking`, subtitle, segmented control (radio-group semantics), period state in URL (`?period=15`), period window computation (ends yesterday in the clinic timezone), `useDietTracking(period)` hook, loading/error/empty page states, refetch on period change, effective-dated target lookup wiring (rule in DIE-008).
- Out: table (DIE-004), panel (DIE-005), charts (DIE-006), daily log (DIE-007), adapter (DIE-009).

**Acceptance criteria**
- AC-1 Given the screen opens with no period in the URL, Then "15 days · review" is selected.
- AC-2 Given the options, Then the labels are "7 days", "15 days · review", "30 days", each with its helper text ("what the patient can still remember and discuss", "the default review period", "the longer trend").
- AC-3 Given today is Tue 8 Dec 2026 and 15 days is selected, Then the window is 23 Nov – 7 Dec 2026 (15 calendar days, ends yesterday) and 8 Dec is excluded from every widget. For 7 days: 1 Dec – 7 Dec. For 30 days: 8 Nov – 7 Dec.
- AC-4 Given the user changes the period, Then the summary table, review panel, charts and daily log all recalculate for the same window, the selected patient stays selected if still in the list, and a loading state shows while fetching.
- AC-5 Given the clinic timezone differs from the browser timezone, Then "yesterday" and day boundaries follow the clinic timezone (OD-6), not the browser. Given the clock passes midnight while the page is open, Then the next refresh or period change recomputes the window; an open page does not silently shift.
- AC-6 Given a window that spans a month or year end (for example today 5 Jan 2027, 15 days = 21 Dec 2026 – 4 Jan 2027) or contains 29 Feb in a leap year, Then every day appears once with correct "Ddd DD Mon" labels.
- AC-7 Given the API fails, Then an error state with "Try again" shows; no stale numbers from a previous period are shown as current.
- AC-8 Given the user has no eligible patients, Then the page shows the table empty state (DIE-004) and no review panel.
- AC-9 Given an unknown period value in the URL (`?period=99`), Then it falls back to 15.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: data endpoint scoped by DIE-002
- [ ] Audit: N/A, read only (confirm with FND-015 that reads are not audited)
- [ ] Notifications: N/A
- [ ] API adapter: uses DIE-009 interface `getTrackingSummary`
- [ ] Accessibility: radiogroup with arrow-key navigation, announced selection, loading status role
- [ ] Responsive: control wraps on narrow screens
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TRACKING_TITLE | Diet tracking | Page heading |
| DIET_TRACKING_SUBTITLE | What patients logged against their targets — review every 15 days; 7 days for what they remember, 30 days for the longer trend. | Subtitle |
| DIET_TRACKING_PERIOD_7_TAB | 7 days | Segment |
| DIET_TRACKING_PERIOD_15_TAB | 15 days · review | Segment |
| DIET_TRACKING_PERIOD_30_TAB | 30 days | Segment |
| DIET_TRACKING_PERIOD_7_HELPER | what the patient can still remember and discuss | Tooltip/helper |
| DIET_TRACKING_PERIOD_15_HELPER | the default review period | Tooltip/helper |
| DIET_TRACKING_PERIOD_30_HELPER | the longer trend | Tooltip/helper |
| DIET_TRACKING_PERIOD_ARIA | Review period | Radiogroup aria-label |
| DIET_TRACKING_LOADING_ARIA | Loading diet tracking | Loading status |
| DIET_TRACKING_LOAD_ERROR | Diet tracking could not be loaded. | Error state |
| existing: COMMON_BUTTON_TRY_AGAIN (FND-004) | — | Retry |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-003-01 | Component | P0 | Open /diet-tracking | Observe | "15 days · review" selected | AC-1 |
| TC-DIE-003-02 | Component | P1 | — | Read all segments | Labels and helper text as AC-2 | AC-2 |
| TC-DIE-003-03 | Unit | P0 | Clock fixed Tue 2026-12-08 12:00 clinic tz | window(7), window(15), window(30) | 12-01..12-07; 11-23..12-07; 11-08..12-07; 12-08 never included | AC-3 |
| TC-DIE-003-04 | E2E | P0 | 3 patients with logs | Switch 15 -> 7 -> 30 | Table, tiles, charts, daily log all change; daily log rows 7 then 30 | AC-4 |
| TC-DIE-003-05 | Unit | P1 | Clinic tz Asia/Kolkata, browser UTC-8, instant 2026-12-08T20:00Z (= 09 Dec 01:30 IST) | window(15) | Ends 08 Dec (IST yesterday), not 07 Dec | AC-5 |
| TC-DIE-003-06 | Unit | P1 | Today 2027-01-05; today 2028-03-01 (leap year) | window(7), window(30) | Dec 2026 / Jan 2027 days contiguous; 29 Feb 2028 included | AC-6 |
| TC-DIE-003-07 | Component | P1 | API returns 500 | Open page | Error with Try again, no numbers | AC-7 |
| TC-DIE-003-08 | Component | P2 | No eligible patients | Open page | Empty state, no panel | AC-8 |
| TC-DIE-003-09 | Unit | P2 | URL ?period=99 | Open | 15 selected | AC-9 |
| TC-DIE-003-10 | A11y | P2 | — | Keyboard through control | Arrow keys change, selection announced | AC-2 |
| TC-DIE-003-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Period selector (7, 15, 30 days; 15 by default) is a segmented control; changing it reloads the table and the open review. The ERP does the aggregation (`portal.diet_tracking.summary`), so there is no portal-side aggregation. The range shown is the ERP's `start` to `end` (the period ends yesterday). Tests TC-DIE-003-01, TC-DIE-009-10 and 11. Not checked in a browser or against the real ERP.
