# ADM-064 — Change date or time of an appointment

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (slot list needs B36, typed time until then) |
| Depends on | ADM-055, ADM-060, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 6, 5.2, 12 |

**Description** — Staff can change at any time, including inside the patient's window. Layout of the app's 'Change date or time': 'Currently <day date · time>' with 'The patient can change it until <date · time>' or 'Inside the patient's 24-hour window — only the clinic can change it now'; date strip of the next 7 clinic days starting today; 'Available on <day>' slots; 'Confirm new time' stays disabled until a slot is chosen. Dietitian note for paired visits: 'The dietitian slot moves with this visit → <new time> with <dietitian>'. Confirm calls `portal.scheduling.move` (`appointment`, `starts_at`; same doctor, mode and type), marks the appointment Moved, adds 'Moved by the clinic: <old> → <new>' to the history, moves the paired dietitian half and tells the patient ('Your appointment has moved'). Online visits keep their link and it is re-sent with the new time. 'Back' returns without changes.

ERP guide vs FRD: until free slots exist (B36) the time is typed (as in ADM-060). The response may carry `paired` (dietitian moved, or the old one cancelled) and `rebooked`; the UI must show what happened to the dietitian. Sending no Idempotency-Key lets a retry fail with 422 'same time', so a key is always sent.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Dialog, current time text, new time entry, paired note, result messages, history refresh. Out: Cancel (ADM-065).

**Acceptance criteria**
- AC-1 Given a future Booked/Moved appointment, Then 'Change date or time' opens with 'Currently <day date · time>' and the patient-window sentence (inside or outside the window as computed from the booking rules).
- AC-2 Given no new time chosen, or the same time as now, Then 'Confirm new time' is disabled (and a replay returns 422 `fields.starts_at`).
- AC-3 Given 'Confirm new time', Then `scheduling.move` is called with an Idempotency-Key and on success the status shows Moved and the history shows 'Moved by the clinic: <old> → <new>' after the server confirmed.
- AC-4 Given a paired visit, Then the dialog shows 'The dietitian slot moves with this visit → <new time> with <dietitian>' and after saving the result `paired`/`rebooked` is reflected (moved, or old one cancelled and a new one booked).
- AC-5 Given an online visit, Then the text tells the staff that the meeting link is kept and re-sent with the new time.
- AC-6 Given SLOT_TAKEN or NO_NUTRITIONIST, Then the mapped message appears and nothing changes.
- AC-7 Given VISIT_NOT_OPEN (cancelled or completed meanwhile), Then the mapped message is shown and the details refresh.
- AC-8 Given the user chooses 'Back', Then the details dialog returns with no change.
- AC-9 Given a user without `appointment.book` or outside clinic scope, Then buttons are hidden and the server returns 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_MOVE_TITLE | Change date or time | Dialog title |
| ADMIN_MOVE_CURRENTLY | Currently {datetime} | Dialog |
| ADMIN_MOVE_WINDOW_OPEN | The patient can change it until {datetime} | Dialog |
| ADMIN_MOVE_WINDOW_CLOSED | Inside the patient's {hours}-hour window — only the clinic can change it now | Dialog |
| ADMIN_MOVE_AVAILABLE_ON | Available on {day} | Slots heading |
| ADMIN_MOVE_NUTRITIONIST_NOTE | The dietitian slot moves with this visit → {time} with {dietitian} | Paired note |
| ADMIN_MOVE_ONLINE_NOTE | The meeting link is kept and sent again with the new time. | Online note |
| ADMIN_MOVE_CONFIRM_BUTTON | Confirm new time | Button |
| ADMIN_MOVE_BACK_BUTTON | Back | Button |
| ADMIN_MOVE_DONE_TOAST | Your appointment has moved | Toast after server OK (FRD push text reused) |
| ADMIN_MOVE_HISTORY_ENTRY | Moved by the clinic: {from} → {to} | History |
| ADMIN_MOVE_SAME_TIME_ERROR | Choose a different time. | Validation |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-064-01 | E2E | P0 | Future appointment | Open Change | Currently + window text | AC-1 |
| TC-ADM-064-02 | Component | P0 | Same time chosen | Check button | Disabled | AC-2 |
| TC-ADM-064-03 | E2E | P0 | Choose new time | Confirm | Moved status and history entry after server OK | AC-3 |
| TC-ADM-064-04 | E2E | P1 | Paired visit | Change | Note + paired result reflected | AC-4 |
| TC-ADM-064-05 | Component | P2 | Online visit | Open | Link-kept note | AC-5 |
| TC-ADM-064-06 | API | P1 | SLOT_TAKEN; NO_NUTRITIONIST | Confirm | Mapped messages; no change | AC-6 |
| TC-ADM-064-07 | API | P1 | Visit cancelled meanwhile | Confirm | VISIT_NOT_OPEN, refreshed | AC-7 |
| TC-ADM-064-08 | E2E | P2 | Open then Back | Click Back | No change | AC-8 |
| TC-ADM-064-09 | Authz | P0 | Out-of-scope appointment; no appointment.book | Replay move | 403 | AC-9 |
| TC-ADM-064-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — 'Change date or time' in the details dialog for a Booked or Moved visit that has not started (with `appointment.book`), with the subtext 'The patient can also do this until …' or 'Only the clinic can change it now'. The panel shows 'Currently …', the patient-window sentence (1 h online, 24 h in person), the next open days from `free_days` and the free times of the chosen day from `free_slots` (taken and past ones disabled, the current time disabled), so the typed time of the task is not needed: the visit's own `service` is the `appointment_type` the ERP wants, and the practitioner, clinic and mode come from the visit. Confirm new time is disabled until a free time is chosen; it sends the time exactly as the ERP gave it (UTC) with an Idempotency-Key (kept on a network failure, new after a refusal or a different choice), and the dialog shows the toast, reloads the visit and the list (status Moved, history entry). A paired dietitian: a note before saving ('The dietitian visit moves with this one.', without the new time, which the ERP only knows after the move) and, after saving, 'A different dietitian was booked right after the new time.' or 'The earlier dietitian visit was cancelled.' Online visits show 'The meeting link is kept and sent again with the new time.' SLOT_TAKEN, NO_NUTRITIONIST, VISIT_NOT_OPEN and CONFLICT show their own text and the visit is read again. The routes `GET /api/scheduling/free-days` and `free-slots` are the ones ADM-061 will reuse. Not tried against the real ERP (it moves visits).

**Progress notes (2026-12-18, later)** — Change date or time kept the Idempotency-Key only when the error had no code, but a network failure carries a code (its kind), so a retry after a lost answer sent a new key. Now the key is kept after a network failure, timeout or server error and dropped after a refusal, the same rule as the booking confirm (`outcomeUnknown` in `appointment-actions.tsx`). Test TC-ADM-064-10.
