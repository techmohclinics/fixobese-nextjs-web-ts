# ADM-018 — Assessment card admin actions: open and edit all 7 steps, re-take

| Field | Value |
| ----- | ----- |
| Epic | A4 Patient details: admin cards and actions |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | Trigger re-take needs ERP B35 (OASIS re-take and score over time; 'only if time allows'); the button stays hidden until then |
| Depends on | SHR-004, ADM-005, ADM-020 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 4.2 Onboarding Assessment Card |

**Description** — SHR-004 draws the shared read-only OASIS card (status, score, bands, domain bars, score over time). For Admin and Super-admin this task adds: the card title 'Onboarding assessment (OASIS · 7 steps)' (SHR-004 uses 'Onboarding assessment (OASIS)'; the FRD title wins for the Admin portal, Open question: should it be the same for every role?), the note 'Steps 1–5 are filled by the patient in the app and they can update them any time. Steps 6–7 (body composition, labs) are entered by the clinic. Admin and super-admin can edit all 7.', the 'Open & edit all 7 steps' button (capability `assessment.edit`) to the record (ADM-020), and the existing 'Trigger re-take' button. The ERP has no re-take trigger yet (B35), so the button is not drawn until the ERP exposes it; the FRD line 'Next mandatory re-take: DD MMM' is shown only when the server provides a date. Consultants (Endocrinologist, Dietitian, Personal trainer) keep the read-only card from SHR-004 with no edit button.

**Scope** — In: title/note override, edit button, re-take button with feature flag, capability gating. Out: The card itself (SHR-004) and the record (ADM-020).

**Acceptance criteria**
- AC-1 Given a user with `assessment.edit`, When the card renders, Then the title reads 'Onboarding assessment (OASIS · 7 steps)' and the note equals the FRD text.
- AC-2 Given the user presses 'Open & edit all 7 steps', When activated, Then the assessment record (ADM-020) opens on tab 1.
- AC-3 Given a user without `assessment.edit` (Endocrinologist, Dietitian, Personal trainer, or Counsellor without it), When the card renders, Then no 'Open & edit all 7 steps' and no 'Trigger re-take' button is drawn.
- AC-4 Given the ERP exposes no re-take endpoint, When the card renders, Then 'Trigger re-take' is not drawn and no request is made.
- AC-5 Given the ERP later exposes the re-take trigger (B35), When the user presses 'Trigger re-take', Then a confirmation dialog is shown and the success state appears only after the server confirms.
- AC-6 Given the patient is out of scope, When the card is requested, Then the same generic state as an unknown patient appears.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_CARD_TITLE | Onboarding assessment (OASIS · 7 steps) | Card title (admin) |
| ADMIN_OASIS_CARD_NOTE | Steps 1–5 are filled by the patient in the app and they can update them any time. Steps 6–7 (body composition, labs) are entered by the clinic. Admin and super-admin can edit all 7. | Card note (admin) |
| ADMIN_OASIS_OPEN_EDIT_BUTTON | Open & edit all 7 steps | Card button |
| ADMIN_OASIS_RETAKE_BUTTON | Trigger re-take | Card button (when ERP supports) |
| ADMIN_OASIS_RETAKE_CONFIRM_TITLE | Trigger a re-take for {patient}? | Dialog |
| existing: PATIENT_OASIS_* | from SHR-004 | Score, domains, dates |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-018-01 | Component | P1 | assessment.edit | Render card | FRD title and note | AC-1 |
| TC-ADM-018-02 | E2E | P1 | Card visible | Click edit button | Record opens at tab 1 | AC-2 |
| TC-ADM-018-03 | Authz | P0 | Dietitian / user without assessment.edit | Render card | No edit/re-take button | AC-3 |
| TC-ADM-018-04 | Component | P2 | No re-take capability flag | Render | Button absent; no request | AC-4 |
| TC-ADM-018-05 | API | P2 | Flag on, mock endpoint | Press Trigger re-take; confirm | Success only after server | AC-5 |
| TC-ADM-018-06 | Authz | P0 | Other-clinic patient | Open | Generic state | AC-6 |
| TC-ADM-018-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — With `assessment.edit` the card (SHR-004) gets the FRD title 'Onboarding assessment (OASIS · 7 steps)', the FRD note and 'Open & edit all 7 steps', which opens `/onboarding/<id>` (tab 1). Without it the card is unchanged and has no button. 'Trigger re-take' is not drawn and no request is made: the ERP has no re-take trigger (AC-4); AC-5 waits for B35. The next re-take date still shows only when the ERP gives one. Not checked in a browser.

## Update (2026-12-30, re-take)
- Trigger re-take on the assessment card (`assessment.request_retake`, route `/api/patients/[id]/assessment/retake`): hidden until submitted, "Re-take requested by <name> · date" afterwards, the overview's `retake_requested_at` shows an open request. Tests TC-ADM-018-10, 11. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
