# ADM-057 — Book appointment dialog: shell and Step 1 patient and clinic

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-050, SHR-001 (patient search), FND-017, FND-006 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4, 4.1, 1.2 |

**Description** — '+ Book appointment' opens a 4-step dialog with the app's wording. The patient is chosen first (portal only). Step header 'Step n of 4 · For <patient> · <package>'. 'Continue' is disabled until the step is complete; 'Back' keeps earlier choices. Step 1 'Which clinic?': Patient dropdown (patients of the user's clinics, all clinics for Super-admin) and Clinic as radio cards with name and address; clinics that are not live or not assigned to the user are shown disabled with the reason; default is the user's current clinic. Patients come from `portal.patient.patients` (search by id or name), clinics from `portal.patient.clinics` (capability `patient.create`; includes `is_live`).

ERP guide vs FRD: clinic address is not in `patient.clinics` (only id, code, name, is_live) so the card shows name only until the ERP adds it (Open question 10: ERP to add clinic address; FRD 10.2 makes it mandatory for live clinics). A patient of another clinic can be booked by entering the full mobile (`mobile` lookup, 30/h limit): FRD is silent (Open question 11: does the front desk book other-clinic patients?). The `<package>` part of the header needs B15-B18 and is hidden until then.

**Scope** — In: Dialog shell, step state, Step 1, opening from the header button, from the Today dashboard, from a patient's page and from 'Book another time'/'Book appointments' with preselected values. Out: Steps 2 to 4 and summary (ADM-058 to ADM-063).

**Acceptance criteria**
- AC-1 Given '+ Book appointment' is chosen, Then a dialog opens at Step 1 with the header 'Step 1 of 4 · For <patient>' once a patient is chosen.
- AC-2 Given the Patient dropdown, When the user types a name or ID, Then matching patients of their clinics are listed from the server (not filtered in the browser) and nothing outside their clinics is returned.
- AC-3 Given the Clinic radio cards, Then the user's current clinic is preselected; a clinic with `is_live` false or outside the user's clinics is disabled with the reason shown.
- AC-4 Given no patient or no clinic is chosen, Then 'Continue' is disabled and the required marker shows; both are mandatory.
- AC-5 Given the user goes Back from a later step, Then the earlier choices are kept.
- AC-6 Given the dialog is opened from a patient page or from the after-counselling card, Then the patient is preselected and cannot be changed to another clinic's patient without the lookup rule.
- AC-7 Given the user lacks `appointment.book`, Then '+ Book appointment' is not shown and the server rejects `scheduling.book`.
- AC-8 Given the clinics call fails, Then an error with 'Try again' is shown in the step and no step advances.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BOOK_TITLE | Book an appointment | Dialog title |
| ADMIN_BOOK_STEP_HEADER | Step {step} of 4 · For {patient} · {package} | Step header |
| ADMIN_BOOK_STEP_HEADER_NO_PACKAGE | Step {step} of 4 · For {patient} | Step header without package |
| ADMIN_BOOK_STEP1_TITLE | Which clinic? | Step 1 heading |
| ADMIN_BOOK_PATIENT_LABEL | Patient | Step 1 field |
| ADMIN_BOOK_PATIENT_PLACEHOLDER | Search by name or patient ID | Step 1 field |
| ADMIN_BOOK_CLINIC_LABEL | Clinic | Step 1 field |
| ADMIN_BOOK_CLINIC_NOT_LIVE_HELPER | This clinic is not live yet | Disabled clinic reason |
| ADMIN_BOOK_CLINIC_NOT_ASSIGNED_HELPER | This clinic is not assigned to you | Disabled clinic reason |
| ADMIN_BOOK_REQUIRED_ERROR | This field is mandatory. | Validation |
| ADMIN_BOOK_BACK_BUTTON | Back | Dialog footer |
| existing: COMMON_BUTTON_CONTINUE | (existing value) | Dialog footer |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-057-01 | E2E | P0 | Admin with 2 clinics | Open dialog, choose patient and clinic | Step 2 reachable; header correct | AC-1, AC-4 |
| TC-ADM-057-02 | API | P1 | Patients of two clinics | Type a name | Server query; only own clinics | AC-2 |
| TC-ADM-057-03 | Component | P1 | Clinic not live | Render step 1 | Disabled with reason | AC-3 |
| TC-ADM-057-04 | Component | P0 | Empty step | Check Continue | Disabled; error on touch | AC-4 |
| TC-ADM-057-05 | Component | P1 | Choose step 2 then back | Back | Choices kept | AC-5 |
| TC-ADM-057-06 | E2E | P1 | Open from after-counselling card | Observe | Patient preselected | AC-6 |
| TC-ADM-057-07 | Authz | P0 | Counsellor without appointment.book | Open page; replay API | No button; 403 | AC-7 |
| TC-ADM-057-08 | Component | P1 | Clinics call fails | Open dialog | Error + Try again | AC-8 |
| TC-ADM-057-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — `BookAppointmentDialog` (src/components/appointments): the shell with the step state, the step header ('Step n of 4 · For <patient>', no package part until B15-B18), Back and Continue, and Step 1. Patient: a search box that asks the server (`/api/patients?search=`, 300 ms after the last key, two letters or more, nothing filtered in the browser), or fixed when the dialog is opened for a patient. Clinic: radio cards from `/api/patients/clinics` (`patient.clinics`, so only the user's own clinics); the current sidebar clinic is the default when it is live; a clinic that is not live is disabled with 'This clinic is not live yet'; address is not in the ERP data, so the cards show the name only. Required markers, error line on touch, Try again when the clinics fail. Opened today from a '+ Book appointment' button in the patient header, shown with `appointment.book`, with the patient fixed (AC-6). Not done yet: opening from the page header, the Today dashboard and 'Book another time' (the appointments list ADM-050 and those screens do not exist; the dialog takes `patient` and `clinicId` props for them), and the 'not assigned to you' reason (the server never lists those clinics; the label is added but unused). Steps 2 to 4 are empty until ADM-058 to ADM-063, so Continue moves to an empty Step 2. The server-side refusal of `scheduling.book` without the capability arrives with the booking call (ADM-063).
