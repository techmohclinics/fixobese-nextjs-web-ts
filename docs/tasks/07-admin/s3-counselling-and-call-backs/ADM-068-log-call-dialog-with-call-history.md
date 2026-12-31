# ADM-068 — Log call dialog with call history

| Field | Value |
| ----- | ----- |
| Epic | S3 Counselling sessions and call-backs |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-066, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 2.3 |

**Description** — 'Log call' opens a dialog: Outcome (mandatory; 'Reached — booking the session', 'No answer — try again', 'Asked to call later', 'Not interested'; the em dash U+2014 must match exactly) and Note (optional, max 300, e.g. 'Shared the charges; wants a Saturday slot'). The Save button stays disabled until an outcome is chosen. Result: the request status becomes Called, Not reachable, Call later or Closed respectively; earlier calls are listed in the dialog (from `portal.scheduling.callback_details` `call_log[]`: called_at, called_by, outcome, note). Choosing 'Reached — booking the session' opens 'Book counselling session' straight away (ADM-069). Backed by `portal.scheduling.log_call` (capability `callback.work`; CALLBACK_NOT_OPEN when the request is already Session booked or Closed).

ERP guide: `called_by` is the staff e-mail, not a display name, while the appointment history never shows e-mails. Open question 21: show the e-mail, the name or 'Staff'? Proposal: 'Staff' until the ERP returns a name.

**Scope** — In: Dialog, outcome radios, note, history list, status update, hand-off to booking. Out: Booking dialog (ADM-069).

**Acceptance criteria**
- AC-1 Given the dialog opens, Then Save is disabled and the four outcomes are listed with the exact FRD texts.
- AC-2 Given an outcome is chosen, Then Save is enabled; the Note is optional and stops at 300 characters (error and disabled Save above).
- AC-3 Given Save, Then `log_call` is called with an Idempotency-Key and the row status becomes Called, Not reachable, Call later or Closed for the four outcomes in that order, only after the server confirmed.
- AC-4 Given the request has earlier calls, Then they are listed in the dialog with date and time, outcome, note and who called.
- AC-5 Given 'Reached — booking the session' is saved, Then the 'Book counselling session' dialog opens for the same request.
- AC-6 Given CALLBACK_NOT_OPEN, Then the dialog shows the mapped message with the current status and the row refreshes.
- AC-7 Given a validation error on the note, Then it is shown under the field.
- AC-8 Given a user without `callback.work`, Then the action is hidden and the server returns 403; an out-of-clinic request id gives the not-found state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_LOGCALL_TITLE | Log call | Dialog title |
| ADMIN_LOGCALL_OUTCOME_LABEL | Outcome | Field |
| ADMIN_LOGCALL_OUTCOME_REACHED | Reached — booking the session | Option |
| ADMIN_LOGCALL_OUTCOME_NO_ANSWER | No answer — try again | Option |
| ADMIN_LOGCALL_OUTCOME_CALL_LATER | Asked to call later | Option |
| ADMIN_LOGCALL_OUTCOME_NOT_INTERESTED | Not interested | Option |
| ADMIN_LOGCALL_NOTE_LABEL | Note | Field |
| ADMIN_LOGCALL_NOTE_PLACEHOLDER | Shared the charges; wants a Saturday slot | Placeholder |
| ADMIN_LOGCALL_PREVIOUS_TITLE | Earlier calls | History heading |
| ADMIN_LOGCALL_PREVIOUS_EMPTY | No calls logged yet | History empty |
| ADMIN_LOGCALL_SAVED_TOAST | Call logged | Toast after server OK |
| ADMIN_LOGCALL_OUTCOME_ERROR | Choose an outcome. | Validation |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-068-01 | Component | P0 | Open dialog | Observe | Save disabled; 4 options exact | AC-1 |
| TC-ADM-068-02 | Component | P1 | 301 chars note | Type | Error and Save disabled | AC-2 |
| TC-ADM-068-03 | E2E | P0 | New request | Log each outcome in turn (4 requests) | Statuses Called/Not reachable/Call later/Closed | AC-3 |
| TC-ADM-068-04 | Component | P1 | Request with 2 calls | Open | Two entries | AC-4 |
| TC-ADM-068-05 | E2E | P0 | Open request | Save Reached | Book counselling session dialog opens | AC-5 |
| TC-ADM-068-06 | API | P1 | Request closed elsewhere | Save | Mapped message; row refreshed | AC-6 |
| TC-ADM-068-07 | API | P2 | Stub 422 note | Save | Error under note | AC-7 |
| TC-ADM-068-08 | Authz | P0 | Request of another clinic; no callback.work | Call | 403/not-found | AC-8 |
| TC-ADM-068-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — 'Log call' dialog: four outcomes with the exact ERP texts (em dash), optional note with a 300-character counter, Save disabled until an outcome is chosen, earlier calls from `callback_details` (date, outcome, note, 'Staff' — the e-mail is never sent to the browser, open question 21). `POST /api/callbacks/<id>/log-call` sends the key; the list reloads after the ERP confirmed, and CALLBACK_NOT_OPEN shows 'This request is already <status>.' and reloads. Not done: the hand-off to 'Book counselling session' after 'Reached' (AC-5), which needs ADM-069. Not tried against the real ERP (it logs calls).
