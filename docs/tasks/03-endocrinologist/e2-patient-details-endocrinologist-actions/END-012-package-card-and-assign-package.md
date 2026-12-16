# END-012 — Package card and Assign Package

| Field | Value |
| ----- | ----- |
| Epic | E2 Patient details endocrinologist actions |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (package endpoints), OD-9 (package-ending reminder owner) |
| Depends on | SHR-002, END-009, END-029 |
| FRD reference | Endocrinologist.txt 4.13, 11; DEVELOPMENT_PLAN 2, 13.2 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Packages, the package builder and visits left are not built (ERP tasks B15 to B18, C25). Nothing to call yet. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Package card on Patient Details showing the current package and usage, and an Assign Package form. The Endocrinologist can assign an existing active package of the patient's clinic; there is no package create/edit/delete and the end date is never editable. Assigning starts the patient-app reminder 'Your package ends in 7 days' (backend contract, OD-9).

**Scope** — In: card, usage rows, assign form, server-validated clinic/active rule, end-date preview, audit. Out: package CRUD, prices (none exist), reminder delivery (backend).

**Acceptance criteria**
- AC-1 Given a patient with a package, Then the card shows package name, duration, start and end date, 'Ends in N days' and usage rows for Endocrinologist, Dietitian, Dietitian trial, Personal trainer, Personal trainer trial (FRD wording Nutritionist/Gym trainer mapped to the decided names).
- AC-2 Given no package, Then 'No package assigned.' (proposed) and the Assign form is shown.
- AC-3 Given the Assign form, Then Package is a dropdown listing only active packages available in the patient's clinic; Start date defaults to today; End date is read-only and calculated from the selected package's duration and start date.
- AC-4 Given Package or Start date is empty, When Assign is pressed, Then inline errors show and no request is sent (both mandatory).
- AC-5 Given a valid assignment, When the server confirms, Then the card refreshes, a toast confirms, the activity log records it, and the reminder contract call is made with the end date (the portal sends no push itself).
- AC-6 Given the patient already has an active package, When Assign is pressed, Then a confirmation 'This patient already has {package} until {date}. Assign a new package?' appears (proposed; OD-new-12 replace vs add).
- AC-7 Given a replayed request with a package from another clinic, an inactive package or a tampered end date, Then the server rejects it; the end date from the client is never authoritative.
- AC-8 Given the Endocrinologist, Then no Create/Edit/Delete package control or editable end date exists; package CRUD endpoints return 403.
- AC-9 Given double submit, Then one assignment is created.
- AC-10 Given 'Ends in N days', Then N = days between today (clinic timezone) and the end date; 0 shows 'Ends today', past shows 'Ended on {date}'.

**Open questions** — end-date rule when the duration is in months (calendar) vs days; allowed start-date range; usage row format (proposal '{used} of {total} used').

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit (assignment)  [ ] Notifications (reminder contract OD-9)  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PACKAGE_TITLE | Package | Card title |
| ENDO_PACKAGE_CURRENT_TITLE | Current Package | Section |
| ENDO_PACKAGE_DURATION | Duration | Label |
| ENDO_PACKAGE_START | Start | Label |
| ENDO_PACKAGE_END | End | Label |
| ENDO_PACKAGE_ENDS_IN | Ends in {days} days | Chip |
| ENDO_PACKAGE_ENDS_TODAY | Ends today | Chip (proposed) |
| ENDO_PACKAGE_ENDED_ON | Ended on {date} | Chip (proposed) |
| ENDO_PACKAGE_USAGE_ENDOCRINOLOGIST | Endocrinologist | Usage row |
| ENDO_PACKAGE_USAGE_DIETITIAN | Dietitian | Usage row |
| ENDO_PACKAGE_USAGE_DIETITIAN_TRIAL | Dietitian trial | Usage row |
| ENDO_PACKAGE_USAGE_TRAINER | Personal trainer | Usage row |
| ENDO_PACKAGE_USAGE_TRAINER_TRIAL | Personal trainer trial | Usage row |
| ENDO_PACKAGE_USAGE_VALUE | {used} of {total} used | Usage value (proposed) |
| ENDO_PACKAGE_EMPTY | No package assigned. | Empty (proposed) |
| ENDO_PACKAGE_ASSIGN_TITLE | Assign Package | Form title |
| ENDO_PACKAGE_SELECT_LABEL | Package | Field |
| ENDO_PACKAGE_SELECT_PLACEHOLDER | Choose a package | Placeholder (proposed) |
| ENDO_PACKAGE_START_DATE_LABEL | Start date | Field |
| ENDO_PACKAGE_END_DATE_LABEL | End date | Read-only field |
| ENDO_PACKAGE_END_DATE_HELPER | Calculated from the package duration. | Helper (proposed) |
| ENDO_PACKAGE_ASSIGN_BUTTON | Assign Package | Button |
| ENDO_PACKAGE_SELECT_REQUIRED_ERROR | Choose a package. | Error (proposed) |
| ENDO_PACKAGE_START_REQUIRED_ERROR | Choose a start date. | Error (proposed) |
| ENDO_PACKAGE_REPLACE_CONFIRM | This patient already has {package} until {date}. Assign a new package? | Confirm (proposed) |
| ENDO_PACKAGE_ASSIGNED_TOAST | Package assigned. | Toast (proposed) |
| ENDO_PACKAGE_NO_EDIT_NOTE | Packages are created and edited by Admin / Super-admin. | Helper (proposed) |
| ENDO_PACKAGE_ACTIVITY_ASSIGNED | Assigned package {package} to {patient} | Activity text (proposed) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-012-01 | Component | P1 | Package 'Gold 3M', ends in 12 days | Render | Name, duration, dates, 'Ends in 12 days', 5 usage rows with decided names | AC-1, AC-10 |
| TC-END-012-02 | Component | P2 | No package | Render | Empty text and Assign form | AC-2 |
| TC-END-012-03 | Component | P0 | Clinic A has 2 active and 1 inactive package; Clinic B has 1 | Open dropdown | Only the 2 active Clinic A packages; start = today; end read-only | AC-3 |
| TC-END-012-04 | Unit | P0 | End-date fn | Start 31 Jan + 1 month; + 30 days; leap year | Per agreed rule, leap-aware (29/28 Feb) | AC-3 |
| TC-END-012-05 | Component | P0 | Empty form | Press Assign | Two inline errors; no request | AC-4 |
| TC-END-012-06 | E2E | P0 | Valid input | Assign | Card refreshed; toast; activity row; reminder contract call in stub | AC-5 |
| TC-END-012-07 | Component | P1 | Active package exists | Assign | Replace confirmation | AC-6 |
| TC-END-012-08 | Authz | P0 | Clinic B package id; inactive package; tampered end date | POST assign for Clinic A patient | Rejected; no change | AC-7 |
| TC-END-012-09 | Authz | P0 | Endocrinologist | POST/PUT/DELETE package | 403; no UI controls | AC-8 |
| TC-END-012-10 | Component | P1 | Slow API | Double-click Assign | One assignment | AC-9 |
| TC-END-012-11 | Unit | P2 | N-day fn | 0, -1, 30 days | 'Ends today', 'Ended on {date}', 'Ends in 30 days' | AC-10 |
| TC-END-012-LBL | Component | P1 | Labels | Label check | Pass | all |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: patient_packages (B16 to B18). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — The same `PackageCard` serves the endocrinologist (Overview, since that role has no Profile tab): usage, Assign package, replace note, end date from the ERP, and the dietitian trial switch (`package.nutritionist_trial`, disabled with the ERP's reason in our words). No package create/edit control exists. The OD-9 reminder is the server's. Label keys are the shared ADMIN_PROFILE_PACKAGE_* and ADMIN_PATIENT_PACKAGE_* sets rather than ENDO_PACKAGE_*. Tests TC-END-012-20 to -23.
