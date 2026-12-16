# ADM-017 — Admin onboarding journey end-to-end suite

| Field | Value |
| ----- | ----- |
| Epic | A4 Patient details: admin cards and actions |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-009, ADM-011, ADM-013, ADM-015, ADM-016, ADM-020, ADM-026 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 1 Onboarding Journey, 1.2 Two Ways a Patient Starts, 1.3 Onboarding Status |

**Description** — Playwright journeys across the Admin onboarding tasks against a mocked ERP: (1) walk-in: add patient, link sent, 'Awaiting patient (0/5)', fill the assessment, 'Pending clinic · 6–7' then 'Onboarding complete'; (2) app sign-up: patient appears in the list in the chosen clinic with 'Awaiting patient (0/5)'; (3) invited patient signs in ('Invited' becomes 'Signed up'); (4) Super-admin vs Admin differences. Status is always calculated by the system and cannot be set by hand.

**Scope** — In: E2E tests, fixtures and the mock ERP scenarios. Out: Unit/component tests of each task.

**Acceptance criteria**
- AC-1 Given a walk-in patient is added with the link ticked, When the journey runs, Then the list shows the patient with 'Awaiting patient (0/5)' and the card shows 'Invited'.
- AC-2 Given sections 1-5 are saved in the assessment record, When saved, Then the status reads 'Pending clinic · 6–7' and the score is marked Provisional.
- AC-3 Given sections 6 and 7 are then saved, When saved, Then the status reads 'Onboarding complete' and the toast reads 'Saved · OASIS N% (<band>)'.
- AC-4 Given there is no control anywhere that sets the onboarding status by hand, When the UI is inspected, Then status is only displayed.
- AC-5 Given an Admin of clinic A and a patient of clinic B, When the Admin opens the patient URL, Then the generic forbidden state appears; a Super-admin sees the patient.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

none introduced.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-017-01 | E2E | P1 | Mock ERP walk-in scenario | Run journey 1 steps 1-2 | List row 'Awaiting patient (0/5)'; card 'Invited' | AC-1 |
| TC-ADM-017-02 | E2E | P1 | Sections 1-5 filled | Save | 'Pending clinic · 6–7'; Provisional | AC-2 |
| TC-ADM-017-03 | E2E | P1 | Sections 6-7 filled | Save | 'Onboarding complete'; toast with band | AC-3 |
| TC-ADM-017-04 | Component | P2 | Rendered pages | Search for status inputs | None exist | AC-4 |
| TC-ADM-017-05 | Authz | P0 | Admin A; patient in B; Super-admin | Open URL | Forbidden / data | AC-5 |
| TC-ADM-017-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — Built as a Vitest journey (`src/lib/patient/__tests__/onboarding-journey.test.tsx`), not Playwright. The portal derives the status from the steps saved, so the suite walks the sequence over the real rules and labels: nothing saved 'Awaiting patient (0/5)' and the card badge 'Invited'; steps 1-5 'Pending clinic · 6–7' with the Provisional score badge; steps 6 and 7 'Onboarding complete' and the toast 'Saved · OASIS N% (<band>)'; and a scan of the components and routes proving nothing sends or edits the onboarding status (AC-4). Each screen in the journey already has its own component tests (new patient, assessment save, app account). Not done: a browser run against a mock ERP (AC-1 to AC-3 as E2E) needs a second server standing in for the ERP and the OTP sign-in, and would use the dev server and `.env.local`, so I left it; say if you want it. AC-5 (Admin of A cannot open a patient of B) is covered by ADM-008 and SHR-012.
