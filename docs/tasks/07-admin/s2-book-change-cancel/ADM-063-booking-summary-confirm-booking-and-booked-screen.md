# ADM-063 — Booking summary, confirm booking and booked screen

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-060, ADM-062, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.6, 4.7, 8 |

**Description** — 'Check your booking' summary: one row per appointment (practitioner, service and mode, time, 'Trial' tag), Date (e.g. 'Thu, 1 Oct 2026'), Clinic or 'Link added by the clinic' for online, Uses (e.g. '1 endocrinologist visit + the dietitian trial · 1 of 3 left after'), and the notes 'The dietitian time is the first free slot after the doctor. If it changes, the patient is told in the app.' and 'The patient can change or cancel up to 24 hours before. Within 24 hours, they call the clinic.' (1 hour for online). 'Confirm booking' calls `portal.scheduling.book` with an Idempotency-Key; on SLOT_TAKEN: 'That slot was just taken — pick another time' and the user returns to Step 4. Booked screen: 'Booked for <date>' with 'Two appointments, back to back.' (or 'The patient sees it in the app under Appointments.'), the list, buttons 'View details' and 'Done'; for online: 'Online — create the Google Meet / Zoom call outside FIXOBESE and add the link. The patient gets it by email.' and main button 'Add meeting link' which opens Online visit links (ADM-072).

ERP guide vs FRD: the Uses line needs packages (B15-B18) and is hidden until supplied; the change window hours (24/1) come from booking rules (ADM-075) and use the defaults until then. The visit shows in the app immediately and the app marks it 'Booked by: Clinic' (server side).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Summary, confirm, error handling, booked screen, navigation to details and meeting link, list refresh. Out: Steps 1-4.

**Acceptance criteria**
- AC-1 Given Step 4 is complete, When the user continues, Then the summary shows one row per appointment, the date, clinic (or 'Link added by the clinic' for online) and the two FRD notes with the correct hours (24, or 1 for online).
- AC-2 Given 'Confirm booking', Then `scheduling.book` is called once with an Idempotency-Key and the dialog shows the booked screen only after the ERP returned `appointment`.
- AC-3 Given SLOT_TAKEN, Then 'That slot was just taken — pick another time' appears and the dialog returns to Step 4 with choices kept; nothing is shown as booked.
- AC-4 Given a paired booking, Then the booked screen says 'Booked for <date>' with 'Two appointments, back to back.' and lists both rows.
- AC-5 Given a single booking, Then it says 'The patient sees it in the app under Appointments.'
- AC-6 Given an online booking, Then the booked screen shows the 'Online — create the Google Meet / Zoom call outside FIXOBESE and add the link. The patient gets it by email.' text and the primary button 'Add meeting link'.
- AC-7 Given 'View details', Then the details dialog (ADM-055) opens; 'Done' closes and the Appointments list and counts refresh.
- AC-8 Given a network timeout on confirm, Then the user can retry with the same Idempotency-Key and a duplicate appointment is never created.
- AC-9 Given a user outside the clinic scope, Then the ERP answers 403 OUT_OF_SCOPE and no booking is made.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BOOK_SUMMARY_TITLE | Check your booking | Summary heading |
| ADMIN_BOOK_SUMMARY_APPOINTMENTS_LABEL | Appointments | Summary |
| ADMIN_BOOK_SUMMARY_DATE_LABEL | Date | Summary |
| ADMIN_BOOK_SUMMARY_CLINIC_LABEL | Clinic | Summary |
| ADMIN_BOOK_SUMMARY_VIDEO_LABEL | Video call | Summary |
| ADMIN_BOOK_SUMMARY_LINK_ADDED_BY_CLINIC | Link added by the clinic | Summary online |
| ADMIN_BOOK_SUMMARY_USES_LABEL | Uses | Summary |
| ADMIN_BOOK_SUMMARY_NOTE_NUTRITIONIST | The dietitian time is the first free slot after the doctor. If it changes, the patient is told in the app. | Notes |
| ADMIN_BOOK_SUMMARY_NOTE_WINDOW | The patient can change or cancel up to {hours} hours before. Within {hours} hours, they call the clinic. | Notes |
| ADMIN_BOOK_SUMMARY_NOTE_WINDOW_ONLINE | The patient can change or cancel up to {hours} hour before. Within {hours} hour, they call the clinic. | Notes online |
| ADMIN_BOOK_CONFIRM_BUTTON | Confirm booking | Summary button |
| ADMIN_BOOK_BOOKED_TITLE | Booked for {date} | Booked screen |
| ADMIN_BOOK_BOOKED_PAIRED | Two appointments, back to back. | Booked screen |
| ADMIN_BOOK_BOOKED_SINGLE | The patient sees it in the app under Appointments. | Booked screen |
| ADMIN_BOOK_BOOKED_ONLINE_NOTE | Online — create the Google Meet / Zoom call outside FIXOBESE and add the link. The patient gets it by email. | Booked screen |
| ADMIN_BOOK_ADD_LINK_BUTTON | Add meeting link | Booked screen |
| ADMIN_BOOK_VIEW_DETAILS_BUTTON | View details | Booked screen |
| ADMIN_BOOK_DONE_BUTTON | Done | Booked screen |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-063-01 | E2E | P0 | Complete Steps 1-4 | Reach summary | Rows, notes, hours correct (24/1) | AC-1 |
| TC-ADM-063-02 | E2E | P0 | Stub ERP ok | Confirm | Booked screen only after response | AC-2 |
| TC-ADM-063-03 | E2E | P0 | Stub SLOT_TAKEN | Confirm | Message and return to Step 4 | AC-3 |
| TC-ADM-063-04 | E2E | P1 | Combined booking | Confirm | Two rows + text | AC-4 |
| TC-ADM-063-05 | E2E | P1 | Single booking | Confirm | Single text | AC-5 |
| TC-ADM-063-06 | E2E | P1 | Online booking | Confirm | Online text and Add meeting link | AC-6 |
| TC-ADM-063-07 | E2E | P1 | Booked screen | View details; Done | Details dialog; list refreshed | AC-7 |
| TC-ADM-063-08 | API | P0 | Timeout then retry | Retry | Same key; one appointment | AC-8 |
| TC-ADM-063-09 | Authz | P0 | Clinic not in scope | Call book | 403, no booking | AC-9 |
| TC-ADM-063-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-18)** — Summary, Confirm booking and the booked screen built in `book-summary.tsx` and `POST /api/scheduling/book`. One Idempotency-Key per attempt; it is kept after a lost answer (network, timeout, server) and dropped after a definite refusal. SLOT_TAKEN and NO_NUTRITIONIST go back to Step 4 with the choices kept. The booked screen shows the paired row, the online note and Add meeting link, View details and Done; the Appointments list reloads and opens the details dialog. The after-counselling card, Today and patient page use the dialog without the two extra buttons for now. Tests: TC-ADM-063-01 to 11.

**Progress notes (2026-12-18, later)** — The booked screen's View details and Add meeting link buttons now work from every place that books (Appointments list, Today, patient page, After the counselling session), through `useBookingFollowUp` (`booking-follow-up.tsx`); before, only View details on the Appointments list was wired. Test TC-ADM-063-12 covers the hook; the four screens are wired and type-checked, not each clicked through.
