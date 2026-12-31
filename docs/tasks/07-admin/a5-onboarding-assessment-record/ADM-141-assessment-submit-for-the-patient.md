# ADM-141 — Assessment: Submit for the patient

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-020, ADM-026 |
| FRD reference | ERP guide v2 `portal.assessment.submit` (no FRD line) |

**Description** — "Submit for the patient": staff submit an assessment the patient has not submitted (status Awaiting patient or Skipped by patient), with at least 3 of sections 1-5 answered. It writes no answer: changes are saved first and the token from that save is sent. The ERP refuses a second submit and a stale token.

**Acceptance criteria**
- AC-1 Given `assessment.edit` and an unsubmitted assessment, When the record opens, Then 'Submit for the patient' is shown; it is hidden without `assessment.edit` and once submitted.
- AC-2 Given unsaved changes, Then the button is disabled (save first).
- AC-3 Given the button is pressed, Then a confirmation dialog names the patient; nothing is sent until the user confirms.
- AC-4 Given the user confirms, Then one request goes with `expected_modified` and an Idempotency-Key kept across network retries; success shows 'Assessment submitted' and the record is read again.
- AC-5 Given 409 CONFLICT, Then the reload dialog of ADM-026 opens. Given fewer than 3 sections, Then 'Answer at least 3 of the 5 patient sections before submitting.' shows in the dialog. Given already submitted, Then the record is read again.

**Test cases**: TC-ADM-026-09 to TC-ADM-026-13 (component and route).

**Progress notes (2026-12-15)** — Built: route `POST /api/patients/[id]/assessment/submit`, button and confirm dialog in the record screen, labels `ADMIN_OASIS_SUBMIT_*`. Tests are numbered TC-ADM-026-09..13 because the test-name rule has no ADM-141 cases yet. Side effects (score, push, audit) are the ERP's. Not checked in a browser.
