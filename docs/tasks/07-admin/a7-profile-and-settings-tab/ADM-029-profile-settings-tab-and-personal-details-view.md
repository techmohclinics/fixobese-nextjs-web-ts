# ADM-029 — Profile & settings tab and personal details view

| Field | Value |
| ----- | ----- |
| Epic | A7 Patient details: Profile & settings tab |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B33 (Profile & settings tab): no endpoint exists yet (guide 'What isn't built yet') |
| Depends on | SHR-002, SHR-011, ADM-005 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 2 Patient Details > Profile & Settings, 2.1 Personal Details |

**ERP guide v2 (2026-12-15)** — `portal.patient.details` returns the personal details with "Last changed by" and a short-lived photo link; health data and wellbeing history have their own endpoints. The one-call Profile & settings tab (B33) is still not built, so the screen is assembled from these parts. No photo upload from the portal (the patient does it in the app).

**Description** — A new tab 'Profile & settings' on Patient details, next to Overview, Records, Food log, Activity and Medicines (tab slot of SHR-002). Admin / Support sees patients of their assigned clinics, Super-admin all; Endocrinologist, Dietitian and Personal trainer see the tab view-only for their assigned patients (shared part; the cards below are admin-extended in later tasks). This task: the tab frame and the Personal Details card (read): Photo ('Uploaded' or 'None'; shown as the avatar in the portal when uploaded), First Name, Middle Name ('—' when empty), Last Name, Gender (Male or Female), Mobile (login) '+91 <10 digits>', Email, Date of Birth (DD MMM YYYY), Last Changed ('Last changed by the patient in the app on <date>' or 'Last changed by <staff name> on <date>'), and an Edit button for users who may edit (ADM-030). Other cards of the tab: Package (ADM-031), Health data (ADM-032), Wellbeing history (ADM-033), Notifications & consent and Requests (ADM-034). No ERP endpoint or capability for the tab exists yet; `patient.view` and `patient.edit_demographics` are the capabilities in the appendix. Open question: which endpoint returns the profile record, its photo and the change record.

**Scope** — In: tab frame, read-only personal details card, avatar from photo, last-changed line, loading/error states. Out: Edit (ADM-030), other cards.

**Acceptance criteria**
- AC-1 Given a patient in scope, When the Profile & settings tab opens, Then the card shows Photo, First Name, Middle Name, Last Name, Gender, Mobile (login), Email, Date of Birth and Last Changed.
- AC-2 Given the middle name is empty, When rendered, Then it shows '—' (existing: PATIENT_VALUE_NONE_LABEL).
- AC-3 Given the record was last changed by the patient or by staff, When rendered, Then Last Changed reads 'Last changed by the patient in the app on <date>' or 'Last changed by <staff name> on <date>'.
- AC-4 Given a photo exists, When rendered, Then Photo reads 'Uploaded' and the portal avatar of the patient uses it; otherwise 'None'.
- AC-5 Given an Endocrinologist, Dietitian or Personal trainer of an assigned patient, When the tab opens, Then it is view-only with no Edit button.
- AC-6 Given the patient is out of scope, When the tab is requested, Then the same generic state as an unknown patient appears and no data is returned.
- AC-7 Given the request fails, When the tab opens, Then a generic error with retry is shown for the card only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PROFILE_TAB | Profile & settings | Patient details tab |
| ADMIN_PROFILE_PERSONAL_TITLE | Personal details | Card title |
| ADMIN_PROFILE_PHOTO_LABEL | Photo | Row label |
| ADMIN_PROFILE_PHOTO_UPLOADED | Uploaded | Value |
| ADMIN_PROFILE_PHOTO_NONE | None | Value |
| ADMIN_PROFILE_FIRST_NAME_LABEL | First Name | Row label |
| ADMIN_PROFILE_MIDDLE_NAME_LABEL | Middle Name | Row label |
| ADMIN_PROFILE_LAST_NAME_LABEL | Last Name | Row label |
| ADMIN_PROFILE_GENDER_LABEL | Gender | Row label |
| ADMIN_PROFILE_MOBILE_LABEL | Mobile (login) | Row label |
| ADMIN_PROFILE_EMAIL_LABEL | Email | Row label |
| ADMIN_PROFILE_DOB_LABEL | Date of Birth | Row label |
| ADMIN_PROFILE_LAST_CHANGED_LABEL | Last Changed | Row label |
| ADMIN_PROFILE_LAST_CHANGED_PATIENT | Last changed by the patient in the app on {date} | Value |
| ADMIN_PROFILE_LAST_CHANGED_STAFF | Last changed by {staff} on {date} | Value |
| ADMIN_PROFILE_LOAD_ERROR | We could not load the profile. | Card error |
| ADMIN_PROFILE_EDIT_BUTTON | Edit | Card button |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-029-01 | API | P1 | Mock profile | Open tab | All rows present | AC-1 |
| TC-ADM-029-02 | Component | P2 | Middle name empty | Render | '—' | AC-2 |
| TC-ADM-029-03 | Component | P1 | Two changers | Render | Both Last Changed wordings | AC-3 |
| TC-ADM-029-04 | Component | P2 | Photo yes/no | Render | 'Uploaded' + avatar / 'None' | AC-4 |
| TC-ADM-029-05 | Authz | P0 | Dietitian, assigned patient | Open tab | View-only; no Edit | AC-5 |
| TC-ADM-029-06 | Authz | P0 | Admin of A; patient in B | Open tab | Generic state; no data | AC-6 |
| TC-ADM-029-07 | Component | P2 | 500 response | Open | Card error + retry | AC-7 |
| TC-ADM-029-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — The Profile & settings tab is new (every role with Patient details; the one-call B33 endpoint does not exist, so it is built from `patient.details`). Card: photo (Uploaded with the picture, or None), names, gender, mobile as +91 xxxxx xxxxx, email, date of birth as DD MMM YYYY, and Last Changed from `last_changed` (patient in the app, or the staff name). Own load error with Try again. Out of scope and unknown patients get the same 404 from the route. The header avatar in the details page still shows initials (the photo link lasts 5 minutes). Other cards of the tab (ADM-031 to 034) are later tasks. Checked in a browser: no (the admin test account has not been used for this task).
