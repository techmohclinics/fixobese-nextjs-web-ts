# END-017 — Prescription validations and exact error messages

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | Clinical sign-off on proposed wording for messages the FRD does not quote |
| Depends on | END-014, END-015, END-016, END-023 |
| FRD reference | Endocrinologist.txt 6.2, 6.3, 6.5 (Validations); DEVELOPMENT_PLAN 6 |

**Progress (2026-12-15)** — Partly built: the ERP is the authority; its field messages (`lines.<i>.<field>` or `rows.<i>.<field>`) are shown on the matching row with a "{count} problems to fix" line, and entered values are kept. The form only checks the start date range, the 200-character instruction limit and the 1,000-character note. **Not built:** client-side copies of the ERP rules (duplicate medicine, Start for an ongoing medicine, and so on; the ERP answers them), focus on the first invalid field, aria-live summary, stale-course refresh of the Current lines after a conflict (the ERP has no such code in its guide). Tests: `src/components/prescribe/__tests__/prescribe-screen.test.tsx`, `src/lib/prescribing/calc.test.ts`, `src/lib/prescribing/prescribing-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — One validator module (client for UX, mirrored server-side as the authority) that enforces every prescription rule and maps each failure to a label key. Rules use the freshly loaded dose history; the server re-validates inside the issue transaction because history can change while the form is open.

**Scope** — In: validator, error placement (inline per row/field plus a summary), focus management, server error-code mapping, stale-history handling. Out: the issue transaction (END-019).

**Acceptance criteria**
- AC-1 Given a row without Medication, Dosage or Duration, When Issue is pressed, Then 'Each row needs a medication, dosage and duration' is shown (FRD text, no final period), the offending cells are marked invalid and nothing is sent.
- AC-2 Given no patient, Then 'A patient must be selected.'
- AC-3 Given the same medicine on two rows, Then both rows show '{medicine} appears on more than one row.' (proposed wording; the FRD states the rule only: "The same medicine cannot appear on two rows of one prescription.").
- AC-4 Given a row with Change = Start for a medicine that is already ongoing, Then 'Semaglutide is already ongoing — use Maintain, Step-up or Step-down' is shown on that row.
- AC-5 Given Step-up, Maintain or Step-down for a medicine with no ongoing course (for example Tirzepatide), Then 'Tirzepatide has no ongoing course — use Start' is shown.
- AC-6 Given Stop for a medicine with no ongoing course, Then 'Stop needs an ongoing course of {medicine}.' (proposed); given Stop with no Reason, Then 'Choose a reason for stopping {medicine}.' (proposed).
- AC-7 Given an inactive medication on a row (deactivated after selection or injected by replay), Then 'Medication {medicine} is inactive and can't be prescribed.' (proposed) and the server rejects the issue with the same code.
- AC-8 Given a weekly Dosage without a weekly day, or any row without When to take or Change, Then the field-level errors from END-014/END-015 appear; Instructions over 200 characters is an error; Start date outside the range is an error (END-016).
- AC-9 Given several rows are invalid, Then every error appears at once, the first invalid field receives focus and a summary announces '{count} problems to fix' (proposed) to screen readers.
- AC-10 Given the validator passes on the client but the server answers with a stale-course conflict (another prescription changed the medicine meanwhile), Then the UI refreshes the Current lines, keeps all entered values, and shows 'This patient's medicines changed while you were prescribing. Check the Current lines and issue again.' (proposed).
- AC-11 Given a validation failure from the server for a code the client does not know, Then the generic ERR_* validation message shows (raw backend text never shown).
- AC-12 Given one invalid row, Then the valid rows are not discarded and no partial prescription is created (all-or-nothing).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server re-validation)  [ ] Audit (denied/invalid issue attempts logged server-side where supported, no clinical text)  [ ] Notifications (n/a)  [ ] API adapter (error-code map)  [ ] Accessibility (error summary, aria-live)  [ ] Responsive  [ ] Tests written  [ ] Docs (rule table)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_ROW_INCOMPLETE_ERROR | Each row needs a medication, dosage and duration | Row/summary error (FRD) |
| ENDO_PRESCRIBE_DUPLICATE_MEDICINE_ERROR | {medicine} appears on more than one row. | Row error (proposed) |
| ENDO_PRESCRIBE_START_ON_ONGOING_ERROR | {medicine} is already ongoing — use Maintain, Step-up or Step-down | Row error (FRD) |
| ENDO_PRESCRIBE_NO_ONGOING_ERROR | {medicine} has no ongoing course — use Start | Row error (FRD) |
| ENDO_PRESCRIBE_STOP_NO_ONGOING_ERROR | Stop needs an ongoing course of {medicine}. | Row error (proposed) |
| ENDO_PRESCRIBE_STOP_REASON_REQUIRED_ERROR | Choose a reason for stopping {medicine}. | Row error (proposed) |
| ENDO_PRESCRIBE_INACTIVE_MEDICINE_ERROR | Medication {medicine} is inactive and can't be prescribed. | Row error (proposed) |
| ENDO_PRESCRIBE_CHANGE_REQUIRED_ERROR | Choose a change type for {medicine}. | Row error (proposed) |
| ENDO_PRESCRIBE_STALE_ERROR | This patient's medicines changed while you were prescribing. Check the Current lines and issue again. | Banner (proposed) |
| ENDO_PRESCRIBE_ERROR_SUMMARY | {count} problems to fix | Summary, aria-live (proposed) |
| existing | ENDO_PRESCRIBE_PATIENT_REQUIRED_ERROR, ENDO_PRESCRIBE_START_DATE_*_ERROR, ERR_* | Shared |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-017-01 | Component | P0 | Row with Medication only | Issue | 'Each row needs a medication, dosage and duration'; no request | AC-1 |
| TC-END-017-02 | Component | P0 | No patient | Issue | 'A patient must be selected.' | AC-2 |
| TC-END-017-03 | Unit | P0 | Rows Metformin + Metformin | Validate | Both rows flagged duplicate | AC-3 |
| TC-END-017-04 | Unit | P0 | Semaglutide ongoing; row Start | Validate | 'Semaglutide is already ongoing — use Maintain, Step-up or Step-down' | AC-4 |
| TC-END-017-05 | Unit | P0 | No Tirzepatide history; row Step-up (and Maintain, Step-down) | Validate | 'Tirzepatide has no ongoing course — use Start' for all three | AC-5 |
| TC-END-017-06 | Unit | P0 | Stop without ongoing / Stop ongoing without reason | Validate | Respective messages | AC-6 |
| TC-END-017-07 | API | P0 | Orlistat Inactive; replay API call | Issue | Rejected, code INACTIVE_MEDICINE, UI shows message; no prescription | AC-7 |
| TC-END-017-08 | Unit | P1 | Weekly dosage without day; Instructions 201 chars; Start 2027-02-08 on 2026-12-08 | Validate | Three field errors | AC-8 |
| TC-END-017-09 | Component | P1 | 3 invalid rows | Issue | All errors visible; focus on first; summary '3 problems to fix' announced | AC-9 |
| TC-END-017-10 | API | P0 | Tab A and B open; B issues Start for Semaglutide; A then issues Start | A submits | Server stale conflict; A refreshes Current lines; inputs kept; banner shown | AC-10 |
| TC-END-017-11 | API | P1 | Server returns unknown code VALIDATION_X | Issue | Generic ERR validation message | AC-11 |
| TC-END-017-12 | API | P0 | 2 valid + 1 invalid row via replay | Issue | Whole request rejected; no RX number consumed, no steps | AC-12 |
| TC-END-017-13 | Unit | P1 | Medicine with Finished history | Row Start | Allowed (not ongoing) | AC-4 |
| TC-END-017-LBL | Component | P1 | Labels | Label check | Pass | all |

## Progress notes (2026-12-21)
- Built `src/lib/prescribing/validate.ts` (one validator, used before sending; the ERP still checks again): row incomplete (FRD text, on the first empty cell), same medicine twice (both rows), Start for an ongoing medicine, Step-up/Maintain/Step-down without an ongoing course, Stop without an ongoing course, Stop without a reason (or without the words for Other), a medicine no longer on the active list, a weekly dosage without a weekly day, no When to take, no Change. A finished course is not ongoing, so Start is allowed.
- On Issue: every error is shown at once on its row, the first invalid field takes focus (also after the ERP's own field errors), and the "{count} problems to fix" line is an alert. Nothing is sent while a local error stands.
- Eight new labels use the proposed wording from this task (FRD wording where the FRD gives it). Clinical sign-off on the proposed wording is still needed; changing it is a catalogue edit only. One extra label, `ENDO_PRESCRIBE_FIELD_REQUIRED` ("Choose a value."), covers the weekly day and When to take, which the task does not word.
- Not built: AC-10 (stale-course refresh). The ERP guide has no stale-course code, so there is nothing to react to; the form shows whatever the ERP answers. AC-11 works through the shared error mapping (raw ERP text is never shown).
- Tests: `src/lib/prescribing/validate.test.ts` (TC-END-017-01, 03 to 08, 13, LBL) and TC-END-017-01, 04, 09 in the screen test.

## Completed (2026-12-23)
- AC-10 (stale course): the ERP has no separate stale code, but it checks the same rules again when issuing. If our form passed and the ERP then answers with a `change_type` error ("already ongoing" / "no ongoing course"), the medicines changed since the page loaded. The screen reloads the Current lines, keeps every entry, shows the ERP's row message and the banner "This patient's medicines changed while you were prescribing. Check the Current lines and issue again." (TC-END-017-10).
- Still open (not code): clinical sign-off on the proposed wording (a catalogue edit if it changes). Not checked in a browser or against the real ERP.

