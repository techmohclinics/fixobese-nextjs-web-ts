# TRN-006 — My Patients list

| Field | Value |
| ----- | ----- |
| Epic | T3 My Patients and workout page |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-002, TRN-027, TRN-030, FND-013 (list conventions) |
| FRD reference | Gym_Trainer.txt 3; DEVELOPMENT_PLAN 5.C.2, 5.C.9 |

**Description** — List of every patient assigned to the trainer at authorized clinics with plan, week, last-7-day adherence bars, last activity and status; search, two filters and row actions. Server-side search/filter/paging per FND-013 (page sizes 20/100/500/2500, default 20).

**Scope**
- In: table and phone cards, columns, status badges (colours), "Draft" display, search, filters, row actions, empty states, pager.
- Out: workout page (TRN-007), plan builder (TRN-014).

**Acceptance criteria**
- AC-1 Given assigned patients, Then columns are Patient (name, age, gender, patient ID), Current plan, Week, Last 7 days, Last activity, Status, Actions.
- AC-2 Given a running plan, Then Current plan reads "Strength foundation · 6 Oct – 2 Nov"; with none it reads "No plan".
- AC-3 Given week 3 of a 4-week plan, Then Week reads "Week 3 of 4"; with no running plan it shows a dash.
- AC-4 Given 7 days with trainer exercises done on 3 of 5 planned days and 2 rest days, Then Last 7 days shows a percentage with seven small bars: rest days are drawn as a neutral placeholder and excluded from the percentage (percentage = done exercises ÷ planned exercises over planned days in the last 7 days, rounded).
- AC-5 Given last marking was at 29 Oct 11:20 by patient or trainer, Then Last activity shows "29 Oct, 11:20 AM"; no marking shows a dash.
- AC-6 Status badges: Active green, Ending soon amber, Finished grey, No plan red. A patient whose only plan is an unpublished draft (and no running plan) shows "Draft" in the Current plan cell with the plan name and a Draft badge in Status; a patient with a running plan plus a draft shows the running plan status and a small "Draft" chip.
- AC-7 Given a search term typed in "Search patients...", Then results filter case-insensitively by name, mobile number or patient ID, debounced 300 ms, server-side; a mobile search ignores spaces and a leading +91.
- AC-8 Filters: Plan status (All, Active, Ending soon, Finished, No plan) and "Session this week" toggle; filters combine with search using AND; count updates; filters are kept in the URL.
- AC-9 Row actions: Open (always) and Create plan (only when there is no running plan; absent otherwise, and the server rejects creating an overlapping plan regardless).
- AC-10 Given zero assigned patients, Then "No patients are assigned to you at this clinic yet." shows; given a search/filter with no match, "No patients match your search." shows with a Clear filters button.
- AC-11 Given a newly assigned patient, Then a new row appears on next load (see TRN-029).
- AC-12 Phone 375 px and tablet 768 px: rows become cards; search and filters collapse to a filter sheet; actions >= 44 px.
- AC-13 Mobile number and patient ID are only matched/shown for in-scope patients.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: scope service; search never matches out-of-scope patients
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter: `listMyPatients(query)`
- [ ] Accessibility: table, status not by colour alone (text badge), bars have text alternative
- [ ] Responsive: phone and tablet
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_PATIENTS_TITLE | My patients | heading |
| TRAINER_PATIENTS_COLUMN_PATIENT | Patient | column |
| TRAINER_PATIENTS_COLUMN_CURRENT_PLAN | Current plan | column |
| TRAINER_PATIENTS_COLUMN_WEEK | Week | column |
| TRAINER_PATIENTS_COLUMN_LAST7 | Last 7 days | column |
| TRAINER_PATIENTS_COLUMN_LAST_ACTIVITY | Last activity | column |
| TRAINER_PATIENTS_COLUMN_STATUS | Status | column |
| TRAINER_PATIENTS_COLUMN_ACTIONS | Actions | column |
| TRAINER_PATIENTS_PATIENT_META | {age}, {gender} · ID {patientId} | patient cell |
| TRAINER_PATIENTS_PLAN_CELL | {plan} · {start} – {end} | plan cell |
| TRAINER_PATIENTS_WEEK_CELL | Week {week} of {total} | week cell |
| TRAINER_PATIENTS_LAST7_TEXT | {percent}% | adherence |
| TRAINER_PATIENTS_LAST7_ARIA | {percent} percent of planned exercises done in the last 7 days | alt text |
| TRAINER_PATIENTS_DAY_BAR_ARIA | {day}: {state} | per-day bar (state: done, partly done, not done, rest day) |
| TRAINER_PATIENTS_ACTIVITY_CELL | {date}, {time} | last activity |
| TRAINER_PATIENTS_SEARCH_PLACEHOLDER | Search patients... | search |
| TRAINER_PATIENTS_FILTER_PLAN_STATUS_LABEL | Plan status | filter |
| TRAINER_PATIENTS_FILTER_ALL | All | filter option |
| TRAINER_PATIENTS_FILTER_SESSION_WEEK | Session this week | toggle |
| TRAINER_PATIENTS_ACTION_OPEN | Open | row action |
| TRAINER_PATIENTS_ACTION_CREATE_PLAN | Create plan | row action |
| TRAINER_PATIENTS_EMPTY | No patients are assigned to you at this clinic yet. | empty |
| TRAINER_PATIENTS_NO_MATCH | No patients match your search. | empty search |
| TRAINER_PATIENTS_ERROR | We couldn't load your patients. | error |
| existing: TRAINER_PLAN_STATUS_* (TRN-004), COMMON_SEARCH_*, COMMON_PAGER_*, COMMON_BUTTON_CLEAR_FILTERS (FND-013) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-006-01 | E2E | P0 | 25 assigned patients | Open My patients | 20 rows on page 1, columns as listed, count "25" | AC-1 |
| TC-TRN-006-02 | Component | P1 | Plan "Strength foundation" 6 Oct–2 Nov | Render | "Strength foundation · 6 Oct – 2 Nov"; no plan -> "No plan" | AC-2 |
| TC-TRN-006-03 | Unit | P1 | Plan start 6 Oct, 4 weeks | Week calc on 20 Oct and 2 Nov | "Week 3 of 4"; "Week 4 of 4" | AC-3 |
| TC-TRN-006-04 | Unit | P0 | 5 planned days x 2 exercises, 6 of 10 done, 2 rest days | Last 7 days | 60%; rest days excluded; 7 bars | AC-4 |
| TC-TRN-006-05 | Unit | P1 | 7 rest days | Last 7 days | Dash, no division by zero | AC-4 |
| TC-TRN-006-06 | Component | P1 | Last mark 2026-10-29 11:20; none | Render | "29 Oct, 11:20 AM"; dash | AC-5 |
| TC-TRN-006-07 | Component | P1 | Four statuses + draft-only + running+draft | Render | Colours green/amber/grey/red; Draft shown as specified | AC-6 |
| TC-TRN-006-08 | E2E | P0 | Patient "Anita Rao" ID FX-1042 mobile 9876543210 | Search "anita", "FX-1042", "98765 43210", "zzz" | First three find her; last "No patients match your search." | AC-7, AC-10 |
| TC-TRN-006-09 | E2E | P1 | Mixed statuses, one with session this week | Filter Ending soon + Session this week | Only intersecting rows; URL holds filters; reload keeps them | AC-8 |
| TC-TRN-006-10 | Authz | P0 | Running-plan patient; no-plan patient | Inspect row actions; POST create plan for running-plan patient | Create plan only on no-plan row; API rejects overlap with 409 | AC-9 |
| TC-TRN-006-11 | E2E | P1 | Trainer with zero patients | Open page | "No patients are assigned to you at this clinic yet." | AC-10 |
| TC-TRN-006-12 | Authz | P0 | Unassigned patient ID `FX-9999` | Search by ID | Not found; no leak in count | AC-13 |
| TC-TRN-006-13 | E2E | P1 | Admin assigns new patient | Reload | New row appears | AC-11 |
| TC-TRN-006-14 | E2E | P1 | Viewports 375 and 768 | Open, use filter sheet | Cards; sheet works; targets >= 44 px | AC-12 |
| TC-TRN-006-15 | A11y | P2 | Screen reader | Read a row | Status read as text; bars have alt text | AC-4, AC-6 |
| TC-TRN-006-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: My patients for the Personal trainer (`/patients` shows it when the person's portal is Personal trainer; every other role keeps the shared list). It uses the ERP's `portal.trainer.trainer_patients` (capability `trainer_home.view`): Patient (name, age, gender, ID), Current plan ("Strength foundation · 6 Oct – 2 Nov", "Draft plan" when only a draft exists, a Draft chip beside a running plan, "No plan"), Week ("Week 3 of 4" or a dash), Last 7 days (seven bars named done / partly done / not done / rest day, the percentage, and a text alternative), Last activity ("29 Oct, 11:20 AM", read as the clinic time the ERP gives, never converted), Status as a text badge (Active green, Ending soon amber, Finished grey, No plan red), and Open and Create plan (Create plan only where the ERP says no plan runs). The ERP does the searching (name, mobile, patient ID), the plan-status filter and the paging (20, 100, 500, 2500); the filter and the search are kept in the address. Empty, no-match (with Clear filters), loading and error with Try again. Tests TC-TRN-006-02, 04, 05, 07, 09, 10, 11, 16, 20, 21, 30 to 32.
- Not built, and why: the **Session this week** toggle (the ERP says sessions are not built, ERP question 50). **Create plan** opens the patient's Activity tab for now, because the trainer's plan builder is TRN-014. The phone filter sheet is not built (the filter is one dropdown that fits a phone); the table scrolls sideways on a phone rather than turning into cards.
- Not checked in a browser or against the real ERP.
