# DIE-004 — Patient summary table

| Field | Value |
| ----- | ----- |
| Epic | D2 Diet Tracking |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-003, DIE-008, FND-004 |
| FRD reference | Dietitian.txt 3.2; DEVELOPMENT_PLAN 5.A.1, 11 |

**Description** — Card "My patients · with a dietitian consult" listing consult-qualified patients with period metrics and logging status. Row click selects the patient for the review panel.

**Scope**
- In: card, 8 columns, status badges, row selection (mouse and keyboard), first row selected by default, footer note and clinic name, empty state, default sort (patient name ascending; FRD gives none - proposed), clinic scoping.
- Out: review panel (DIE-005). No pager: the list is the dietitian's own consult patients; if volumes exceed ~100 rows, raise a follow-up.

**Acceptance criteria**
- AC-1 Given eligible patients, Then each row shows: Patient name with ID below (format FXO-NNNN), Days Logged "n/N" (for example "12/15"), Avg Calories vs Target "1521 / 1500 kcal", On Target (count), Over (count), Photo Logs (count), From Plan "x / y" (for example "18 / 28") or "—" when the patient has no published plan, Status badge.
- AC-2 Given days logged are days with at least one food entry in the window; Avg Calories is the average over logged days only, rounded to a whole number (1520.6 shows "1521"); the target shown is the target effective on the last day of the window (yesterday).
- AC-3 Given a logged day with calories within +/-10% of that day's target, Then it counts in On Target; Given calories more than 10% above that day's target, Then it counts in Over. Boundary with target 1500: 1650 counts On Target, 1651 counts Over, 1350 counts On Target, 1349 counts in neither (OD-new-D1).
- AC-4 Given share of days logged (daysLogged / N, unrounded), Then status is "Committed" (green) at 80% or more, "Partly logging" (amber) from 50% to below 80%, "Not logging" (red) below 50%. N=15: 12 Committed, 11 Partly, 8 Partly, 7 Not logging. N=7: 6 Committed, 4 Partly, 3 Not logging. N=30: 24 Committed, 15 Partly, 14 Not logging.
- AC-5 Given a row is clicked (or Enter/Space on the focused row), Then it is highlighted (aria-selected) and the review panel shows that patient; on first load the first row is selected by default.
- AC-6 Given no eligible patients, Then the table shows "No patients with a dietitian consult yet."
- AC-7 Given the footer, Then it shows "Plan changes are only for patients who had a dietitian consult. Others' logs go to the counsellor's monthly gap view." followed by the clinic name (when the dietitian has several clinics, the assigned clinic names are listed; flagged for BA).
- AC-8 Given patients from non-assigned clinics, Then they are never listed or counted.
- AC-9 Given a consult patient with no saved target (OD-new-D2), Then Avg Calories shows only the average (for example "1521 kcal"), On Target and Over show "—", and Status still follows days logged.
- AC-10 Given 0 logged days, Then Avg Calories shows "—" (no divide by zero), Days Logged "0/15", Status "Not logging".

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: list from DIE-002 service
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: DIE-009 `getTrackingSummary`
- [ ] Accessibility: table semantics, selected row `aria-selected`, status badges with text not colour only
- [ ] Responsive: horizontal scroll with sticky Patient column
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TRACKING_PATIENTS_TITLE | My patients | Card title |
| DIET_TRACKING_PATIENTS_TAG | with a dietitian consult | Card tag |
| DIET_TRACKING_PATIENT_COLUMN | Patient | Column |
| DIET_TRACKING_DAYS_LOGGED_COLUMN | Days Logged | Column |
| DIET_TRACKING_AVG_CALORIES_COLUMN | Avg Calories vs Target | Column |
| DIET_TRACKING_ON_TARGET_COLUMN | On Target | Column |
| DIET_TRACKING_OVER_COLUMN | Over | Column |
| DIET_TRACKING_PHOTO_LOGS_COLUMN | Photo Logs | Column |
| DIET_TRACKING_FROM_PLAN_COLUMN | From Plan | Column |
| DIET_TRACKING_STATUS_COLUMN | Status | Column |
| DIET_TRACKING_DAYS_LOGGED_VALUE | {logged}/{total} | Cell |
| DIET_TRACKING_AVG_CALORIES_VALUE | {avg} / {target} kcal | Cell |
| DIET_TRACKING_AVG_CALORIES_NO_TARGET_VALUE | {avg} kcal | Cell without target |
| DIET_TRACKING_FROM_PLAN_VALUE | {logged} / {planned} | Cell |
| DIET_TRACKING_NO_VALUE | — | Cells with no value |
| DIET_TRACKING_STATUS_COMMITTED_BADGE | Committed | Badge |
| DIET_TRACKING_STATUS_PARTLY_BADGE | Partly logging | Badge |
| DIET_TRACKING_STATUS_NOT_LOGGING_BADGE | Not logging | Badge |
| DIET_TRACKING_PATIENTS_EMPTY | No patients with a dietitian consult yet. | Empty state |
| DIET_TRACKING_PATIENTS_FOOTER | Plan changes are only for patients who had a dietitian consult. Others' logs go to the counsellor's monthly gap view. | Footer note |
| DIET_TRACKING_PATIENTS_CLINIC_FOOTER | {clinic} | Footer clinic name |
| DIET_TRACKING_PATIENTS_TABLE_ARIA | Patients with a dietitian consult | Table aria-label |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-004-01 | Component | P0 | FXO-0042 "Anita Rao": 12 of 15 days logged, avg 1520.6, target 1500, 9 in band, 3 over, 5 photos, plan 18/28 | Render | "Anita Rao / FXO-0042", "12/15", "1521 / 1500 kcal", 9, 3, 5, "18 / 28", Committed | AC-1,2 |
| TC-DIE-004-02 | Component | P1 | No published plan | Render | From Plan "—" | AC-1 |
| TC-DIE-004-03 | Unit | P0 | Target 1500; days 1650, 1651, 1350, 1349 | Count | 1650 on target, 1651 over, 1350 on target, 1349 in neither | AC-3 |
| TC-DIE-004-04 | Unit | P0 | N=15 logged 12,11,8,7; N=7: 6,4,3; N=30: 24,15,14 | Status | Committed, Partly, Partly, Not; Committed, Partly, Not; Committed, Partly, Not | AC-4 |
| TC-DIE-004-05 | E2E | P0 | 3 patients | Open page; click row 2; Tab to row 3 and Enter | Row 1 selected initially; row 2 then row 3 highlighted; panel title follows | AC-5 |
| TC-DIE-004-06 | Component | P1 | Zero eligible | Render | Message exact | AC-6 |
| TC-DIE-004-07 | Component | P2 | Footer | Read | Exact footer sentence and clinic name | AC-7 |
| TC-DIE-004-08 | Authz | P0 | Patient in clinic C not assigned | Load | Absent; counts unchanged | AC-8 |
| TC-DIE-004-09 | Component | P1 | Consult patient without targets | Render | "1521 kcal", On Target "—", Over "—" | AC-9 |
| TC-DIE-004-10 | Component | P1 | 0 logged days | Render | "0/15", avg "—", Not logging, no NaN | AC-10 |
| TC-DIE-004-11 | A11y | P2 | — | Screen reader | Status read as text; row selected state announced | AC-5 |
| TC-DIE-004-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Summary table built on `portal.diet_tracking.summary`: days logged, average and target calories, on target, over, photo logs, from plan and a status badge (Committed, Partly logging, Not logging). The first patient is selected on load. Counts and status are the ERP's, not worked out in the portal. Tests TC-DIE-004-01 to 03. Not checked in a browser or against the real ERP.
