# ADM-070 — After the counselling session card and Book appointments

| Field | Value |
| ----- | ----- |
| Epic | S3 Counselling sessions and call-backs |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-066, ADM-057, ADM-058, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 2.5, 1.1 |

**Description** — Below the counselling sessions table, a card lists patients whose session is completed and who have no upcoming endocrinologist or dietitian appointment: patient, clinic, session date, appointments booked. 'Book appointments' opens the booking dialog (ADM-057) for that patient at Step 2 with 'Endocrinologist & Dietitian' selected (the FRD calls it Dietitian). Once booked the row shows 'Appointments booked', and the app shows 'The clinic booked 2 appointments for you after your counselling session'. Backed by `portal.scheduling.after_counselling` (capability `callback.work` and also `appointment.book`, otherwise 403 FORBIDDEN; `clinic`, `page`, `page_size`; items `patient`, `name`, `clinic`, `session_at`, `appointments_booked`; newest session first, `total` returned).

ERP guide: the card needs both capabilities though the capability line lists only `callback.work`. The patient-app text is owned by the app.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Card, paging, clinic filter, action wiring, refresh after booking. Out: Booking dialog internals (ADM-057 to ADM-063).

**Acceptance criteria**
- AC-1 Given the card loads, Then each row shows patient name and ID, clinic, session date and time, and 'Book appointments' when `appointments_booked` is 0.
- AC-2 Given `appointments_booked` is above 0, Then the row shows 'Appointments booked' instead of the button.
- AC-3 Given 'Book appointments', Then the booking dialog opens for that patient and clinic at Step 2 with the combined service preselected.
- AC-4 Given a booking is completed, Then the card refetches and the row shows 'Appointments booked'.
- AC-5 Given the list is longer than a page, Then it pages by `page` and `page_size` and shows the total.
- AC-6 Given no patients need follow-up, Then 'No patients are waiting for their first appointments' is shown.
- AC-7 Given the user lacks `appointment.book`, Then the ERP answers 403 FORBIDDEN and the card is hidden.
- AC-8 Given a clinic outside the user's scope, Then the server answers 403 OUT_OF_SCOPE and the not-found state is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_AFTERCOUNSEL_TITLE | After the counselling session | Card heading |
| ADMIN_AFTERCOUNSEL_SUBTITLE | Patients with a completed session and no upcoming appointment | Card subtitle |
| ADMIN_AFTERCOUNSEL_COLUMN_PATIENT | Patient | Column |
| ADMIN_AFTERCOUNSEL_COLUMN_CLINIC | Clinic | Column |
| ADMIN_AFTERCOUNSEL_COLUMN_SESSION | Session | Column |
| ADMIN_AFTERCOUNSEL_BOOK_BUTTON | Book appointments | Row action |
| ADMIN_AFTERCOUNSEL_BOOKED_BADGE | Appointments booked | Row state |
| ADMIN_AFTERCOUNSEL_EMPTY | No patients are waiting for their first appointments | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-070-01 | E2E | P0 | Patient with completed session | Open page | Row with Book appointments | AC-1 |
| TC-ADM-070-02 | Component | P1 | appointments_booked 2 | Render | 'Appointments booked' | AC-2 |
| TC-ADM-070-03 | E2E | P0 | Row | Click Book | Dialog at Step 2 with combined preselected | AC-3 |
| TC-ADM-070-04 | E2E | P1 | Book both | Done | Row updates | AC-4 |
| TC-ADM-070-05 | API | P2 | 30 items | Page 2 | Items 26-30 and total 30 | AC-5 |
| TC-ADM-070-06 | Component | P1 | None | Open | Empty text | AC-6 |
| TC-ADM-070-07 | Authz | P0 | Callback.work only | Call | 403 FORBIDDEN; card hidden | AC-7 |
| TC-ADM-070-08 | Authz | P0 | Foreign clinic | Call | 403 not-found | AC-8 |
| TC-ADM-070-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Built the card under the counselling table (shown when the user holds `appointment.book`; the ERP's 403 hides it): `GET /api/callbacks/after-counselling` (`portal.scheduling.after_counselling`, clinic from the selector, 20 a page, out-of-scope clinic is 404), a table with patient name and ID, clinic, session date and time, and 'Book appointments' or the 'Appointments booked' badge, Previous/Next with 'N of M', the empty text and Try again. 'Book appointments' opens the booking dialog fixed to that patient and clinic, and closing it reloads the card (so a booking shows 'Appointments booked'). Not done: the dialog still opens at Step 1 with the clinic filled; opening at Step 2 with 'Endocrinologist & Dietitian' preselected waits for ADM-058 (booking Step 2), which is not built. Booking itself was not tried against the real ERP.
