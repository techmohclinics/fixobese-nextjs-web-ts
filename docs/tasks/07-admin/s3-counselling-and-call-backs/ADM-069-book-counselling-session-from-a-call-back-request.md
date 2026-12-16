# ADM-069 — Book counselling session from a call-back request

| Field | Value |
| ----- | ----- |
| Epic | S3 Counselling sessions and call-backs |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: counsellor practitioner list and Clinic-only appointment type list are not in the documented endpoints (ERP task id to be assigned); free slots B36 |
| Depends on | ADM-068, ADM-050, ADM-060 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 2.4, 1.1 |

**Description** — 'Book counselling session' (also from the row action 'Book session'): patient, date, time, duration (default 45 min), mode (In person / Online) and the counsellor. On save the request status becomes 'Session booked' and the patient's app Home changes from 'Book your first session' to the booked session; other open requests of the same patient also become Session booked. The patient cannot change or cancel the counselling session in the app. Backed by `portal.scheduling.book_counselling` (capability `callback.work` plus `appointment.book` clinic scope; inputs `callback_id`, `appointment_type` (a Clinic-only type), `practitioner` (a counsellor), `mode`, `starts_at`, optional `patient`, `mobile`).

ERP guide wins over the FRD: duration is not an input (the appointment type's default duration decides), so the duration field is read-only text 'Duration 45 min' only if the type says so (Open question 22: FRD allows a duration field, ERP does not). A request with no patient record needs the patient added first ('Add the patient first.'): Open question 23: which screen creates the patient from a request (New patient from the Today dashboard)? The FRD says the counsellor is always Dr. Saumil Shah (the Super-admin) and sample names are replaced everywhere: Open question 24: is this a fixed person or the practitioner flagged as counsellor in the clinic? The UI must not hard-code a person's name; the counsellor comes from the data. No endpoint lists counsellors and Clinic-only appointment types (listed as missing).

**Scope** — In: Dialog, patient field (prefilled or search), date/time, mode, counsellor, submit, status update, error mapping, shortcut to add the patient. Out: Appointment types master; free slot strip (ADM-061).

**Acceptance criteria**
- AC-1 Given the dialog opens from a request, Then the patient is prefilled when the request has one; otherwise a message says 'Add the patient first.' with a link to create the patient and Save is disabled.
- AC-2 Given date and time are empty, Then Save is disabled; mode defaults to In person and Online is disabled when the type does not allow it.
- AC-3 Given the counsellor field, Then it shows the counsellor from the data (never a hard-coded name) and only counsellors of the clinic are selectable.
- AC-4 Given Save, Then `book_counselling` is called with an Idempotency-Key and on success the request row shows 'Session booked' and the new appointment appears in the Appointments list with service Counselling session, after the server confirmed.
- AC-5 Given SLOT_TAKEN, Then 'That slot was just taken — pick another time' is shown and the dialog stays open.
- AC-6 Given CALLBACK_NOT_OPEN, Then the mapped message with the current status is shown and the list refreshes.
- AC-7 Given `fields.practitioner` or `fields.appointment_type` errors, Then they are mapped to messages under the field.
- AC-8 Given another open request of the same patient exists, Then after success it shows Session booked too (list refetch).
- AC-9 Given a user without both `callback.work` and `appointment.book`, or another clinic's request, Then the action is hidden and the server returns 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_COUNSEL_BOOK_TITLE | Book counselling session | Dialog title |
| ADMIN_COUNSEL_PATIENT_LABEL | Patient | Field |
| ADMIN_COUNSEL_ADD_PATIENT_FIRST | Add the patient first. | Message when no patient |
| ADMIN_COUNSEL_ADD_PATIENT_BUTTON | Add patient | Button |
| ADMIN_COUNSEL_DATE_LABEL | Date | Field |
| ADMIN_COUNSEL_TIME_LABEL | Time | Field |
| ADMIN_COUNSEL_DURATION_TEXT | Duration {minutes} min | Read-only text |
| ADMIN_COUNSEL_MODE_LABEL | Mode | Field |
| ADMIN_COUNSEL_COUNSELLOR_LABEL | Counsellor | Field |
| ADMIN_COUNSEL_SAVE_BUTTON | Book session | Button |
| ADMIN_COUNSEL_BOOKED_TOAST | Counselling session booked | Toast after server OK |
| existing: ADMIN_SCHED_ERROR_SLOT_TAKEN | (ADM-050) | Conflict |
| existing: ADMIN_BOOK_MODE_IN_PERSON | (ADM-060) | Mode |
| existing: ADMIN_BOOK_MODE_ONLINE | (ADM-060) | Mode |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-069-01 | E2E | P0 | Request with patient | Open Book session; pick time | Saved; row Session booked; appointment listed | AC-1, AC-4 |
| TC-ADM-069-02 | Component | P1 | Request without patient | Open | 'Add the patient first.'; Save disabled | AC-1 |
| TC-ADM-069-03 | Component | P0 | Empty date/time | Observe | Save disabled | AC-2 |
| TC-ADM-069-04 | Component | P1 | Clinic with 2 counsellors | Open | Only counsellors listed; no hard-coded name | AC-3 |
| TC-ADM-069-05 | API | P1 | SLOT_TAKEN | Save | Message; dialog stays | AC-5 |
| TC-ADM-069-06 | API | P1 | Request already booked | Save | Mapped CALLBACK_NOT_OPEN | AC-6 |
| TC-ADM-069-07 | API | P2 | 422 fields.practitioner | Save | Message under field | AC-7 |
| TC-ADM-069-08 | E2E | P2 | Patient with 2 open requests | Book | Both show Session booked | AC-8 |
| TC-ADM-069-09 | Authz | P0 | Role with callback.work but without appointment.book | Replay | 403 | AC-9 |
| TC-ADM-069-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Still waiting: no counsellor practitioner list or appointment-type list.
