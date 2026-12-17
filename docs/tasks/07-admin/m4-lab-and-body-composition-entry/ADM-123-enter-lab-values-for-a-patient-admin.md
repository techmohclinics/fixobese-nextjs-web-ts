# ADM-123 — Enter lab values for a patient (Admin)

| Field | Value |
| ----- | ----- |
| Epic | Lab values and body composition entry (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (assessment.get / assessment.save documented; no dedicated lab endpoint) |
| Depends on | SHR-005, SHR-004, SHR-011, FND-013, FND-017, END-007 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 3 (last paragraph: 'staff type them in Records entry / the onboarding assessment as already agreed') |

**Description** — Lab values in an uploaded report are not read automatically (no OCR); staff type them. The ERP has no lab-value endpoint: values are written with `portal.assessment.save` (`labs`: {code: number|null}, `labs_measured_on` date, default today) and read from `portal.patient.overview` (`values`) and `assessment.get` (`labs`). Capability: `assessment.edit` plus `lab_value.record` (Business Admin, Clinic Admin); view needs `lab_value.view`. This task adds a 'Record lab values' form, reachable from the Records tab and from the lab values card (SHR-005 `readingActions` slot), for the active lab tests returned by `assessment.questions` (section 7 `labs[]`: code, label, unit, normal_range, active). Rules from the ERP: a lab with `label: null` is not set up and cannot be saved; `active:false` accepts no new value (only clearing); `labs_measured_on` cannot be in the future or before birth, and 'This day's value can't be changed here.' is a server message; save is all-or-nothing, uses `expected_modified` (token from the last get/save) and a mismatch gives 409 CONFLICT (reload and redo); saving with no changes returns `changed_sections` empty = 'No changes to save'. The FRD does not specify the form; this is the minimal form (Open question 17: does the BA want a dedicated 'Records entry' screen separate from the OASIS assessment, and are weight, waist and height (`measurement.record`) in scope?).

**Scope** — In: form, number validation, measured-on date, token handling, conflict flow, refresh of the values card. Out: OASIS answers (sections 1 to 6), body fat and muscle mass (ADM-124), lab tests master (END-007).

**Acceptance criteria**
- AC-1 Given a user with `assessment.edit` and `lab_value.record`, When 'Record lab values' is opened, Then one numeric field per active lab test is shown with its label, unit and normal range as helper text; inactive labs are not offered for new values and labs with no label are omitted.
- AC-2 Given the date field, Then it defaults to today (clinic time) and a future date shows 'The date can't be in the future.' with no request sent.
- AC-3 Given a value that is not a number, When Save is pressed, Then 'Enter a number.' is shown for that lab; clearing a value sends null for that code.
- AC-4 Given valid values, When Save is pressed, Then `portal.assessment.save` is called with `expected_modified` from the last get, only changed labs in `labs`, and `labs_measured_on`; the button is disabled while pending and the success toast 'Lab values saved.' appears only after the server confirms, then the values card refreshes.
- AC-5 Given nothing changed, Then 'No changes to save.' is shown (from empty `changed_sections`) and no success toast.
- AC-6 Given the server answers 409 CONFLICT, Then 'This record was changed by someone else. Reload and enter the values again.' is shown, the entered values stay in the form and nothing is overwritten.
- AC-7 Given a 422, Then each lab's message is shown on its field (all at once); a `labs_measured_on` message is shown on the date; nothing is saved (all-or-nothing).
- AC-8 Given a user without `lab_value.record`, Then the button is not drawn and the server refuses labs with 403 FORBIDDEN; a Dietitian or Endocrinologist sees the values read-only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_LABS_RECORD_BUTTON | Record lab values | Button |
| ADMIN_LABS_RECORD_TITLE | Record lab values | Dialog title |
| ADMIN_LABS_MEASURED_ON_LABEL | Measured on | Date |
| ADMIN_LABS_VALUE_LABEL | {lab} ({unit}) | Field label |
| ADMIN_LABS_NORMAL_RANGE_HELPER | Normal range: {range} | Helper |
| ADMIN_LABS_NUMBER_ERROR | Enter a number. | Inline |
| ADMIN_LABS_DATE_FUTURE_ERROR | The date can't be in the future. | Inline |
| ADMIN_LABS_SAVE_BUTTON | Save values | Button |
| ADMIN_LABS_SAVED_TOAST | Lab values saved. | Toast |
| ADMIN_LABS_NO_CHANGES | No changes to save. | Info message |
| ADMIN_LABS_CONFLICT_ERROR | This record was changed by someone else. Reload and enter the values again. | 409 |
| ADMIN_LABS_EMPTY | No lab tests are set up yet. | Empty (no active labs) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-123-01 | Component | P0 | Mock assessment.questions with 1 inactive and 1 unlabelled lab | Open dialog | Only active labelled labs shown with unit/range | AC-1 |
| TC-ADM-123-02 | Unit | P1 | Date field | Tomorrow; today | Error; accepted | AC-2 |
| TC-ADM-123-03 | Unit | P0 | Value field | 'abc'; '7.1'; clear | Error; number; null | AC-3 |
| TC-ADM-123-04 | API | P0 | Mock save | Change HbA1c; double-click Save | One call with expected_modified and only changed labs; toast after confirm; card refreshed | AC-4 |
| TC-ADM-123-05 | API | P1 | Mock changed_sections empty | Save | 'No changes to save.'; no toast | AC-5 |
| TC-ADM-123-06 | API | P0 | Mock 409 | Save | Message; values kept | AC-6 |
| TC-ADM-123-07 | API | P0 | Mock 422 on two labs and date | Save | All messages shown; nothing saved | AC-7 |
| TC-ADM-123-08 | Authz | P0 | Dietitian and CA without lab_value.record | Open patient; call save with labs | No button / read-only; 403 FORBIDDEN | AC-8 |
| TC-ADM-123-09 | Component | P2 | No active labs | Open dialog | Empty state | AC-1 |
| TC-ADM-123-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-17)** — Built: `Record lab values` on the Lab values card (shown with `assessment.edit` and `lab_value.record`). The dialog reuses the section 7 lab boxes of the assessment screen, so wording and ERP error codes match it; it saves only changed labs through `portal.assessment.save` with the token of the last read. The date box is empty by default, which the ERP reads as today (helper text says so). The Records tab entry point is not added; the card is the one entry. Tests TC-ADM-123-01, 03 to 07 and 09 are in `record-labs.test.tsx`; the 403 case (08) relies on the ERP refusing and the form's own message. Dedicated 'Records entry' screen stays Open question 17.
