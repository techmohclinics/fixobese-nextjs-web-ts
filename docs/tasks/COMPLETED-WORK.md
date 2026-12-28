# Completed work: by portal and module

Generated 2026-12-28 from the task files (`python docs/tasks/build-completed.py`). "Built" means the task status is READY FOR REVIEW: coded, tested and waiting for review. Nothing here is QA-signed or in production yet.

## 1. Summary by portal

| Portal | Tasks | Built | In progress | Blocked or waiting | Not started | Cancelled | Test cases in built tasks |
| --- | --: | --: | --: | --: | --: | --: | --: |
| Foundation and sign-in (all portals) | 19 | 19 | 0 | 0 | 0 | 0 | 239 |
| Shared patient screens (used by all portals) | 15 | 15 | 0 | 0 | 0 | 0 | 232 |
| Endocrinologist portal | 31 | 28 | 0 | 2 | 1 | 0 | 343 |
| Admin / Support portal | 141 | 97 | 4 | 21 | 3 | 16 | 774 |
| Hardening and release (all portals) | 11 | 0 | 4 | 1 | 6 | 0 | 0 |
| Dietitian portal | 30 | 12 | 11 | 6 | 1 | 0 | 119 |
| Personal Trainer portal | 32 | 0 | 30 | 1 | 1 | 0 | 0 |
| **Total** | **279** | **171** | **49** | **31** | **12** | **16** | **1707** |

The Dietitian and Personal Trainer portals have not been started (by decision). Their screens are listed in the task files but nothing is built yet.

## 2. Built work by portal and module

### Foundation and sign-in (all portals)

| Module | Built | Of | Test cases |
| --- | --: | --: | --: |
| A — Platform foundation | 5 | 5 | 53 |
| B — Design system and charts | 4 | 4 | 56 |
| C — Portal shell and notifications | 3 | 3 | 35 |
| D — Staff authentication, session and authorization | 6 | 6 | 84 |
| E — Submit safety | 1 | 1 | 11 |

#### A — Platform foundation

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| FND-001 | Typed API client, error envelope and ERPNext adapter layer | P0 | 14 |  |
| FND-002 | Environment mapping, session propagation and secret hygiene | P0 | 10 |  |
| FND-003 | UI label catalogue enforcement | P0 | 11 |  |
| FND-018 | Staff identity data contract (ERPNext adapters) | P0 | 9 |  |
| FND-019 | CI quality pipeline and test foundations | P0 | 9 |  |

#### B — Design system and charts

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| FND-004 | Design-system component library | P0 | 16 |  |
| FND-005 | Chart wrappers | P1 | 12 |  |
| FND-013 | Standard list and dialog behaviour | P0 | 16 |  |
| FND-016 | Safe external meeting link opener, PDF viewer and file upload primitive | P1 | 12 |  |

#### C — Portal shell and notifications

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| FND-006 | Portal shell (sidebar, top bar, route states, per-role navigation) | P0 | 13 |  |
| FND-014 | Notifications panel and bell | P1 | 12 |  |
| FND-015 | Audit trail primitives | P1 | 10 |  |

#### D — Staff authentication, session and authorization

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| FND-007 | Staff sign-in screen (role-parameterised) | P0 | 18 |  |
| FND-008 | Two-step verification via WhatsApp OTP | P0 | 16 |  |
| FND-009 | Forgot password and reset password | P0 | 11 |  |
| FND-010 | Invite activation | P0 | 9 |  |
| FND-011 | Session lifecycle (idle timeout, keep-signed-in, logout, revocation) | P0 | 14 |  |
| FND-012 | Route guards, RBAC and server-side scope enforcement | P0 | 16 |  |

#### E — Submit safety

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| FND-017 | Submit safety | P0 | 11 |  |

### Shared patient screens (used by all portals)

| Module | Built | Of | Test cases |
| --- | --: | --: | --: |
| SHR-E1 | 15 | 15 | 232 |

#### SHR-E1

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| SHR-001 | Scoped patient list component (My Patients) | P0 | 17 |  |
| SHR-002 | Patient Details page shell, header and tab framework | P0 | 15 |  |
| SHR-003 | Care team and Upcoming visits | P1 | 11 |  |
| SHR-004 | OASIS onboarding assessment card | P0 | 17 | Real data now: history and next_retake_due from the overview feed the score history table, chart and re-take date (rounds without a score are dropped; the card sorts and computes the change itself). |
| SHR-005 | Lab and body-composition values table | P1 | 14 |  |
| SHR-006 | Adherence (30 days) and Wellbeing (last 3) | P1 | 10 | Built: AdherenceCard (Diet from diet_adherence.percent; Activity shows a dash and 'Not available yet' because the ERP has no activity source) and WellbeingCard (last 3 check-ins, Flag badge, 'No side… |
| SHR-007 | Records list and Comments & Activity | P1 | 17 |  |
| SHR-008 | Prescriptions card (view only) | P0 | 13 |  |
| SHR-009 | Medicines tab: Summary and Schedule | P0 | 17 |  |
| SHR-009b | Medicines tab: Dose history | P0 | 16 |  |
| SHR-009c | Medicine status, step and schedule calculation library (with unit tests) | P0 | 16 |  |
| SHR-010 | Consultations list and actions (Endocrinologist and Dietitian) | P0 | 21 |  |
| SHR-011 | Shared patient data adapters and read models (ERPNext) | P0 | 17 |  |
| SHR-012 | Shared-surface authorization and scope isolation tests | P0 | 20 |  |
| SHR-013 | Shared patient domain helpers and formatters | P0 | 11 |  |

### Endocrinologist portal

| Module | Built | Of | Test cases |
| --- | --: | --: | --: |
| E1 Endocrinologist shell and masters | 7 | 7 | 79 |
| E2 Patient details endocrinologist actions | 5 | 5 | 61 |
| E3 Prescribe & Titrate | 10 | 11 | 133 |
| E4 Clinical workflows | 6 | 8 | 70 |

#### E1 Endocrinologist shell and masters

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| END-001 | Endocrinologist portal configuration | P0 | 12 |  |
| END-002 | Master list screen framework | P0 | 15 |  |
| END-003 | Dosage Forms master | P1 | 8 |  |
| END-004 | Prescription Duration master | P1 | 9 |  |
| END-005 | Prescription Dosage master | P0 | 13 |  |
| END-006 | Medications master | P0 | 13 |  |
| END-007 | Lab Tests master | P1 | 9 |  |

#### E2 Patient details endocrinologist actions

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| END-008 | My Patients wiring for Endocrinologist | P0 | 11 | The composition already existed from SHR-001 (the shared /patients page with the Endocrinologist's text, scope from the server, no Add patient button without patient.create, footer 'N of M ·… |
| END-009 | Patient details Endocrinologist actions | P0 | 10 | Added the Endocrinologist's Prescribe buttons: 'Prescribe & Titrate' in the patient header (a link to Prescribe with the patient chosen), 'Prescribe' and 'See dose history' in the Prescriptions card… |
| END-010 | Record body-fat / muscle reading | P1 | 12 | Built: + Record reading in the labs card (shown when the person holds measurement.record_body_comp), dialog with validation, POST /api/patients/{id}/readings calling portal.health.record_body_comp… |
| END-011 | Activity tab (view-only) | P2 | 16 |  |
| END-012 | Package card and Assign Package | P2 | 12 | The same PackageCard serves the endocrinologist (Overview, since that role has no Profile tab): usage, Assign package, replace note, end date from the ERP, and the dietitian trial switch… |

#### E3 Prescribe & Titrate

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| END-013 | Prescribe screen shell and patient selection | P0 | 11 |  |
| END-014 | Drug prescription table rows and master-driven dropdowns | P0 | 13 |  |
| END-015 | Change type logic | P0 | 11 |  |
| END-016 | Start date and end-date calculation | P0 | 12 |  |
| END-017 | Prescription validations and exact error messages | P0 | 14 |  |
| END-018 | Note and attachment | P1 | 11 |  |
| END-019 | Issue prescription transaction | P0 | 18 |  |
| END-020 | Prescription PDF generation and viewer | P0 | 15 |  |
| END-022 | Current prescriptions and dose history below the form | P1 | 9 |  |
| END-023 | Dose-step and status calculation correctness suite | P0 | 19 | Most of the engine already existed in src/lib/medicine (step end, length, status, labels, schedule) and src/lib/prescribing/calc.ts (strength comparison, change suggestion). |

#### E4 Clinical workflows

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| END-024 | Consultations for Endocrinologist | P1 | 9 | Already built under SHR-010 and wired in /consultations for the Endocrinologist (role text, Open to Patient details, join safety, Mark attended rules). |
| END-025 | Wellbeing flags list | P1 | 10 | Built: /wellbeing-flags lists open flags (portal.wellbeing_flags.flags), 60 s refresh and on focus, paging 20. |
| END-026 | Flag actions | P1 | 10 | Built: Review links to /patients/{id}; Mark Actioned confirms, then POSTs /api/wellbeing-flags/action. |
| END-027 | Referrals | P1 | 12 | Built on portal.referrals.cards and save (C24). |
| END-029 | Endocrinologist ERPNext adapters | P0 | 11 |  |
| END-030 | Endocrinologist permission matrix and negative-action tests | P0 | 18 | Test suite src/lib/endocrinologist-permissions.test.ts, no product code. |

### Admin / Support portal

| Module | Built | Of | Test cases |
| --- | --: | --: | --: |
| A1 Today and home | 3 | 4 | 25 |
| A11 Admin notifications and audit | 1 | 2 | 8 |
| A2 Roles, capabilities and portal access | 3 | 4 | 24 |
| A3 Patients list extras and Add patient | 6 | 6 | 52 |
| A4 Patient details: admin cards and actions | 5 | 5 | 35 |
| A5 Onboarding assessment record (OASIS, 7 steps) | 9 | 9 | 64 |
| A7 Patient details: Profile & settings tab | 6 | 6 | 46 |
| Food log and nutrition (Admin) | 8 | 9 | 60 |
| Lab values and body composition entry (Admin) | 2 | 2 | 16 |
| Patient medicines (Admin view) | 3 | 5 | 22 |
| Patient records and documents (Admin) | 10 | 12 | 80 |
| Prescription masters and medication settings | 3 | 6 | 18 |
| S1 Appointments list and details | 7 | 7 | 56 |
| S2 Book, change and cancel | 8 | 9 | 73 |
| S3 Counselling sessions and call-backs | 4 | 6 | 36 |
| S4 Online visit links, practitioner schedules and booking rules | 1 | 4 | 9 |
| S5 Packages and visits left | 4 | 4 | 32 |
| S6 Patient activity, trainer and plan on behalf | 9 | 12 | 75 |
| S7 Activity masters and settings | 5 | 5 | 43 |

#### A1 Today and home

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-001 | Today header, patient search and quick actions | P1 | 9 | The header reads 'Today at {city}' from the clinic's city in portal.me.get (the clinic name when there is none). |
| ADM-002 | Today KPI strip | P1 | 8 | Built kpi-strip.tsx on the Today home. |
| ADM-003 | Today's schedule timeline | P1 | 8 | The 'Today's schedule' panel under the search, drawn only with appointment.view. |

#### A11 Admin notifications and audit

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-048 | Admin in-portal notifications: event mapping and links | P1 | 8 | TC-ADM-048-02 now also clicks the call-back row and checks it opens /counselling-sessions. |

#### A2 Roles, capabilities and portal access

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-005 | Capability-driven Admin menu and route gating | P0 | 8 |  |
| ADM-006 | Clinic scope and clinic context for Admin and Super-admin | P1 | 9 |  |
| ADM-008 | Admin portal authorization and scope test suite | P0 | 7 | Test suite only, no product code. |

#### A3 Patients list extras and Add patient

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-009 | Admin Patients list: Add patient button and row routing | P1 | 8 |  |
| ADM-010 | Mark a patient active or inactive | P2 | 7 |  |
| ADM-011 | Add patient: patient details section | P0 | 10 |  |
| ADM-012 | Add patient: clinic-only details and Medical History tab | P1 | 9 |  |
| ADM-013 | Add patient: save, WhatsApp app link and next step | P0 | 10 |  |
| ADM-014 | Add patient: server error mapping and duplicate handling | P1 | 8 | Built. |

#### A4 Patient details: admin cards and actions

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-015 | App account and consent card on Patient details | P1 | 9 | Built: AppAccountCard on Patient details (above the assessment card, shown when the person holds app_account.manage; the page is shared, so a Clinic Admin sees it on the same /patients/{id}). |
| ADM-016 | Send or resend the app link | P1 | 8 | Finished with ADM-015: the card now hosts SendAppLink (Send / Resend by status) and refreshes after a send, so AC-1 and AC-4 ('App Link Sent' date) are met on the card as well as on the Add patient… |
| ADM-017 | Admin onboarding journey end-to-end suite | P1 | 6 | Built as a Vitest journey (src/lib/patient/__tests__/onboarding-journey.test.tsx), not Playwright. |
| ADM-018 | Assessment card admin actions: open and edit all 7 steps, re-take | P2 | 7 | With assessment.edit the card (SHR-004) gets the FRD title 'Onboarding assessment (OASIS · 7 steps)', the FRD note and 'Open & edit all 7 steps', which opens /onboarding/<id> (tab 1). |
| ADM-019 | Care team on Patient details is read-only and follows the clinic | P3 | 5 | The Care team card (SHR-003) already had no edit, add or remove control. |

#### A5 Onboarding assessment record (OASIS, 7 steps)

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-020 | Assessment record page: title, tabs, source badges and entry routes | P0 | 9 | AC-4 is now met: any edit flips the title to 'Not Saved' and arms the discard prompt (ADM-021 editors). |
| ADM-021 | Assessment sections 1 and 2: About you, Your health | P0 | 9 | Built as a question-driven editor so the same code serves sections 1 to 6: number fields (with a unit toggle and kg/lb, cm/in/ft+in conversion, the stored value shown under the field), single choice… |
| ADM-022 | Assessment sections 3 and 4: Daily habits, How you're feeling | P1 | 8 | Sections 3 and 4 use the question-driven editor from ADM-021, so the questions, options and their order come from the ERP list. |
| ADM-023 | Assessment section 5: Daily life grid | P1 | 7 | Built AnswerGrid: in section 5 the leading run of single-choice questions that share one option list is drawn as a grid (one row per area, one column per answer, each row its own radio group with the… |
| ADM-024 | Assessment sections 6 and 7: Body composition and Lab results | P0 | 8 | Section 6 uses the question-driven editor (seven number fields from the ERP list) with the section helper and the SMI the ERP works out (derived.smi), read only. |
| ADM-025 | Assessment Review and score tab | P1 | 8 | New AssessmentReview replaces the placeholder tab: score ring with points, band and the provisional / all-domains line (or a dash with the explanation when score is null), the four derived values… |
| ADM-026 | Assessment save and score recalculation | P0 | 9 | The save itself came with ADM-021 and ADM-024; this task finished its behaviour: toast 'Saved · OASIS N% (band)' from the response score, plain 'Saved' without one, 'No changes to save' for an empty… |
| ADM-027 | Onboarding naming reference constants (app and portal wording) | P1 | 6 | src/lib/patient/oasis-naming.ts maps ERP section numbers 1 to 7 to label keys (oasisNaming(n) gives section, domain and tab; any other number throws). |
| ADM-141 | Assessment: Submit for the patient | P2 | 0 | Built: route POST /api/patients/[id]/assessment/submit, button and confirm dialog in the record screen, labels ADMIN_OASIS_SUBMIT_*. |

#### A7 Patient details: Profile & settings tab

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-029 | Profile & settings tab and personal details view | P2 | 8 | The Profile & settings tab is new (every role with Patient details; the one-call B33 endpoint does not exist, so it is built from patient.details). |
| ADM-030 | Edit personal details on behalf of the patient | P2 | 9 | Edit opens a dialog prefilled from the details. |
| ADM-031 | Package card and package end-date change | P2 | 8 | Built on guide v3 (portal.patient_packages.patient_package and change_package_end_date): PackageCard on the Profile & settings tab (and on Overview for roles without that tab). |
| ADM-032 | Health data: readings tables and Record a reading | P1 | 8 | Health data card added to the Profile & settings tab: height line (clinic or patient wording, with the 'Check at next visit' tag), Weight, Waist, Body Fat and Muscle Mass tables with the last six… |
| ADM-033 | Wellbeing history (last ten logs) | P2 | 7 | Wellbeing history card on Profile & settings, drawn only for users with wellbeing.view: the ERP's last ten logs, newest first, with Date, Mood (a hidden icon beside the text label), Hunger and Side… |
| ADM-034 | Profile & settings: notifications, consent and requests (read-only) | P3 | 6 | The Notifications & consent card is built on the notifications card of portal.profile_settings.profile_settings (B33): Push notifications and each category On or Off under its group, Research… |

#### Food log and nutrition (Admin)

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-128 | Food log tab: day view, totals and status chips | P1 | 9 | The 'Diet plan · set by …' link (AC-6) is now done with ADM-131: it is the entry of the diet plan block, and 'No diet plan yet' shows when none is published. |
| ADM-129 | Food log tab: meal sections and logged items | P1 | 9 | food_log.day is StaffDay: the plan version in force is mapped as dietPlan (opening it uses portal.diet_plans.version, not built). |
| ADM-130 | Food log tab: week summary | P2 | 8 | Week summary card above the day totals on the Food log tab, from food_log.week through GET /api/patients/<id>/food-log/week?date= (out of scope = 404, bad date = 400). |
| ADM-131 | Food log tab: diet plan and targets panel (read-only) | P1 | 8 | Diet plan block on the Food log tab, from diet_plans.plan through GET /api/patients/<id>/diet-plan (read only: the route has no write handler; out of scope = 404). |
| ADM-132 | Patient custom foods list and unrealistic-value flag | P2 | 7 | 'Custom foods' card at the bottom of the Food log tab, from foods.custom_foods through GET /api/patients/<id>/custom-foods (out of scope = 404). |
| ADM-133 | Food log calculation rules library (admin view) | P0 | 7 | Built src/lib/food-log-rules.ts (pure, no clock or time zone, returns numbers and codes only): kcalLeft, percent, statusChip (Met 90 to 110 inclusive, Under below, Over above, today In progress, no… |
| ADM-134 | Food log tab authorization and read-only test suite | P0 | 6 | Built as src/lib/patient/food-log-authz.test.ts (TC-ADM-134-01 to 05) plus two component tests in food-log-tab.test.tsx (TC-ADM-134-06, 07). |
| ADM-135 | Diet templates master for Admin and Super-admin | P2 | 6 | DIE-026 and DIE-027 (the Dietitian's list and dialog) are not built yet, so the master itself is built here as the shared screen: /diet-templates (menu item 'Diet templates' under Clinic, capability… |

#### Lab values and body composition entry (Admin)

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-123 | Enter lab values for a patient (Admin) | P1 | 10 | Built: Record lab values on the Lab values card (shown with assessment.edit and lab_value.record). |
| ADM-124 | Record body fat and muscle mass (Admin) | P1 | 6 | Already delivered with END-010 and SHR-005: the Overview card 'Lab & body-composition values' shows '+ Record reading' for holders of measurement.record_body_comp (seen in the browser with the admin… |

#### Patient medicines (Admin view)

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-100 | Medicines tab for Admin: capabilities, scope and Prescribe visibility | P0 | 8 | The shared Medicines tab (SHR-009, SHR-009b) was already in the patient details for every portal; what this task added: the tab is now offered only with prescription.view (server page, so a… |
| ADM-102 | Open the prescription PDF from Medicines, Overview and Records | P1 | 8 | The PDF links were already in place from SHR-008/SHR-009b (Last prescription in the summary, each dose step and the card's link in Dose history), each fetching a fresh link through… |
| ADM-103 | Medicines tab authorization and scope test suite | P0 | 6 | Portal side done: records-medicines-authz.test.ts checks that a refused role gets 403 and a foreign or unknown patient gets the same 404 on the four medicines calls, with no ERP text (TC-ADM-103-01,… |

#### Patient records and documents (Admin)

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-111 | Records tab: list, columns and category tiles | P0 | 8 | Records rows read document_date and removed; a patient's own delete kept by the clinic shows a "Deleted by patient" badge (the list now asks for history, default true). |
| ADM-112 | Records: tabs, search and filters | P1 | 9 | Search (300 ms, trimmed, at most 140), format tabs All, Documents and Images (they and the Format select write the same rformat, so they always agree — the proposal for open question 10), Document… |
| ADM-113 | Records: document viewer and download | P0 | 9 | View and Download open the document through POST /api/records/<id>/open: the route asks the ERP for a fresh signed link (records.view, which marks a patient upload as seen, or records.download, which… |
| ADM-114 | Upload dialog for a patient: fields and validation | P0 | 9 | Built 2026-12-17: + Upload document on the Records tab (shown with document.upload), dialog with category, type, file, name, note and date. |
| ADM-115 | Upload transfer: progress, errors and retry | P0 | 9 | Built 2026-12-17: init, PUT with exactly the returned headers and no Authorization, then complete, with a progress bar and Cancel upload. |
| ADM-116 | Rename a document | P1 | 7 | Rename: row menu "More" (shown with document.manage; the ERP decides again on every call) > Rename, dialog pre-filled, empty and over 60 refused with no request, the list reloads and the toast shows… |
| ADM-117 | Move a document to another category | P1 | 7 | Move: dialog with "{name} · now in {category}", the current category disabled and marked "Where it is now", Move disabled until the other is chosen, Document type select from records.upload_options… |
| ADM-118 | Delete a clinic document | P1 | 8 | Delete: confirm dialog with the exact text, Cancel sends nothing, one request with an Idempotency-Key, the row goes after the ERP answered. |
| ADM-119 | Remove a patient upload with a reason | P1 | 8 | Remove with a reason: Duplicate, Wrong patient, Not readable, Other (text required). |
| ADM-122 | Records authorization and scope test suite | P0 | 6 | Portal side done: records-medicines-authz.test.ts (foreign and unknown patient answer the same, 403 passes through for list and both upload steps, no ERP text) and the Upload button test in… |

#### Prescription masters and medication settings

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-105 | Masters - Prescriptions page for Admin and Super-admin | P1 | 8 | The menu item 'Masters - Prescriptions' (masters.medications, Clinic group) already existed but its page did not, so it led to a 404. |
| ADM-106 | Medicine slots master: list (Super-admin) | P1 | 5 | Reopened. |
| ADM-109 | Medication settings: view page (Admin read-only) | P1 | 5 |  |

#### S1 Appointments list and details

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-050 | Scheduling adapters, error mapping and idempotency keys | P0 | 7 | The scheduling adapters are in place as routes under src/app/api/appointments and src/app/api/scheduling (appointments, day_view, appointment, free_days, free_slots, move, cancel, record_outcome,… |
| ADM-051 | Appointments list: tabs, service filter, counts and paging | P0 | 8 | Appointments page at /appointments (Scheduling menu item, appointment.view), from scheduling.appointments through GET /api/appointments?tab&service&clinic&page&pageSize (a page size over 100 is cut… |
| ADM-052 | Appointments list rows: patient, attend, booked by, status, patient can change | P1 | 8 | Row cells: patient name and ID ('New patient' when the record is missing), service and practitioner with 'Same visit · Dietitian 11:45 AM' for a paired visit, date and time in clinic time… |
| ADM-053 | Visits needing an outcome banner | P1 | 7 | Banner above the tabs from the ERP's needing_outcome ('N past appointments need an outcome — open it and mark Completed or Didn't attend', singular for one, nothing for zero). |
| ADM-054 | Appointments day view by practitioner | P1 | 8 | List rows now read trial and uses (B17) and show uses under the visit; series_label stays unused (decision 0102). |
| ADM-055 | Appointment details dialog | P0 | 9 | The details dialog shows "Package use" from uses. |
| ADM-056 | Record outcome: Completed or Didn't Attend, with correction | P0 | 9 | Record outcome inside the details dialog: 'Mark Completed' / 'Mark Didn't Attend' on a visit that has started and is Booked, Moved or Awaiting Outcome, then a confirm panel with Save outcome. |

#### S2 Book, change and cancel

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-057 | Book appointment dialog: shell and Step 1 patient and clinic | P0 | 9 | BookAppointmentDialog (src/components/appointments): the shell with the step state, the step header ('Step n of 4 · For <patient>', no package part until B15-B18), Back and Continue, and Step 1. |
| ADM-058 | Book appointment Step 2: what would you like to book | P1 | 9 | Step 2 (BookStepService) on portal.scheduling.package_tiles (route /api/appointments/package-tiles): four tiles with the server's counts, our own wording (visits / sessions / 1 trial session / N of M… |
| ADM-060 | Book appointment Step 4: mode, date and time (typed time) | P0 | 9 | Step 4 built on book-step-time.tsx. |
| ADM-061 | Book appointment Step 4: date strip and free slots | P2 | 8 | Built together with ADM-060 on the existing free-days and free-slots routes (they are in guide v2, so B36 is no longer a blocker for the date strip). |
| ADM-062 | Dietitian right after the doctor (paired booking) | P1 | 9 | Paired preview built in Step 4: GET /api/scheduling/nutritionist-after, asked again whenever the time or a type changes and stale answers are dropped. |
| ADM-063 | Booking summary, confirm booking and booked screen | P0 | 10 | The booked screen's View details and Add meeting link buttons now work from every place that books (Appointments list, Today, patient page, After the counselling session), through useBookingFollowUp… |
| ADM-064 | Change date or time of an appointment | P0 | 10 | Change date or time kept the Idempotency-Key only when the error had no code, but a network failure carries a code (its kind), so a retry after a lost answer sent a new key. |
| ADM-065 | Cancel appointment and Book another time | P0 | 9 | Cancel appointment had the same key rule and the same fix. |

#### S3 Counselling sessions and call-backs

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-066 | Counselling sessions page and call-back requests table | P0 | 10 | /counselling-sessions (menu item with callback.work, which also opens every action on it). |
| ADM-067 | Add a call-back request received by WhatsApp or phone | P1 | 8 | 'Add request' on the page: dialog with clinic (shown when the user has several), name, mobile, source (WhatsApp or Phone call), help with, best time and note. |
| ADM-068 | Log call dialog with call history | P0 | 9 | 'Log call' dialog: four outcomes with the exact ERP texts (em dash), optional note with a 300-character counter, Save disabled until an outcome is chosen, earlier calls from callback_details (date,… |
| ADM-070 | After the counselling session card and Book appointments | P1 | 9 | Built the card under the counselling table (shown when the user holds appointment.book; the ERP's 403 hides it): GET /api/callbacks/after-counselling (portal.scheduling.after_counselling, clinic from… |

#### S4 Online visit links, practitioner schedules and booking rules

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-072 | Online visit links screen: needed list and save link | P1 | 9 | The Needed tab now comes from the ERP's own portal.scheduling.links_needed (online, open, no link, today and the next 30 days, soonest first; the visit leaves when it gets a link, is cancelled or is… |

#### S5 Packages and visits left

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-076 | Packages list in Masters | P2 | 8 | Packages list under Clinic in the Admin menu (capability package.edit, route /packages), built on the shared master page: name, clinics (the user's own, plus '+N other clinics'), 'N months', services… |
| ADM-077 | Package builder form and validations | P2 | 8 | Builder dialog on the same page: name (required, 60), clinics (check boxes from package_options, so a Clinic Admin sees only their own), duration 1-24 whole months, one row per service… |
| ADM-078 | Patient package tab: assign package and change end date (Admin) | P2 | 8 | Assign package dialog (active packages of the patient's clinic from offered, start date default today, past allowed, end date read-only from package_end_date, never computed here), replace note when… |
| ADM-079 | Visits left, trial counts and dietitian trial display rules | P2 | 8 | Closed without a formatter module: the ERP sends the finished texts (uses, subtitle), so a helper that formats counts would only recompute what the server already says (AC-6 dropped on purpose). |

#### S6 Patient activity, trainer and plan on behalf

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-080 | Activity tab on patient details: trainer card and assignment status | P1 | 7 | With ADM-082 built, 'Change' and 'Assign trainer' now show for users with trainer.assign, so AC-2 and AC-3 are complete. |
| ADM-081 | Activity tab header: plan status badge, last 7 days and last activity | P1 | 8 | Unblocked by ERP guide v4 (portal.activity.patient_summary). |
| ADM-082 | Assign or change personal trainer dialog | P0 | 9 | "End the current plan today" is now enabled and sends keep_plan: false (route takes keepPlan, default true). |
| ADM-083 | Admin Activity tab: day view, exercise log and week summary | P1 | 10 | Unblocked by ERP guide v4. |
| ADM-084 | Admin Activity tab: trainer plan view, past plans and personal plan | P1 | 10 | Ended plans in the plan list show 'N% completed' from portal.activity.past_plans (route /api/patients/<id>/past-plans); if that read fails the list is unchanged. |
| ADM-086 | End a plan with a reason and extend a plan | P1 | 7 | The end and extend endpoints are documented: both return the changed Plan, which carries can_end and can_extend. |
| ADM-087 | Patients list: Activity plan column and filter (Admin) | P2 | 8 | Unblocked by ERP guide v4: portal.patient.patients takes activity_plan (all, active, ending_soon, finished, no_plan, no_trainer) and each row carries activity_plan {status, days_left}. |
| ADM-088 | Personal trainer session requests queue | P1 | 8 | The Clinic column shows clinic_name (falls back to the id with an older server). |
| ADM-089 | Session request actions: book session, mark contacted, close with note | P1 | 8 | Row actions use the three B29 endpoints with an Idempotency-Key each: Mark contacted (New only), Mark session booked (the ERP's interim button, replaces the Book session hand-off until the Session… |

#### S7 Activity masters and settings

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| ADM-092 | Exercises master: list, filters and status | P1 | 8 | Exercises list on portal.activity_masters.exercises + exercise_options: columns, default target by tracking, Added by, client-side filters (body part, type, status, shown to patients) because the ERP… |
| ADM-093 | Exercise form: fields, tracking types and default target validations | P1 | 10 | Form on save_exercise: default-target inputs follow the tracking, duration as hours and minutes sent as minutes, Shown to patients follows the type until touched (then the ERP default is used on… |
| ADM-094 | Body parts master | P2 | 8 | 'Used by active exercises' shows 'Used by N active exercises' from used_by_active_count (Yes or No with an older server). |
| ADM-095 | Workout focus master | P2 | 8 | Workout focus on workout_focuses / save_workout_focus: order is a number field (0 to 9999, the ERP's range, not 1 or more), Rest day is not listed. |
| ADM-096 | Activity settings screen | P1 | 9 | Activity settings on activity_settings / save_activity_settings: saved as a whole with the modified token; the Undo window is shown read-only (fixed rule); the menu shows for settings.activity_view… |

### Dietitian portal

| Module | Built | Of | Test cases |
| --- | --: | --: | --: |
| D2 Diet Tracking | 7 | 7 | 68 |
| D4 Macro targets | 5 | 5 | 51 |

#### D2 Diet Tracking

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| DIE-003 | Period selector and data aggregation | P0 | 11 |  |
| DIE-004 | Patient summary table | P0 | 12 |  |
| DIE-005 | Patient review panel | P0 | 9 |  |
| DIE-006 | Trend charts | P1 | 10 |  |
| DIE-007 | Daily log table | P1 | 9 |  |
| DIE-008 | Diet tracking calculations library | P0 | 10 |  |
| DIE-009 | Diet tracking ERPNext adapters | P0 | 7 |  |

#### D4 Macro targets

| ID | What was built | Priority | Test cases | Delivery note |
| --- | --- | --- | --: | --- |
| DIE-013 | Macro targets screen and patient selection | P0 | 8 |  |
| DIE-014 | Target fields and validation | P0 | 10 |  |
| DIE-015 | Apply template | P1 | 10 |  |
| DIE-016 | Save targets | P0 | 13 |  |
| DIE-017 | Last 7 days vs target bar chart and Recent log | P1 | 10 |  |

## 3. In progress (partly built)

| Portal | ID | Task | Why it is not finished |
| --- | --- | --- | --- |
| Dietitian portal | DIE-001 | Dietitian portal configuration |  |
| Dietitian portal | DIE-018 | Diet plans list |  |
| Dietitian portal | DIE-019 | Plan header |  |
| Dietitian portal | DIE-020 | Days and meal sections |  |
| Dietitian portal | DIE-021 | Add food item |  |
| Dietitian portal | DIE-022 | Day totals and soft warning |  |
| Dietitian portal | DIE-024 | Save draft, Publish and versions |  |
| Dietitian portal | DIE-025 | Diet plan ERPNext and Bon Happetee adapters |  |
| Dietitian portal | DIE-026 | Diet templates master list |  |
| Dietitian portal | DIE-027 | Add/edit template dialog |  |
| Dietitian portal | DIE-029 | Dietitian permission matrix and negative tests |  |
| Personal Trainer portal | TRN-001 | Personal trainer portal configuration |  |
| Personal Trainer portal | TRN-002 | Trainer scope service |  |
| Personal Trainer portal | TRN-003 | Trainer sign-in adoption and verification |  |
| Personal Trainer portal | TRN-004 | Today list |  |
| Personal Trainer portal | TRN-005 | Alerts panel |  |
| Personal Trainer portal | TRN-006 | My Patients list |  |
| Personal Trainer portal | TRN-007 | Patient workout page header |  |
| Personal Trainer portal | TRN-008 | Today tab (exercises and set log) |  |
| Personal Trainer portal | TRN-009 | Plan tab and Past plans |  |
| Personal Trainer portal | TRN-010 | Personal Plan tab and Copy into plan |  |
| Personal Trainer portal | TRN-011 | Progress tab |  |
| Personal Trainer portal | TRN-012 | Exercise library list and view |  |
| Personal Trainer portal | TRN-013 | New exercise |  |
| Personal Trainer portal | TRN-014 | Plan details form |  |
| Personal Trainer portal | TRN-015 | Weeks and days |  |
| Personal Trainer portal | TRN-016 | Add exercises picker |  |
| Personal Trainer portal | TRN-017 | Exercise row fields and tracking rules |  |
| Personal Trainer portal | TRN-018 | Copy and reuse |  |
| Personal Trainer portal | TRN-019 | Draft, Preview and Publish |  |
| Personal Trainer portal | TRN-020 | Edit published plan |  |
| Personal Trainer portal | TRN-021 | End plan and Extend plan |  |
| Personal Trainer portal | TRN-022 | Admin/Super-admin edits on the trainer's behalf |  |
| Personal Trainer portal | TRN-023 | Marking screen layout and set table |  |
| Personal Trainer portal | TRN-024 | Mark all as planned and Save as marked |  |
| Personal Trainer portal | TRN-025 | Undo trainer marking |  |
| Personal Trainer portal | TRN-026 | Other dates (back-dated marking window) |  |
| Personal Trainer portal | TRN-027 | Marking data rules and progress calculations library |  |
| Personal Trainer portal | TRN-028 | Weekly availability and Session dates links |  |
| Personal Trainer portal | TRN-029 | Trainer notifications matrix |  |
| Personal Trainer portal | TRN-031 | Trainer permission matrix and negative tests |  |
| Hardening and release (all portals) | HRD-003 | Accessibility audit and fixes | Automated axe pass on what was built since 2026-12-17 (jsdom, contrast and region rules off): appointment details dialog (read view with a paired visit and a past visit, Change date or time panel,… |
| Hardening and release (all portals) | HRD-005 | Visual regression snapshots (shell and component showcase) | Built the showcase half: playwright.visual.config.ts and npm run test:visual (1440x900 and 390x844, light only, animations off, locale en-IN, Asia/Kolkata, clock frozen at 2026-12-08T09:15Z,… |
| Hardening and release (all portals) | HRD-006 | Monitoring, logging hygiene and operational runbook | Built the part that needs no vendor or decision: src/lib/logging/log.ts (JSON lines with UTC time, level, event; values redacted, only short scalars kept; opaqueId; routePattern), one erp_call line… |
| Hardening and release (all portals) | HRD-011 | UI-label audit (full-codebase scan) | AC-4 (the messages the task names), AC-5, AC-6 and the scan meta-test are now unit tests in scripts/__tests__/label-audit.test.ts (TC-HRD-011-04, 05, 06, LBL), so they run with the normal suite. |
| Admin / Support portal | ADM-049 | Admin audit events and activity-log entries | Built the portal side. |
| Admin / Support portal | ADM-097 | Scheduling and activity authorization matrix suite | The screen half is built in src/components/ui-authz-matrix.test.tsx (TC-ADM-097-07 to 12): for 8 scheduling and activity screens, the route opens and the menu draws the item only with the screen's… |
| Admin / Support portal | ADM-098 | End-to-end journey suite: call-back to counselling, booking, change and outcome | Built as src/lib/scheduling-journey.test.ts (TC-ADM-098-01 to 07): the real portal routes walked in order against a small stateful stand-in for the ERP (call-backs and visits are kept between steps;… |
| Admin / Support portal | ADM-099 | End-to-end journey suite: trainer assignment, plan follow-up and activity masters | Built as src/lib/activity-journey.test.ts (TC-ADM-099-01 to 06) the same way: real portal routes against a stateful stand-in for the ERP. |

## 4. Waiting on the ERP team or a decision

Details and the exact questions are in `ERP-QUESTIONS.md`.

| Portal | ID | Task | Waiting for |
| --- | --- | --- | --- |
| Endocrinologist portal | END-021 | Patient notifications on issue, step and stop | OD-9 (owner and timing of scheduled pushes), OD-11 (patient push contract), OD-1 |
| Endocrinologist portal | END-028 | Endocrinologist notifications | OD-1 (notification feed contract, event types, deep-link targets) |
| Hardening and release (all portals) | HRD-008 | ERPNext contract tests in the test environment | OD-1 (endpoint contracts, sandbox fixtures, error envelope, pagination limits including 2500, idempotency, RX numbering, concurrent edit behaviour) |
| Admin / Support portal | ADM-028 | Counselling sessions: OASIS status and onboarding link | ERP: onboarding status on portal.scheduling.consultations / counsellor consult rows is not documented (no ERP task id stated; ask the ERP team); the call-back request list part is buildable now |
| Admin / Support portal | ADM-035 | Patient requests list | ERP: patient requests (data-rights, grievance, erasure, deletion) have no endpoint; the catalogue lists request.work and request.complete_erasure but the guide documents no ERP task id (ask the ERP te |
| Admin / Support portal | ADM-036 | Patient request dialog: details, in progress, complete, reject | ERP: patient requests (data-rights, grievance, erasure, deletion) have no endpoint; the catalogue lists request.work and request.complete_erasure but the guide documents no ERP task id (ask the ERP te |
| Admin / Support portal | ADM-037 | Erase my data and Account deletion: Super-admin completion and effects | ERP: patient requests (data-rights, grievance, erasure, deletion) have no endpoint; the catalogue lists request.work and request.complete_erasure but the guide documents no ERP task id (ask the ERP te |
| Admin / Support portal | ADM-038 | Clinic details screen (contact details shown in the app) | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); no capability code for 'Clinic details' either |
| Admin / Support portal | ADM-039 | Reminder rules added (Package ending, New document) and patient notification categories | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); package-ending reminder also needs packages (B15-B18); decision OD-9 (owner of scheduled patient  |
| Admin / Support portal | ADM-040 | Messages to patients | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team) |
| Admin / Support portal | ADM-041 | Resources & videos: list and add/edit form | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); thumbnail upload needs a file category the ERP does not offer (files.init_upload accepts only Pre |
| Admin / Support portal | ADM-059 | Book appointment Step 3: choose the doctor | ERP: no practitioner list endpoint for a clinic and service, no 'next free' (B36 free slots); ERP task id for practitioner list to be assigned |
| Admin / Support portal | ADM-069 | Book counselling session from a call-back request | ERP: counsellor practitioner list and Clinic-only appointment type list are not in the documented endpoints (ERP task id to be assigned); free slots B36 |
| Admin / Support portal | ADM-071 | Clinic notifications for call-backs, app bookings and ending packages | ERP: notification feed events and titles for call-back, booking, change, cancel and package-ending are not confirmed (PENDING.md section 1); package ending needs B15-B18 |
| Admin / Support portal | ADM-073 | Practitioner schedules: specification spike and screen | BA: the Practitioner schedules screen is not described in the Appointment Booking FRD; ERP: no portal endpoints for schedules or leave (ERP task id to be assigned; same area as free slots B36) |
| Admin / Support portal | ADM-074 | Practitioner master fields for the app (experience, sees patients, bookable in app) | ERP: no portal endpoint for the practitioners and appointment types masters (capability masters.practitioners, Business Admin); ERP task id to be assigned |
| Admin / Support portal | ADM-085 | Create or edit a trainer plan on the trainer's behalf | ERP B21 (plan editing and editor attribution not built); contract OD-1 |
| Admin / Support portal | ADM-090 | Personal trainers screen: specification spike and trainer list | BA: screen 'Personal trainers' (existing agreed design) is not described in the two FRDs; ERP: no list of trainers, availability or trial booking endpoint (only per-patient trainer_options); OD-10 spe |
| Admin / Support portal | ADM-091 | Activity alerts for Admin: ending soon, finished, inactivity and audit view | OD-9 (owner of scheduled pushes and alerts); ERP B19 to B28; wellbeing/flag endpoints C23/C26/C27 not built |
| Admin / Support portal | ADM-101 | Admin issuing prescriptions (decision and gating) | BA decision plus ERP: prescription.issue is held by the Endocrinologist only; prescriptions.issue refuses non-doctors (403 FORBIDDEN). No ERP task id yet. |
| Admin / Support portal | ADM-104 | Medicines events: staff notifications and audit expectations | ERP: notification event types for 'Prescription issued' and 'Medicine stopped' (PENDING.md section 1, notification feed titles; no ERP task id yet) |
| Admin / Support portal | ADM-120 | Records notifications and audit expectations | ERP: notification event for 'patient uploaded a document' and confirmation of audit coverage (PENDING.md section 1; C29 for move/remove) |
| Admin / Support portal | ADM-121 | Patient-deleted uploads: archived copy and history | ERP C29 (records lifecycle) and the patient app delete flow; no ERP task id for the archived copy |
| Admin / Support portal | ADM-139 | Food notifications, no-log alert and audit expectations | ERP: notification event for 'patient has not logged food for 3 days' and nutrition audit events (C15 to C22; PENDING.md section 1; no task id yet) |
