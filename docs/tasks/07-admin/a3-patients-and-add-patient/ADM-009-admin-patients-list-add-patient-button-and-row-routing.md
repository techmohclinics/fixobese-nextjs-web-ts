# ADM-009 — Admin Patients list: Add patient button and row routing

| Field | Value |
| ----- | ----- |
| Epic | A3 Patients list extras and Add patient |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-001, SHR-002, SHR-011, ADM-005, ADM-011, ADM-020 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 2 Patients List - Onboarding (2.1, 2.2) |

**Progress (2026-12-15)** — Built on the shared list, so the Endocrinologist and Dietitian lists are unchanged. `PatientList` takes two optional props: `addHref` (the "+ Add patient" button is drawn only when it is given; the page passes `/patients/new` when the person holds `patient.create`) and `pendingBase` (the page passes `/onboarding` when the person holds the admin role; a patient whose onboarding is not complete then opens `/onboarding/{id}`, a complete one opens Patient details). The list refetches when the page is shown again after 30 s or more hidden. Differences from the task: (1) `portal.patient.patients` takes no `clinic` argument (scope is the server's), so the clinic selector does not filter this list; (2) the generic error with retry is the existing list error state (the Add button sits in the header, outside it), so `ADMIN_PATIENTS_LOAD_ERROR` was not added; (3) the targets are not built yet: `/patients/new` (ADM-011) currently falls on the patient-not-found state, and `/onboarding/{id}` (ADM-020) is not in any menu so it is not found. Both need their screens before this goes live. The Flag column keeps showing the dash (ERP sends no flags). Tests: TC-ADM-009-01/02/03/05/06/07 in `src/components/patient/__tests__/patient-list.test.tsx`. Not checked in a browser (no Admin test account).

**ERP guide v2 (2026-12-15)** — `flag` in the patients list is now `{reasons, since}` (shown in the Flag column), and a new onboarding status `Skipped by patient` counts as pending (opens the assessment record like the other pending statuses).

**Description** — The Patients list for Admin / Support and Super-admin is the shared list SHR-001 (columns Full Name, Onboarding, Score, Status, Next Visit, Flag; chips All, Onboarding pending, Onboarding complete, Active, Inactive, Flagged; search 'ID or full name'; empty text 'No patients match these filters.'; subtitle with 'N patients still pending.'). This task adds only what is admin-specific: the '+ Add patient' button, the row routing rule, scope wording and freshness. Row click: a patient whose onboarding is pending (`onboarding.status` Awaiting patient or Pending clinic) opens straight into the Onboarding assessment record (ADM-020); any other patient opens Patient details (SHR-002). Scope is enforced by `portal.patient.patients`: Admin gets patients of the linked clinics, Super-admin all; 'Patients who signed up in the app appear in the list immediately' means the list refetches on mount and when the page regains focus (no stale cache). Where FRD and ERP differ: the ERP `flagged` chip is always empty and `flag` is always null until ERP C23/C26/C27, so the Flag column shows '—'. The 'Flagged' chip stays visible as in the FRD (Open question: hide until flags exist?). Page size follows the ERP enum 20/100/500/2500.

**Scope** — In: '+ Add patient' button (capability `patient.create`), pending-row routing, refetch on focus, subtitle variant for admin scope, wiring of the clinic context filter (ADM-006). Out: The list component, columns, chips and pager (SHR-001), set-active action (ADM-010).

**Acceptance criteria**
- AC-1 Given a user holding `patient.create`, When the Patients page renders, Then a '+ Add patient' button is drawn that opens ADM-011; without `patient.create` it is not drawn (existing SHR-001 never renders it).
- AC-2 Given a row whose onboarding status is 'Awaiting patient' or 'Pending clinic', When the name is clicked, Then the Onboarding assessment record (ADM-020) opens for that patient.
- AC-3 Given a row whose onboarding status is 'Onboarding complete', When the name is clicked, Then Patient details (SHR-002) opens.
- AC-4 Given an Admin of clinic A, When the list loads, Then only patients returned by the server for clinic A (linked clinics) are shown; a Super-admin sees all clinics.
- AC-5 Given the page regains focus after 30 s or more, When it becomes visible, Then the list refetches so a patient who just signed up in the app appears at the top (list is sorted last-modified first).
- AC-6 Given the list request fails, When the page renders, Then a generic error with retry is shown (never the raw message) and the '+ Add patient' button stays usable.
- AC-7 Given the ERP returns `flag: null` for all rows, When the Flag column renders, Then each cell shows '—' (existing: PATIENT_VALUE_NONE_LABEL).

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [ ] Audit  [ ] Notifications  [x] API adapter  [ ] Accessibility  [ ] Responsive  [x] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PATIENTS_ADD_BUTTON | + Add patient | Page header button |
| ADMIN_PATIENTS_LOAD_ERROR | We could not load patients. | Error state |
| existing: PATIENT_LIST_* | all list keys from SHR-001 | Columns, chips, empty, footer |
| existing: PATIENT_ONBOARDING_*_BADGE | badges from SHR-013 | Onboarding column |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-009-01 | Authz | P0 | User with patient.create / without | Open /patients | Button present / absent; POST create without capability is 403 | AC-1 |
| TC-ADM-009-02 | E2E | P0 | Patient with Pending clinic · 6–7 | Click row | Assessment record opens | AC-2 |
| TC-ADM-009-03 | E2E | P1 | Patient with Onboarding complete | Click row | Patient details opens | AC-3 |
| TC-ADM-009-04 | Authz | P0 | Admin of clinic A | Load list | Only clinic A patients (server scope) | AC-4 |
| TC-ADM-009-05 | Component | P2 | Fake timers + visibilitychange | Hide 40 s then show | Refetch; new patient on top | AC-5 |
| TC-ADM-009-06 | Component | P1 | Endpoint 500 | Load | Generic error + retry; Add button works | AC-6 |
| TC-ADM-009-07 | Component | P2 | All flag null | Load | '—' in Flag cells | AC-7 |
| TC-ADM-009-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
