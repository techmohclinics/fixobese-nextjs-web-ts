# ADM-110 — Medication settings: edit and save (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | Prescription masters and medication settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | ERP: no Medication settings save endpoint (no ERP task id yet); ADM-109 |
| Depends on | ADM-109, FND-013, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 5.4, 6.2 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Edit mode of Medication settings for the holder of `settings.medication`. Validation: Ending soon period is a whole number from 1 to 30 (FRD); Show finished medicines for is one of 3 months, 6 months, 12 months, All. 'Save settings' saves all four values at once and the change is audited (FRD 5.4 and 6.2). Open question 8: the FRD gives no range feedback message text; the proposed message below is used. Open question 9: does 'Show finished medicines for' hide older courses in the staff portal? FRD says staff always see all, so it only affects the app.

**Scope** — In: form state, validation, Save settings, concurrency token handling (as other settings), toast, audit. Out: view mode (ADM-109); effect on the patient app (mobile/ERP).

**Acceptance criteria**
- AC-1 Given the Ending soon period field, When the user enters 0, 31, 7.5 or leaves it empty, Then 'Enter a whole number of days from 1 to 30.' is shown, nothing is sent and focus goes to the field; 1, 7 and 30 are accepted.
- AC-2 Given changed values, When 'Save settings' is pressed, Then the button is disabled while pending, and the toast 'Settings saved.' is shown only after the server confirms.
- AC-3 Given the server rejects the save (validation, 409 CONFLICT or 5xx), Then the form keeps the user's values, an inline mapped message is shown and no success is displayed.
- AC-4 Given an unchanged form, Then 'Save settings' is disabled.
- AC-5 Given a user without edit capability, Then no Save button is drawn and a direct save is refused with 403.
- AC-6 Given a saved change, Then the server audit log records user, role, date, time and the changed settings.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_MEDSET_SAVE_BUTTON | Save settings | Button |
| ADMIN_MEDSET_SAVED_TOAST | Settings saved. | Toast |
| ADMIN_MEDSET_ENDING_SOON_RANGE_ERROR | Enter a whole number of days from 1 to 30. | Inline (proposed) |
| ADMIN_MEDSET_SAVE_ERROR | Settings couldn't be saved. Try again. | Inline on failure |
| ADMIN_MEDSET_CONFLICT_ERROR | Someone else changed these settings. Reload and try again. | 409 |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-110-01 | Unit | P0 | Field | Enter 0, 31, 7.5, '', 1, 7, 30 | First four rejected; last three accepted | AC-1 |
| TC-ADM-110-02 | Component | P0 | Valid change; slow stub | Press Save settings twice | One request; toast after confirm | AC-2, AC-4 |
| TC-ADM-110-03 | API | P0 | Stub returns 409 and 500 | Save | Values kept; message; no toast | AC-3 |
| TC-ADM-110-04 | Authz | P0 | Clinic Admin | Open page; call save | No Save; 403 | AC-5 |
| TC-ADM-110-05 | API | P1 | Staging when available | Save and read audit | Audit entry present | AC-6 |
| TC-ADM-110-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
