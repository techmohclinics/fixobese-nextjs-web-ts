# ADM-012 — Add patient: clinic-only details and Medical History tab

| Field | Value |
| ----- | ----- |
| Epic | A3 Patients list extras and Add patient |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (UID rule and activity-level options are open questions, not blockers) |
| Depends on | ADM-011 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 3.2 Clinic-only Details, 3.3 Medical History Tab, 3.4 (ABDM button); ERP guide portal.patient.create |

**Progress (2026-12-15)** — Built in `NewPatientScreen` and `src/lib/patient/new-patient.ts`. The Details tab now has the clinic-only section (read-only Status "Active", Blood Group, UID, Report Preference, Alternate Phone, Referred By, Patient Details notes, and the disabled ABDM button with the "Coming in Phase 2" tooltip); the Medical History tab is enabled with its seven fields. All of them are optional; the values live in the screen's state, so they survive switching tabs. Checks mirror the ERP: free text at most 5000 characters (UID, Referred By, Occupation and Activity level 140), a "<" must be followed by a space, Alternate Phone at most 20 characters. A submit with a problem only in Medical History opens that tab. Differences: (1) Activity level is free text (the ERP gives no list, open question 2); (2) UID is optional as in the ERP (open question 1); (3) the duplicate-UID message after save (`fields.uid`) is mapped by ADM-013/ADM-014. Tests: TC-ADM-012-01/02/04/05/06/07/08 in `new-patient.test.ts` and `new-patient-screen.test.tsx`. Not checked in a browser (no Admin test account).

**Description** — Second section of the Details tab, 'Clinic-only details · not asked in the app', plus the Medical History tab. Fields: Status (read-only 'Active'), Blood Group (A+, A-, B+, B-, AB+, AB-, O+, O-), Identification Number (UID), Report Preference (App, Email, Print), Alternate Phone, Referred By, Patient Details (free-text notes). Medical History tab: Medication, Medical History, Surgical History, Family History, Allergy History, Occupation, Activity level; all optional. The existing ABDM button is a Phase 2 placeholder and is drawn disabled. FRD vs ERP: the FRD says UID 'will be mandatory'; the ERP treats `uid` as optional (only a duplicate check, `fields.uid`): follow the ERP now, Open question 1. Free-text fields map to `allergy_history`, `family_history`, `medical_history`, `medication`, `notes`, `surgical_history` (max 5000, and a space must follow '<', ERP rule shown as an error). Alternate phone max 20 characters (ERP gives no format). Open question 2: the allowed values of Activity level (ERP field `activity_level` has no list in the guide).

**Scope** — In: fields, limits, helper/errors, Medical History tab, disabled ABDM button. Out: Saving (ADM-013).

**Acceptance criteria**
- AC-1 Given the Clinic-only section, When it renders, Then the title reads 'Clinic-only details · not asked in the app' and Status shows 'Active' read-only.
- AC-2 Given Blood Group, When opened, Then it offers exactly A+, A-, B+, B-, AB+, AB-, O+, O- and is optional.
- AC-3 Given Report Preference, When opened, Then it offers App, Email, Print and is optional.
- AC-4 Given Identification Number (UID), When left empty, Then the form is still submittable (ERP: optional); a duplicate is shown on the field after save (`fields.uid`).
- AC-5 Given Alternate Phone longer than 20 characters, When typed, Then an error is shown and the form is not submittable.
- AC-6 Given any free-text field longer than 5000 characters or containing '<' without a following space, When typed, Then an inline error is shown.
- AC-7 Given the Medical History tab, When opened, Then Medication, Medical History, Surgical History, Family History, Allergy History, Occupation and Activity level are shown, all optional, and data typed there survives switching tabs.
- AC-8 Given the ABDM button, When rendered, Then it is disabled with a 'Phase 2' tooltip and does nothing.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [x] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_NEW_PATIENT_CLINIC_ONLY_SECTION_TITLE | Clinic-only details · not asked in the app | Section title |
| ADMIN_NEW_PATIENT_STATUS_LABEL | Status | Field label |
| ADMIN_NEW_PATIENT_BLOOD_GROUP_LABEL | Blood Group | Field label |
| ADMIN_NEW_PATIENT_UID_LABEL | Identification Number (UID) | Field label |
| ADMIN_NEW_PATIENT_REPORT_PREFERENCE_LABEL | Report Preference | Field label |
| ADMIN_NEW_PATIENT_REPORT_PREF_APP | App | Option |
| ADMIN_NEW_PATIENT_REPORT_PREF_EMAIL | Email | Option |
| ADMIN_NEW_PATIENT_REPORT_PREF_PRINT | Print | Option |
| ADMIN_NEW_PATIENT_ALT_PHONE_LABEL | Alternate Phone | Field label |
| ADMIN_NEW_PATIENT_REFERRED_BY_LABEL | Referred By | Field label |
| ADMIN_NEW_PATIENT_NOTES_LABEL | Patient Details | Free-text notes label |
| ADMIN_NEW_PATIENT_MEDICATION_LABEL | Medication | Medical History |
| ADMIN_NEW_PATIENT_MEDICAL_HISTORY_LABEL | Medical History | Medical History |
| ADMIN_NEW_PATIENT_SURGICAL_HISTORY_LABEL | Surgical History | Medical History |
| ADMIN_NEW_PATIENT_FAMILY_HISTORY_LABEL | Family History | Medical History |
| ADMIN_NEW_PATIENT_ALLERGY_HISTORY_LABEL | Allergy History | Medical History |
| ADMIN_NEW_PATIENT_OCCUPATION_LABEL | Occupation | Medical History |
| ADMIN_NEW_PATIENT_ACTIVITY_LEVEL_LABEL | Activity level | Medical History |
| ADMIN_NEW_PATIENT_TEXT_TOO_LONG_ERROR | Use at most {max} characters. | Length error |
| ADMIN_NEW_PATIENT_TEXT_LT_ERROR | Put a space after the “<” character. | ERP rule error |
| ADMIN_NEW_PATIENT_ABDM_BUTTON | ABDM | Disabled Phase 2 button |
| ADMIN_NEW_PATIENT_ABDM_TOOLTIP | Coming in Phase 2 | Tooltip |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-012-01 | Component | P1 | Open page | Render section | Title and read-only 'Active' | AC-1 |
| TC-ADM-012-02 | Component | P1 | Dropdown | Open | 8 blood groups exactly | AC-2 |
| TC-ADM-012-03 | Component | P2 | Dropdown | Open | App, Email, Print | AC-3 |
| TC-ADM-012-04 | API | P1 | Server answers fields.uid duplicate | Save without UID, then with duplicate | Saves without UID; duplicate shows on UID field | AC-4 |
| TC-ADM-012-05 | Unit | P1 | Value of 21 chars | Type in Alternate Phone | Error; not submittable | AC-5 |
| TC-ADM-012-06 | Unit | P1 | 5001 chars; 'a<b' | Type in notes | Inline errors | AC-6 |
| TC-ADM-012-07 | Component | P1 | Data typed on Medical History | Switch tabs and back | Values kept; all optional | AC-7 |
| TC-ADM-012-08 | Component | P3 | Page rendered | Click ABDM | Disabled; no action | AC-8 |
| TC-ADM-012-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
