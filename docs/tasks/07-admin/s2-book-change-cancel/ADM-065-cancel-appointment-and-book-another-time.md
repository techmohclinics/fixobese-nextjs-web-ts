# ADM-065 — Cancel appointment and Book another time

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-055, ADM-060, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 7, 5.2, 12 |

**Description** — Layout of the app's 'Cancel appointment'. 'Why is it being cancelled? (Optional)' single choice: app reasons 'Something came up', 'I want a different time', 'I no longer need it', 'Any other reason'; clinic-only reasons 'Doctor unavailable', 'Clinic closed that day'. Text 'The visit goes back to the package' (for example '<First name> will have 2 of 3 endocrinologist visits again. The dietitian slot booked with it (11:30) is cancelled too.'; for the trial 'The dietitian trial is available again.'). Buttons 'Cancel appointment' and 'Keep it'. Calls `portal.scheduling.cancel` (cancels the paired dietitian slot, records who and why, removes the meeting link, tells the patient 'Appointment cancelled by the clinic'). 'Book another time' on a cancelled appointment opens booking at Step 4 with the same patient, clinic, service, practitioner and mode.

ERP guide: cancelling only the dietitian half cancels just that slot and leaves the doctor's; a repeat cancel returns VISIT_NOT_OPEN. The 'visits left again' text needs packages (B15-B18) and is replaced by the generic sentence until then.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Reason select, explanatory text, confirm, results, Book another time shortcut. Out: Package counts (ADM-079).

**Acceptance criteria**
- AC-1 Given a future Booked/Moved appointment, Then 'Cancel appointment' opens with the optional reason list containing the four app reasons and the clinic-only 'Doctor unavailable' and 'Clinic closed that day'.
- AC-2 Given no reason is chosen, Then the cancel button is still enabled (optional) and the request is sent without `reason`.
- AC-3 Given a paired visit, Then the text says the dietitian slot at that time is cancelled too, and after saving both rows show Cancelled.
- AC-4 Given the user confirms, Then `scheduling.cancel` is called with an Idempotency-Key and the status shows Cancelled only after the server confirmed; the cancelled block shows who cancelled and the reason.
- AC-5 Given 'Keep it', Then the details dialog returns with no change.
- AC-6 Given a second cancel (repeat or retry after success), Then VISIT_NOT_OPEN is mapped to a friendly message and no error is thrown.
- AC-7 Given a cancelled appointment, Then 'Book another time' opens booking at Step 4 with patient, clinic, service, practitioner and mode preselected.
- AC-8 Given a user without `appointment.book` or an out-of-scope appointment, Then the action is hidden and the server answers 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CANCEL_TITLE | Cancel appointment | Dialog title |
| ADMIN_CANCEL_REASON_LABEL | Why is it being cancelled? (Optional) | Field |
| ADMIN_CANCEL_REASON_CAME_UP | Something came up | Option |
| ADMIN_CANCEL_REASON_DIFFERENT_TIME | I want a different time | Option |
| ADMIN_CANCEL_REASON_NO_NEED | I no longer need it | Option |
| ADMIN_CANCEL_REASON_OTHER | Any other reason | Option |
| ADMIN_CANCEL_REASON_DOCTOR_UNAVAILABLE | Doctor unavailable | Option (clinic only) |
| ADMIN_CANCEL_REASON_CLINIC_CLOSED | Clinic closed that day | Option (clinic only) |
| ADMIN_CANCEL_BACK_TO_PACKAGE | The visit goes back to the package | Explanation |
| ADMIN_CANCEL_NUTRITIONIST_ALSO | The dietitian slot booked with it ({time}) is cancelled too. | Explanation (paired) |
| ADMIN_CANCEL_CONFIRM_BUTTON | Cancel appointment | Button |
| ADMIN_CANCEL_KEEP_BUTTON | Keep it | Button |
| ADMIN_CANCEL_DONE_TOAST | Appointment cancelled | Toast after server OK |
| ADMIN_CANCEL_ALREADY_CANCELLED | This appointment is already cancelled. | Info for VISIT_NOT_OPEN |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-065-01 | Component | P0 | Future appointment | Open Cancel | Six reasons present | AC-1 |
| TC-ADM-065-02 | API | P1 | No reason | Confirm | Request has no reason | AC-2 |
| TC-ADM-065-03 | E2E | P0 | Paired visit | Cancel | Both rows Cancelled | AC-3 |
| TC-ADM-065-04 | E2E | P0 | Single visit | Confirm | Cancelled after server OK; who/reason shown | AC-4 |
| TC-ADM-065-05 | E2E | P2 | Open then Keep it | Click | No change | AC-5 |
| TC-ADM-065-06 | API | P1 | Repeat cancel | Replay | VISIT_NOT_OPEN friendly message | AC-6 |
| TC-ADM-065-07 | E2E | P1 | Cancelled appointment | Click Book another time | Step 4 with values preset | AC-7 |
| TC-ADM-065-08 | Authz | P0 | Foreign appointment; no appointment.book | Replay cancel | 403 | AC-8 |
| TC-ADM-065-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — 'Cancel appointment' in the details dialog for a Booked or Moved visit that has not started: the optional reason (the four app reasons and Doctor unavailable, Clinic closed that day), 'The visit goes back to the package.' (the visits-left sentence needs packages), a paired-dietitian sentence ('… booked with it (11:45 AM) is cancelled too.'), Cancel appointment and Keep it. `POST /api/appointments/<id>/cancel` sends the reason only when chosen, with an Idempotency-Key; the toast and the Cancelled status (with who and why) show after the ERP confirmed. A repeat cancel (VISIT_NOT_OPEN) shows 'This appointment can no longer be changed.' and the visit is read again. Not done: 'Book another time' on a cancelled visit (AC-7), which needs the booking steps 2 to 4 (ADM-058 to ADM-063). Not tried against the real ERP (it cancels visits).

**Progress notes (2026-12-18, later)** — Cancel appointment had the same key rule and the same fix. Test TC-ADM-065-07.
