# ADM-056 — Record outcome: Completed or Didn't Attend, with correction

| Field | Value |
| ----- | ----- |
| Epic | S1 Appointments list and details |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-055, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 5.2, 1.3, 12 |

**Description** — From the details dialog of a past Booked/Moved/Awaiting Outcome appointment, staff choose 'Completed' or 'Didn't Attend'; the outcome is saved and added to the history. Backed by `portal.scheduling.record_outcome` (capability `appointment.book`). To correct an already recorded outcome the UI sends `replaces` (the outcome currently shown); equal values give 422 `fields.outcome`. Didn't Attend still counts against the package and is shown to the patient as 'Missed'. No notification is sent to the patient (ERP).

Open question 9: can staff correct an outcome (Completed to Didn't Attend and back)? The FRD is silent; the ERP supports it with `replaces`. Proposal: allow for 7 days after the visit, BA to confirm or choose another window.

**Scope** — In: Two buttons with confirmation, correction flow, status chip update, history entry, audit trail (ERP). Out: Practitioner 'mark attended' (SHR-010).

**Acceptance criteria**
- AC-1 Given a past Booked visit, When the user chooses 'Completed' and confirms, Then the ERP is called with outcome Completed and the status chip becomes Completed only after the server confirms.
- AC-2 Given the same flow with 'Didn't Attend', Then the status becomes 'Didn't Attend' and the history lists the entry with who and when.
- AC-3 Given the visit has not started yet (VISIT_NOT_STARTED), Then the outcome buttons are not offered and a replayed call shows the mapped message.
- AC-4 Given the visit already has an outcome and the user picks the other one, Then the request carries `replaces` with the currently shown outcome and, on success, the history shows the correction.
- AC-5 Given OUTCOME_RECORDED because someone else recorded it meanwhile, Then the UI shows the mapped message with the current outcome and refreshes the dialog.
- AC-6 Given VISIT_NOT_OPEN (cancelled), Then the dialog shows the mapped message and no outcome buttons.
- AC-7 Given a double click on the button, Then only one request is sent (same Idempotency-Key) and one history entry exists.
- AC-8 Given a user without `appointment.book`, Then the buttons are absent and the server returns 403 on replay.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OUTCOME_TITLE | Record outcome | Dialog title |
| ADMIN_OUTCOME_COMPLETED_BUTTON | Completed | Choice |
| ADMIN_OUTCOME_DID_NOT_ATTEND_BUTTON | Didn't attend | Choice |
| ADMIN_OUTCOME_CONFIRM_BUTTON | Save outcome | Dialog confirm |
| ADMIN_OUTCOME_SAVED_TOAST | Outcome saved | Toast after server confirmation |
| ADMIN_OUTCOME_CORRECT_HELPER | This visit is already marked {current}. Saving will change it to {new}. | Correction helper |
| existing: ADMIN_SCHED_ERROR_OUTCOME_RECORDED | (ADM-050) | Conflict |
| existing: COMMON_BUTTON_CANCEL | (existing value) | Dialog cancel |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-056-01 | E2E | P0 | Past booked visit | Choose Completed, confirm | Chip Completed after server OK; history entry | AC-1 |
| TC-ADM-056-02 | E2E | P0 | Past booked visit | Choose Didn't Attend | Status Didn't Attend + history | AC-2 |
| TC-ADM-056-03 | API | P1 | Future visit | Call record_outcome | VISIT_NOT_STARTED message | AC-3 |
| TC-ADM-056-04 | E2E | P1 | Visit marked Completed | Change to Didn't Attend | `replaces`=Completed sent; correction in history | AC-4 |
| TC-ADM-056-05 | API | P1 | Another user recorded outcome | Submit | OUTCOME_RECORDED text with current value; dialog refreshed | AC-5 |
| TC-ADM-056-06 | API | P1 | Cancelled visit | Open and try | VISIT_NOT_OPEN, no buttons | AC-6 |
| TC-ADM-056-07 | Component | P1 | Slow network | Double click | One request | AC-7 |
| TC-ADM-056-08 | Authz | P0 | Practitioner without appointment.book | Replay API | 403 | AC-8 |
| TC-ADM-056-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Record outcome inside the details dialog: 'Mark Completed' / 'Mark Didn't Attend' on a visit that has started and is Booked, Moved or Awaiting Outcome, then a confirm panel with Save outcome. `POST /api/appointments/<id>/outcome` calls `record_outcome` with the browser's Idempotency-Key (one per attempt, kept on a network failure, reset after an ERP refusal), so a double click is one request. On a visit already Completed or Didn't Attend the other outcome is offered with the 'already marked X, saving will change it to Y' text and `replaces`. Success shows the toast and reloads the visit and the list; VISIT_NOT_OPEN, VISIT_NOT_STARTED and OUTCOME_RECORDED (with the current outcome) show their own text and refresh the visit. The shared ERP error mapping is `src/lib/scheduling-errors.ts` (part of ADM-050, which still needs the other writes). The 7-day correction window of the task is not applied: the ERP decides (open question 9). Not tried against the real ERP (it records outcomes).
