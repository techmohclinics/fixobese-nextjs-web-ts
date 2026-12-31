# END-013 — Prescribe screen shell and patient selection

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | END-001, END-009, FND-013, FND-017 |
| FRD reference | Endocrinologist.txt 6, 6.1 |

**Progress (2026-12-15)** — Built: `/prescribe` (optional `?patient=`), patient search (name or FXO id, "No patients match."), preselect and "← Patient Details", change-patient confirmation, not-found for an unknown or out-of-scope patient, a notice when the account cannot prescribe (`can_prescribe`). The form state lives in memory only. **Differences:** search is a text box with a result list, not a full combobox; no discard confirmation on "← Patient Details" yet (AC-4); the picker and link are disabled while issuing only for the form fields, the link is not yet disabled; no 30-minute discard test beyond the shell's idle handling. Tests: `src/components/prescribe/__tests__/prescribe-screen.test.tsx`, `src/lib/prescribing/calc.test.ts`, `src/lib/prescribing/prescribing-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — The Prescribe & Titrate page: title, subtitle, patient selector, '← Patient Details', and the container that holds the form sections built by END-014..END-019 plus the history of END-022. Reached from Clinical -> Prescribe & titrate (no patient) or from Patient Details with the patient pre-selected. The form state (rows, start date, note, attachment) lives here and is discarded on timeout or patient change.

**Scope** — In: route, page layout, patient dropdown (scoped), preselect from route, back link, subtitle, form state container, discard handling. Out: rows, validations, issue, history.

**Acceptance criteria**
- AC-1 Given the Endocrinologist opens Clinical -> Prescribe & titrate, Then the page shows title 'Prescribe & Titrate', breadcrumb 'Clinical / Prescribe', an empty Patient dropdown and the form disabled until a patient is chosen.
- AC-2 Given the dropdown, Then it lists only patients of the Endocrinologist's assigned clinics (name and FXO-NNNN), is searchable by name or ID, and shows 'No patients match.' when the search finds none.
- AC-3 Given the page is opened from Patient Details for 'Anita Shah (FXO-0012)', Then that patient is pre-selected, the subtitle reads 'Anita Shah · pick everything from the master lists; the patient sees it in the app Prescriptions Medicines, Dose history and Records → Prescriptions)' (FRD text, including its unbalanced parenthesis, until BA corrects it) and '← Patient Details' is shown.
- AC-4 Given '← Patient Details' is pressed, Then the user returns to that patient's details; if the form has entered data a discard confirmation appears first (FND-013).
- AC-5 Given no patient is selected, When the user tries to proceed (focus a row or press Issue), Then 'A patient must be selected.' shows on the Patient field.
- AC-6 Given rows contain data, When the user selects a different patient, Then a confirmation 'Change patient? Rows entered for {patient} will be cleared.' appears; confirm clears rows, start date resets to today, note and attachment are removed; cancel keeps everything.
- AC-7 Given a patient id in the URL outside the clinic scope or unknown, Then the page shows the not-found state (same response for both) and loads no clinical data.
- AC-8 Given 30 minutes of inactivity, Then the session ends and unsaved form data is discarded (FND-011); no draft is persisted client-side (sessionStorage/localStorage must not hold clinical form data).
- AC-9 Given Issue is in flight (END-019), Then the patient selector and '← Patient Details' are disabled to avoid navigation during the transaction.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (clinic-scoped patient list, server check on every request)  [ ] Audit (n/a; issue audited in END-019)  [ ] Notifications (n/a)  [ ] API adapter (patients list for selector)  [ ] Accessibility (combobox pattern, labelled)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_TITLE | Prescribe & Titrate | Page title |
| ENDO_PRESCRIBE_SUBTITLE | {patient} · pick everything from the master lists; the patient sees it in the app Prescriptions Medicines, Dose history and Records → Prescriptions) | Subtitle (FRD wording) |
| ENDO_PRESCRIBE_SUBTITLE_NO_PATIENT | Select a patient · pick everything from the master lists | Subtitle before selection (proposed) |
| ENDO_PRESCRIBE_PATIENT_LABEL | Patient | Field |
| ENDO_PRESCRIBE_PATIENT_PLACEHOLDER | Select a patient | Placeholder (proposed) |
| ENDO_PRESCRIBE_PATIENT_NO_MATCH | No patients match. | Dropdown empty (proposed) |
| ENDO_PRESCRIBE_PATIENT_REQUIRED_ERROR | A patient must be selected. | Validation |
| ENDO_PRESCRIBE_BACK_BUTTON | ← Patient Details | Back link |
| ENDO_PRESCRIBE_CHANGE_PATIENT_CONFIRM | Change patient? Rows entered for {patient} will be cleared. | Confirm (proposed) |
| existing | FND discard confirmation keys, ERR_NOT_FOUND, ERR_FORBIDDEN | Shared |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-013-01 | Component | P1 | Sidebar entry | Open Prescribe | Title, breadcrumb 'Clinical / Prescribe', empty patient field, form disabled | AC-1 |
| TC-END-013-02 | Authz | P0 | Clinic A: 3 patients; Clinic B: 2 | Open dropdown | Exactly 3 listed; search 'zzz' shows 'No patients match.' | AC-2 |
| TC-END-013-03 | E2E | P0 | FXO-0012 details | Click 'Prescribe & Titrate' | Pre-selected; subtitle exact text; back link present | AC-3 |
| TC-END-013-04 | Component | P1 | Row typed | Click '← Patient Details' | Discard confirm; Leave returns to details; Stay keeps form | AC-4 |
| TC-END-013-05 | Component | P0 | No patient | Press Issue | 'A patient must be selected.' | AC-5 |
| TC-END-013-06 | Component | P1 | 2 rows entered | Pick other patient; Cancel; then Confirm | Cancel keeps; confirm clears rows, start date today, no attachment | AC-6 |
| TC-END-013-07 | Authz | P0 | Other-clinic id and unknown id | Open /prescribe?patient=… | Same not-found state; no clinical requests | AC-7 |
| TC-END-013-08 | E2E | P1 | Fake clock +30 min | Idle | Signed out; reload shows empty form; storage holds no form data | AC-8 |
| TC-END-013-09 | Component | P2 | Issue pending | Inspect selector/back | Disabled | AC-9 |
| TC-END-013-10 | A11y | P2 | Page | Keyboard | Combobox operable; label association; focus order | AC-2 |
| TC-END-013-LBL | Component | P1 | Labels | Label check | Pass | all |

## Progress notes (2026-12-21)
- AC-4: "← Patient Details" and every other in-app link now ask before leaving when rows, a note or an attachment were entered (the shared unsaved-changes dialog; Stay keeps the form, Discard leaves). Nothing is asked when the form is empty.
- AC-9: the back link is disabled (aria-disabled, no pointer events, out of the tab order) while the prescription is being issued.
- AC-8: a test proves nothing typed is kept in localStorage or sessionStorage. The 30-minute session end itself belongs to FND-011 (OD-7) and is not built here.
- Still different from the task: the picker is a search box with a result list, not a full combobox (TC-END-013-10 keyboard check not done); no breadcrumb (AC-1); the form is hidden, not disabled, until a patient is chosen.
- Tests: TC-END-013-04, 08, 09 in `src/components/prescribe/__tests__/prescribe-screen.test.tsx`.

## Completed (2026-12-23)
- AC-1: the breadcrumb "Clinical / Prescribe & titrate" comes from the portal top bar, so the page does not repeat it.
- TC-END-013-10: the patient picker is now an ARIA combobox (`role="combobox"`, listbox of options, ArrowUp/ArrowDown, Enter to choose, Escape to clear, `aria-expanded`, `aria-activedescendant`).
- Still different from the task: the form is hidden, not shown disabled, until a patient is chosen (the subtitle and picker explain what to do). Not checked in a browser or against the real ERP.

