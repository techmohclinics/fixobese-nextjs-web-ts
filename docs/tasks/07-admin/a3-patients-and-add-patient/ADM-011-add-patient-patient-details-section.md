# ADM-011 — Add patient: patient details section

| Field | Value |
| ----- | ----- |
| Epic | A3 Patients list extras and Add patient |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-004, FND-013, FND-017, SHR-011, ADM-005, ADM-006 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 3 Add Patient (Walk-in), 3.1 Patient Details; ERP guide portal.patient.create, portal.patient.clinics |

**Progress (2026-12-15)** — Built. Page `/patients/new` (folder `(portal)/(admin)/patients/new`, wrapped in `RouteGate`, shows the forbidden state without `patient.create`), `NewPatientScreen` (`src/components/patient/new-patient-screen.tsx`), validation in `src/lib/patient/new-patient.ts` (names, 18 or older, mobile, email, required gender and clinic), and `GET /api/patients/clinics` (`portal.patient.clinics`, includes not-live clinics, marked "· Not live"). The clinic defaults to the sidebar clinic when the server offers it, to the only clinic when there is one, otherwise stays empty; a stale clinic id is never selected. Fields show their error after the person leaves them or after a submit attempt. The mobile is typed after a fixed +91, digits only, at most 10. The unsaved-changes dialog is the shared one. Differences: (1) there is no Save button yet; the form takes `onValid(details)` and ADM-013 adds the button, the call and the next step; (2) the Medical History tab is shown but disabled until ADM-012 builds it; (3) the date picker does not allow future dates, so the future-date error appears only if a value is set another way; (4) added labels beyond the table: placeholders for the inputs, clinic load/none errors and the tabs aria. Tests: `new-patient.test.ts`, `new-patient-screen.test.tsx`, `clinics-route.test.ts`. Not checked in a browser (no Admin test account).

**Description** — The 'New Patient' page opened from '+ Add patient' (ADM-009) or the Today button (ADM-001): title 'New Patient' with a 'Not Saved' badge until saved, tabs Details and Medical History. This task is the first section, 'Patient details · same fields the patient fills in the app (“Tell us about yourself”)': First Name, Middle Name, Last Name, Date of Birth (DD-MM-YYYY), Gender (Male / Female side by side), Mobile Number (+91 fixed + 10 digits), Email (optional), Clinic. Saving is ADM-013, the clinic-only section and the Medical History tab are ADM-012. The Gender value is used as 'Biological sex/Gender' in the assessment. FRD vs ERP: (a) the FRD has no age rule but the ERP refuses patients under 18 ('Patients must be 18 or older.', confirmed on purpose, client still to confirm) and the Home FRD 2.1 also says 18 or older: follow the ERP; (b) FRD names are 'letters, spaces, hyphen and apostrophe, max 50' (ERP 1..50) while Home FRD 2.1 says max 40 and also allows dots: create follows 50 (Super-admin FRD 3.1 and ERP); the conflict is Open question 1 (also affects ADM-030); (c) the ERP checks `clinic` against `portal.patient.clinics`, FRD says Admin picks only assigned clinics and Super-admin any clinic: the dropdown is filled from `portal.patient.clinics` (includes non-live clinics), defaulting to the clinic context of ADM-006; (d) Open question 2: the duplicate-mobile message in the FRD tells staff to open the existing record, which an Admin cannot do when the patient belongs to another clinic (the ERP says staff can book through the mobile instead).

**Scope** — In: form layout, field validation (client, mirroring server), clinic dropdown, 'Not Saved' badge, unsaved-changes guard, tab state. Out: Save call and next step (ADM-013), clinic-only section and Medical History (ADM-012), error mapping (ADM-014).

**Acceptance criteria**
- AC-1 Given the page opens, When it renders, Then the title is 'New Patient', the badge reads 'Not Saved', tabs Details and Medical History exist, and the section title reads 'Patient details · same fields the patient fills in the app (“Tell us about yourself”)'.
- AC-2 Given First Name or Last Name, When empty or longer than 50 characters or containing characters other than letters, spaces, hyphen and apostrophe, Then the field shows the matching error and the form is not submittable; Middle Name is optional with the same rules.
- AC-3 Given Date of Birth, When empty, in the future, or giving an age under 18, Then an error is shown ('Patients must be 18 or older.' for under 18); the value is displayed as DD-MM-YYYY.
- AC-4 Given Gender, When no option is chosen, Then 'Male' and 'Female' are the only options and the field is mandatory.
- AC-5 Given Mobile Number, When it is not exactly 10 digits starting with 6, 7, 8 or 9, Then the error is shown; the helper text reads 'The patient signs in to the app with this number. If they already have the app link, they see “Welcome back”.'
- AC-6 Given Email, When entered with an invalid format, Then an error is shown; empty is allowed; helper text reads 'Used to add appointments to the patient's calendar.'
- AC-7 Given the Clinic dropdown, When it loads from `portal.patient.clinics`, Then it defaults to the current clinic context (ADM-006) and lists only the clinics the server returns; a clinic outside the list can never be submitted.
- AC-8 Given the user changed any field, When they navigate away, Then the unsaved-changes dialog appears (existing: COMMON_UNSAVED_*) and the badge stays 'Not Saved'.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [ ] Audit  [ ] Notifications  [x] API adapter  [ ] Accessibility  [ ] Responsive  [x] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_NEW_PATIENT_TITLE | New Patient | Page title |
| ADMIN_NEW_PATIENT_NOT_SAVED_BADGE | Not Saved | Header badge |
| ADMIN_NEW_PATIENT_TAB_DETAILS | Details | Tab |
| ADMIN_NEW_PATIENT_TAB_MEDICAL_HISTORY | Medical History | Tab |
| ADMIN_NEW_PATIENT_DETAILS_SECTION_TITLE | Patient details · same fields the patient fills in the app (“Tell us about yourself”) | Section title |
| ADMIN_NEW_PATIENT_FIRST_NAME_LABEL | First Name | Field label |
| ADMIN_NEW_PATIENT_MIDDLE_NAME_LABEL | Middle Name | Field label |
| ADMIN_NEW_PATIENT_LAST_NAME_LABEL | Last Name | Field label |
| ADMIN_NEW_PATIENT_NAME_ERROR | Use letters, spaces, hyphen and apostrophe only, up to 50 characters. | Name error |
| ADMIN_NEW_PATIENT_DOB_LABEL | Date of Birth | Field label |
| ADMIN_NEW_PATIENT_DOB_FUTURE_ERROR | Date of birth cannot be in the future. | DOB error |
| ADMIN_NEW_PATIENT_DOB_UNDER_18_ERROR | Patients must be 18 or older. | DOB error (ERP message) |
| ADMIN_NEW_PATIENT_GENDER_LABEL | Gender | Field label |
| ADMIN_NEW_PATIENT_GENDER_MALE_LABEL | Male | Option |
| ADMIN_NEW_PATIENT_GENDER_FEMALE_LABEL | Female | Option |
| ADMIN_NEW_PATIENT_MOBILE_LABEL | Mobile Number | Field label |
| ADMIN_NEW_PATIENT_MOBILE_HELPER | The patient signs in to the app with this number. If they already have the app link, they see “Welcome back”. | Helper |
| ADMIN_NEW_PATIENT_MOBILE_ERROR | Enter a 10-digit mobile number starting with 6, 7, 8 or 9. | Mobile error |
| ADMIN_NEW_PATIENT_EMAIL_LABEL | Email (optional) | Field label |
| ADMIN_NEW_PATIENT_EMAIL_HELPER | Used to add appointments to the patient's calendar. | Helper |
| ADMIN_NEW_PATIENT_EMAIL_ERROR | Enter a valid email address. | Email error |
| ADMIN_NEW_PATIENT_CLINIC_LABEL | Clinic | Field label |
| ADMIN_NEW_PATIENT_REQUIRED_ERROR | This field is required. | Required error |
| existing: COMMON_UNSAVED_TITLE / _BODY / _STAY_BUTTON / _DISCARD_BUTTON | from FND-013 | Unsaved changes dialog |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-011-01 | Component | P1 | Open page | Render | Title, badge, tabs, section title as FRD | AC-1 |
| TC-ADM-011-02 | Unit | P0 | Table of names | '', 51 chars, 'Ann3', 'O'Neil-Rao' | First three rejected; last accepted; middle optional | AC-2 |
| TC-ADM-011-03 | Unit | P0 | Today 2026-12-14 | DOB 2026-12-15; 2010-01-01; 2000-05-01 | Future error; under-18 error; accepted; shown DD-MM-YYYY | AC-3 |
| TC-ADM-011-04 | Component | P1 | Form | Submit with no gender | Required error; only Male/Female options | AC-4 |
| TC-ADM-011-05 | Unit | P0 | Table of mobiles | '5123456789', '98765', '9876543210', '98765432101' | Invalid, invalid, valid, invalid | AC-5 |
| TC-ADM-011-06 | Unit | P1 | Email cases | 'a@', 'a@b.in', '' | Error, ok, ok | AC-6 |
| TC-ADM-011-07 | Authz | P0 | Admin linked to SUR; endpoint returns [SUR] | Open clinic dropdown; tamper value to AMD and submit | Only SUR offered; server refuses AMD (OUT_OF_SCOPE) and UI shows error | AC-7 |
| TC-ADM-011-08 | Component | P1 | Dirty form | Click sidebar link | Unsaved dialog; Stay keeps data | AC-8 |
| TC-ADM-011-09 | Component | P2 | patient.clinics returns [] | Open page | Clinic dropdown empty with error line; Save disabled | AC-7 |
| TC-ADM-011-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
