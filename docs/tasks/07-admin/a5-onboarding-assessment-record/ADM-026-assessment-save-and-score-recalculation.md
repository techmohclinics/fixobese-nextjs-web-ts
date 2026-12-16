# ADM-026 — Assessment save and score recalculation

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (patient push and measurement-history effects are server-side and unconfirmed, Open question 1 and 2) |
| Depends on | ADM-020, ADM-021, ADM-022, ADM-023, ADM-024, FND-017, SHR-007 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 5.10 Save & Recalculation; ERP guide portal.assessment.save |

**ERP guide v2 (2026-12-15)** — Save no longer submits (`portal.assessment.submit` does), and an answer to a skipped question ends that skip; see ADM-020 for the full list of changes.

**Description** — Save button of the record. Sends only the changed answers to `portal.assessment.save` with `expected_modified` (token from the last get/save), `answers`, `labs`, `labs_measured_on`, `sex`. The server saves all-or-nothing, marks each changed section 'Updated by clinic' with the staff name and date, recalculates the score and returns the full record plus `changed_sections`. Toast 'Saved · OASIS N% (<band>)' when the score exists; 'No changes to save' when `changed_sections` is empty. 409 CONFLICT (token mismatch, wins over field errors): the user is told the record changed and must reload; the form does not silently overwrite. 422 VALIDATION_ERROR names every bad field at once: the first bad tab gets focus and each tab with errors is marked. 403 FORBIDDEN for labs or sex without the capability. FRD effects that the ERP guide does not document: 'Weight and waist changes are also added to the patient's measurement history' (Open question 1: confirm the server does it; health-data endpoints come with ERP B31), 'the patient gets a push: Your OASIS score is complete' when all 7 sections are complete for the first time (Open question 2: who sends it; FRD section 8 says the push is sent when the clinic finishes sections 6–7, which differs from 5.10), and 'Writes to the activity log which sections were edited or entered' (server; shown by SHR-007, ERP B34). The FRD also says 'Leaving the page with unsaved changes discards them' (handled in ADM-020).

**Scope** — In: save payload diffing, concurrency token, toasts, conflict/validation handling, tab error markers, double-submit protection. Out: Field definitions (ADM-021..024), score display (ADM-025).

**Acceptance criteria**
- AC-1 Given changed fields, When Save is pressed, Then only the changed answers and labs are sent with `expected_modified`; the button shows a saving state and nothing is shown as saved until the server answers.
- AC-2 Given the server answers with a score, When the save succeeds, Then the toast reads 'Saved · OASIS N% (<band>)', the 'Not Saved' badge disappears, the badges of the changed sections read 'Updated by clinic · <staff name> · <date>' from the response, and the score and Review tab refresh.
- AC-3 Given nothing changed, When Save is pressed, Then no request is sent (or the response has empty `changed_sections`) and the toast reads 'No changes to save'.
- AC-4 Given 409 CONFLICT, When the save fails, Then a dialog says the record was changed by someone else and offers 'Reload'; the user's unsaved entries are kept visible until they choose.
- AC-5 Given 422 VALIDATION_ERROR with several fields, When the save fails, Then every named field shows its message, each affected tab is marked, the first one gets focus, and nothing was saved.
- AC-6 Given 403 FORBIDDEN because `labs` or `sex` lacks the capability, When the save fails, Then a message explains that the lab values or sex cannot be changed with this account and other edits are not lost.
- AC-7 Given the save button is pressed twice quickly, When pressed, Then one request is sent (FND-017).
- AC-8 Given the score is null after the save (sections 1–5 incomplete), When the toast shows, Then it reads 'Saved' without a score.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_SAVED_TOAST | Saved · OASIS {percent}% ({band}) | Success toast |
| ADMIN_OASIS_SAVED_NO_SCORE_TOAST | Saved | Success toast without score |
| ADMIN_OASIS_NO_CHANGES_TOAST | No changes to save | Info toast |
| ADMIN_OASIS_CONFLICT_TITLE | This assessment was changed | Dialog title |
| ADMIN_OASIS_CONFLICT_BODY | Someone else saved changes while you were editing. Reload to see them. | Dialog body |
| ADMIN_OASIS_CONFLICT_RELOAD_BUTTON | Reload | Dialog button |
| ADMIN_OASIS_VALIDATION_SUMMARY | Some answers need attention: {tabs} | Error summary |
| ADMIN_OASIS_LABS_FORBIDDEN_ERROR | You cannot change lab values or sex with this account. | Error |
| ADMIN_OASIS_SAVE_ERROR | We could not save the assessment. Try again. | Generic error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-026-01 | API | P0 | Changed 2 answers | Save | Payload has only 2 answers + expected_modified; no success before answer | AC-1 |
| TC-ADM-026-02 | E2E | P0 | Mock returns score 57 band High | Save | Toast 'Saved · OASIS 57% (High)'; badges updated | AC-2 |
| TC-ADM-026-03 | Component | P1 | No edits | Press Save | 'No changes to save' | AC-3 |
| TC-ADM-026-04 | API | P0 | Mock 409 | Save | Conflict dialog; entries kept; Reload works | AC-4 |
| TC-ADM-026-05 | API | P0 | Mock 422 with 3 fields on tabs 1 and 3 | Save | All 3 messages; tabs marked; focus first; nothing saved | AC-5 |
| TC-ADM-026-06 | Authz | P0 | No lab_value.record; edit labs | Save | 403 message; other fields kept | AC-6 |
| TC-ADM-026-07 | Component | P1 | Slow response | Double-click Save | One request | AC-7 |
| TC-ADM-026-08 | API | P1 | Score null response | Save | 'Saved' | AC-8 |
| TC-ADM-026-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — The save itself came with ADM-021 and ADM-024; this task finished its behaviour: toast 'Saved · OASIS N% (band)' from the response score, plain 'Saved' without one, 'No changes to save' for an empty `changedSections` and for Save pressed with nothing changed (no request); a 409 opens a dialog with Reload (entries stay until Reload, which drops them and reads the record again); a 422 marks every affected tab, lists them ('Some answers need attention: 3 Daily habits, 4 …'), opens the lowest-numbered one and focuses the first wrong field; a 403 explains that labs or sex cannot be changed with this account and keeps the entries; a ref guard makes a double click send one request. Not part of this task and not built: 'Submit for the patient' (`portal.assessment.submit`, needs its own confirm and idempotency key) and the unconfirmed server effects (measurement history, push, activity log). Not checked in a browser.
