# ADM-055 — Appointment details dialog

| Field | Value |
| ----- | ----- |
| Epic | S1 Appointments list and details |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-050, ADM-052 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 5, 5.1, 5.2 |

**Description** — Dialog mirroring the app's 'Appointment details': patient name, ID and package under the title; practitioner card ('<Service> · In person / Online', status chip, full date 'Mon, 5 Oct 2026', '<time> · in 5 days · <length> min'); Clinic / Video call ('Video call · Google Meet · <link>' or 'Link not added yet'); Uses; Same day ('Dietitian · 11:30 · Hetal Parikh'); Booked by (Clinic or Patient (app)); Patient can change; Cancelled (who and reason); History (every booking, change, cancellation, outcome with who and when, e.g. 'Changed in the app: Tue 6 Oct · 10:00 → Thu 8 Oct · 10:30'). Actions: Change date or time, Cancel appointment (future booked visits), Add / Update the meeting link (online), Mark Completed / Didn't Attend (past booked visits), Call the patient (shows mobile, call is made outside the platform), Book another time (cancelled visits). Backed by `portal.scheduling.appointment`.

ERP guide vs FRD: `uses` is always null (packages not built, ERP B15-B18), so the Uses line and the package under the title are hidden until supplied; the ERP history `through` is portal|app|desk and `by` never contains an email (shows 'Staff' when unknown). The meeting link URL is shown only when the ERP returns it (front desk of the clinic).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Dialog layout, action visibility rules by status and time, history list, call-the-patient reveal of the mobile number, deep link `/appointments?appointment=<id>`. Out: The action dialogs themselves: ADM-056 outcome, ADM-064 change, ADM-065 cancel, ADM-072 link, ADM-063 'Book another time' re-uses booking steps.

**Acceptance criteria**
- AC-1 Given a booked future appointment, Then actions 'Change date or time' and 'Cancel appointment' are shown with the subtext 'The patient can also do this until <date · time>' or 'Only the clinic can change it now', and 'The visit goes back to the package' for cancel.
- AC-2 Given an online appointment, Then 'Add / Update the meeting link' is shown and the card shows 'Video call · Google Meet · <link>' when a link exists or 'Link not added yet'.
- AC-3 Given a past Booked/Moved appointment, Then 'Mark Completed' and 'Mark Didn't Attend' are shown and no change/cancel actions.
- AC-4 Given a cancelled appointment, Then 'Cancelled' shows who cancelled (Clinic or App) and the reason (or none) and 'Book another time' is offered.
- AC-5 Given history entries, Then each shows what happened, who (or 'Staff') and when, in time order, with from/to times for moves.
- AC-6 Given 'Call the patient' is chosen, Then the patient's mobile number (+91...) is shown and no call is placed by the platform.
- AC-7 Given the appointment is outside the user's clinics, Then the server answers 403 OUT_OF_SCOPE and the dialog shows the not-found state.
- AC-8 Given the user lacks `appointment.book`, Then action buttons are not shown even though the details are readable (server rejects replayed writes).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_APPT_DETAILS_TITLE | Appointment details | Dialog title |
| ADMIN_APPT_DETAILS_LENGTH | {time} · {relative} · {minutes} min | Practitioner card |
| ADMIN_APPT_DETAILS_VIDEO_CALL | Video call · {provider} · {link} | Clinic / video call row |
| ADMIN_APPT_DETAILS_LINK_NOT_ADDED | Link not added yet | Clinic / video call row |
| ADMIN_APPT_DETAILS_USES_LABEL | Uses | Uses row |
| ADMIN_APPT_DETAILS_SAME_DAY_LABEL | Same day | Paired row |
| ADMIN_APPT_DETAILS_BOOKED_BY_LABEL | Booked by | Row label |
| ADMIN_APPT_DETAILS_BOOKED_BY_PATIENT | Patient (app) | Row value |
| ADMIN_APPT_DETAILS_CANCELLED_LABEL | Cancelled | Row label |
| ADMIN_APPT_DETAILS_CANCELLED_BY | Cancelled by {who} | Row value |
| ADMIN_APPT_DETAILS_HISTORY_TITLE | History | Section |
| ADMIN_APPT_DETAILS_HISTORY_MOVED | Changed in the {through}: {from} → {to} | History item |
| ADMIN_APPT_DETAILS_CHANGE_BUTTON | Change date or time | Action |
| ADMIN_APPT_DETAILS_CHANGE_SUB_PATIENT | The patient can also do this until {datetime} | Action subtext |
| ADMIN_APPT_DETAILS_CHANGE_SUB_CLINIC | Only the clinic can change it now | Action subtext |
| ADMIN_APPT_DETAILS_CANCEL_BUTTON | Cancel appointment | Action |
| ADMIN_APPT_DETAILS_CANCEL_SUB | The visit goes back to the package | Action subtext |
| ADMIN_APPT_DETAILS_LINK_BUTTON | Add / Update the meeting link | Action |
| ADMIN_APPT_DETAILS_COMPLETED_BUTTON | Mark Completed | Action |
| ADMIN_APPT_DETAILS_DID_NOT_ATTEND_BUTTON | Mark Didn't Attend | Action |
| ADMIN_APPT_DETAILS_CALL_BUTTON | Call the patient | Action |
| ADMIN_APPT_DETAILS_BOOK_AGAIN_BUTTON | Book another time | Action |
| ADMIN_APPT_DETAILS_STAFF_FALLBACK | Staff | History actor |
| existing: COMMON_BUTTON_CLOSE | (existing value) | Dialog close |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-055-01 | E2E | P0 | Future booked in-person visit | Open details | Change and Cancel actions with FRD subtexts | AC-1 |
| TC-ADM-055-02 | Component | P1 | Online visit with/without link | Render both | Video call row / 'Link not added yet'; link action present | AC-2 |
| TC-ADM-055-03 | Component | P0 | Past booked visit | Render | Outcome buttons only | AC-3 |
| TC-ADM-055-04 | Component | P1 | Cancelled by clinic with reason | Render | Who + reason + Book another time | AC-4 |
| TC-ADM-055-05 | Component | P1 | History with moved entry | Render | Entries in order; 'Staff' fallback | AC-5 |
| TC-ADM-055-06 | Component | P2 | Click Call the patient | Click | Mobile shown, no tel: action required | AC-6 |
| TC-ADM-055-07 | Authz | P0 | Appointment of another clinic | Open by id | 403 -> not-found state | AC-7 |
| TC-ADM-055-08 | Authz | P0 | Role with only appointment.view | Open details; replay move API | Buttons hidden; server 403 | AC-8 |
| TC-ADM-055-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — `AppointmentDetailsDialog`, opened from a Details button on each row; the open visit is in the URL (`?appointment=<id>`), so a link opens it. Reads `scheduling.appointment` through `GET /api/appointments/<id>` (out of scope = 404, shown as the not-found text). Shows the patient, the practitioner card (service and name, In person / Online, status chip, full date 'Tue, 15 Dec 2099', '11:00 AM · in 5 days · 30 min'), the clinic or the video call row ('Link not added yet'; the URL only when the ERP sends it), the paired visit, booked by, who cancelled and why, and the history in time order ('Changed in the app: 15 Dec · 11:00 AM → 17 Dec · 11:00 AM · Staff'). 'Call the patient' reveals the mobile number; nothing is dialled. Outcome buttons need `appointment.book` and a visit that has started. Not built yet (they belong to other tasks): Change date or time (ADM-064), Cancel appointment (ADM-065), Add / Update the meeting link (ADM-072) and Book another time (ADM-063), so their buttons and the 'patient can also do this until' lines are not drawn. `uses` and the package line are hidden (ERP gives null). Not checked in a browser.

**Progress notes (2026-12-16, guide v3)** — The details dialog shows "Package use" from `uses`. `book` refusals `NO_VISITS_LEFT` and `PAIR_REQUIRED` are mapped in `failScheduling` and `refusalText` for the booking dialog (ADM-063). TC-ADM-055-13.
