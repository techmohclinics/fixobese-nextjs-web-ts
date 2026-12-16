# ADM-052 — Appointments list rows: patient, attend, booked by, status, patient can change

| Field | Value |
| ----- | ----- |
| Epic | S1 Appointments list and details |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-051 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 3.2, 3.3, 1.3 |

**Description** — The row design of the Appointments table. Columns: Patient (name and patient ID, 'New patient' if not yet registered), Appointment (service, practitioner, series label such as 'Follow-up 5 of 7', 'Trial' tag, paired visit 'Same visit · Dietitian 11:45'), Date & Time ('in 5 days' / 'in 3 h' or 'Past'), Attend (In person with clinic name, Online with 'Google Meet · link sent' or 'Link pending', or Home visit), Booked by (App or Clinic), Status, Patient can change, Details.

ERP guide vs FRD: `series_label` and `trial` are always null in the ERP and are not drawn until the ERP fills them (B15 to B18); `Home visit` is not a value of `attend.mode` in the ERP (only in person / online) so it is not built (Open question 5: does Home visit exist?). `patient_can_change.state` is `until|change_only|closed|clinic_only`; the paired dietitian row ('Dietitian with the doctor': 'Clinic only') has no separate state in the ERP (Open question 6: how does the portal recognise the paired dietitian half? Proposal: `same_visit` is set and service is dietitian). `attend.link.url` is null unless the user is front desk of the clinic, so the table only shows 'link sent' versus 'Link pending' and never prints the URL.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Cell rendering and formatting (relative time uses clinic time zone Asia/Kolkata), status chips, 'Patient can change' text, Details button opening ADM-055. Out: Filtering/paging (ADM-051).

**Acceptance criteria**
- AC-1 Given a row with a registered patient, Then the Patient cell shows name and patient ID; given a request without a patient record, Then 'New patient'.
- AC-2 Given an online row with a link, Then Attend shows 'Online' and 'Google Meet · link sent' (or Zoom); without a link it shows 'Link pending'; the link URL is never printed in the table.
- AC-3 Given `booked_by` App or Clinic, Then the Booked by cell shows 'App' or 'Clinic'.
- AC-4 Given `status` Booked, Moved, Awaiting Outcome, Completed, Didn't Attend or Cancelled, Then a status chip with that exact text is shown.
- AC-5 Given `patient_can_change.state` until, Then 'Until <date · time>'; closed, Then 'Closed · Patient calls the clinic'; clinic_only, Then 'Clinic only'; change_only, Then 'Change only · until <date · time>'.
- AC-6 Given `same_visit` is present, Then the Appointment cell shows 'Same visit · Dietitian <time>' (or the doctor's time on the dietitian row).
- AC-7 Given `series_label` or `trial` is null, Then nothing is drawn for them (no empty tag).
- AC-8 Given the Details button, Then the appointment details dialog of that row opens (ADM-055).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_APPOINTMENTS_COLUMN_PATIENT | Patient | Column |
| ADMIN_APPOINTMENTS_COLUMN_APPOINTMENT | Appointment | Column |
| ADMIN_APPOINTMENTS_COLUMN_DATE_TIME | Date & Time | Column |
| ADMIN_APPOINTMENTS_COLUMN_ATTEND | Attend | Column |
| ADMIN_APPOINTMENTS_COLUMN_BOOKED_BY | Booked by | Column |
| ADMIN_APPOINTMENTS_COLUMN_STATUS | Status | Column |
| ADMIN_APPOINTMENTS_COLUMN_CAN_CHANGE | Patient can change | Column |
| ADMIN_APPOINTMENTS_COLUMN_DETAILS | Details | Column |
| ADMIN_APPOINTMENTS_NEW_PATIENT_BADGE | New patient | Patient cell |
| ADMIN_APPOINTMENTS_IN_PERSON_CHIP | In person | Attend cell |
| ADMIN_APPOINTMENTS_ONLINE_CHIP | Online | Attend cell |
| ADMIN_APPOINTMENTS_LINK_SENT_CHIP | {provider} · link sent | Attend cell |
| ADMIN_APPOINTMENTS_LINK_PENDING_CHIP | Link pending | Attend cell, day view |
| ADMIN_APPOINTMENTS_BOOKED_BY_APP | App | Booked by cell |
| ADMIN_APPOINTMENTS_BOOKED_BY_CLINIC | Clinic | Booked by cell |
| ADMIN_APPOINTMENTS_STATUS_BOOKED | Booked | Status chip |
| ADMIN_APPOINTMENTS_STATUS_MOVED | Moved | Status chip |
| ADMIN_APPOINTMENTS_STATUS_AWAITING | Awaiting Outcome | Status chip |
| ADMIN_APPOINTMENTS_STATUS_COMPLETED | Completed | Status chip |
| ADMIN_APPOINTMENTS_STATUS_DID_NOT_ATTEND | Didn't Attend | Status chip |
| ADMIN_APPOINTMENTS_STATUS_CANCELLED | Cancelled | Status chip |
| ADMIN_APPOINTMENTS_CAN_CHANGE_UNTIL | Until {datetime} | Patient can change |
| ADMIN_APPOINTMENTS_CAN_CHANGE_CLOSED | Closed · Patient calls the clinic | Patient can change |
| ADMIN_APPOINTMENTS_CAN_CHANGE_CLINIC_ONLY | Clinic only | Patient can change |
| ADMIN_APPOINTMENTS_CAN_CHANGE_CHANGE_ONLY | Change only · until {datetime} | Patient can change |
| ADMIN_APPOINTMENTS_SAME_VISIT_CHIP | Same visit · Dietitian {time} | Appointment cell |
| ADMIN_APPOINTMENTS_RELATIVE_IN_DAYS | in {count} days | Date cell |
| ADMIN_APPOINTMENTS_RELATIVE_IN_HOURS | in {count} h | Date cell |
| ADMIN_APPOINTMENTS_RELATIVE_PAST | Past | Date cell |
| ADMIN_APPOINTMENTS_DETAILS_BUTTON | Details | Row action |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-052-01 | Component | P0 | Rows of each state | Render fixtures for all statuses and attend modes | Texts match FRD wording | AC-2, AC-3, AC-4 |
| TC-ADM-052-02 | Component | P1 | Patient without record | Render | 'New patient' | AC-1 |
| TC-ADM-052-03 | Unit | P1 | Four patient_can_change states | Format each | Texts as in AC-5 | AC-5 |
| TC-ADM-052-04 | Component | P1 | Paired visit fixture | Render | Same visit chip on both rows | AC-6 |
| TC-ADM-052-05 | Component | P1 | Row with series_label null and trial null | Render | No empty tag or gap | AC-7 |
| TC-ADM-052-06 | Authz | P0 | Front desk of clinic A, row of clinic B | Call list with clinic B | No rows (ERP returns none); link url null for non-front-desk | AC-2 |
| TC-ADM-052-07 | E2E | P1 | Any row | Click Details | Details dialog opens for that appointment | AC-8 |
| TC-ADM-052-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Row cells: patient name and ID ('New patient' when the record is missing), service and practitioner with 'Same visit · Dietitian 11:45 AM' for a paired visit, date and time in clinic time (Asia/Kolkata) with 'in 3 h' / 'in 5 days' / 'Past', Attend (In person with the clinic; Online with 'Google Meet · link sent' or 'Link pending', the URL never leaves the server), Booked by, status chip with the exact status text, and Patient can change (Until, Change only · until, Closed · Patient calls the clinic, Clinic only). `series_label` and `trial` are not drawn (always null). Not done: the Details button (AC-8), which waits for the details dialog ADM-055. Not checked in a browser.
