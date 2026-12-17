# ADM-103 — Medicines tab authorization and scope test suite

| Field | Value |
| ----- | ----- |
| Epic | Patient medicines (Admin view) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-100, ADM-102, SHR-012, FND-012 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 1.3, 2, 2.4 |

**Description** — Cross-role negative and positive tests for the Medicines tab and its data calls: Clinic Admin (linked clinics), Business Admin (all clinics), Dietitian (care team, view-only), Personal trainer (assigned patients, view-only), Counsellor and a user with no `prescription.view`. Complements SHR-012 (shared surface isolation) with the admin cases. The FRD table says Dietitian and Gym trainer see the tab view-only; the ERP guide gives them `prescription.view`, so this holds.

**Scope** — In: API and E2E tests, scope matrix, view-only checks, no data in responses for out-of-scope patients. Out: feature implementation.

**Acceptance criteria**
- AC-1 Given the matrix of roles in the description, When each calls medicines.summary, card, day and history for an in-scope patient, Then Clinic Admin, Business Admin, Dietitian and Personal trainer get 200 and a Counsellor without `prescription.view` gets 403 FORBIDDEN.
- AC-2 Given an out-of-scope patient id and an unknown id, Then every role gets the identical 403 OUT_OF_SCOPE body for all four medicines endpoints and for prescriptions.pdf.
- AC-3 Given Dietitian and Personal trainer, Then no Prescribe button exists because `can_prescribe` is false.
- AC-4 Given a Clinic Admin moved to another clinic during a session, When the page is refreshed, Then the previously visible patient is no longer reachable (scope is evaluated on every call).
- AC-5 Given a response for a role that lacks a card capability, Then cards that are `null` are not drawn (ERP rule) and no empty placeholder is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_MEDICINES_FORBIDDEN_TITLE | You don't have access to medicines for this patient. | Forbidden fallback (only when the server answers FORBIDDEN, not OUT_OF_SCOPE) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-103-01 | Authz | P0 | Seeded users per role and two clinics | Call the four medicines endpoints per role | Expected 200/403 as in the matrix | AC-1 |
| TC-ADM-103-02 | Authz | P0 | Seeded | Call with out-of-scope and unknown ids | Identical 403 OUT_OF_SCOPE bodies | AC-2 |
| TC-ADM-103-03 | E2E | P1 | Dietitian and trainer sessions | Open Medicines tab | No Prescribe | AC-3 |
| TC-ADM-103-04 | Authz | P1 | Admin session; clinic link removed | Reload the patient page | Not found state | AC-4 |
| TC-ADM-103-05 | Component | P2 | Overview with null cards | Render | Null cards absent | AC-5 |
| TC-ADM-103-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-17)** — Portal side done: `records-medicines-authz.test.ts` checks that a refused role gets 403 and a foreign or unknown patient gets the same 404 on the four medicines calls, with no ERP text (TC-ADM-103-01, 02, 04). Not covered here: the role matrix itself (which role gets 200 or 403) is the ERP's and needs a sandbox with seeded users (E2E, HRD-001); the Prescribe button (TC-ADM-103-03) and null cards (05) are covered by the medicines-tab and overview tests.
