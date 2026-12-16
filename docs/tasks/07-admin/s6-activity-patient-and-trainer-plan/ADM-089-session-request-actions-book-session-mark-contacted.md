# ADM-089 — Session request actions: book session, mark contacted, close with note

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B29; Session dates screen specs E1/E2 missing (OD-10) |
| Depends on | ADM-088, TRN-028 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 4.2 |

**Description** — Row actions of the queue. 'Book session' opens the personal trainer's session dates for the patient (the existing Session dates screen, TRN-028 / OD-10) with the patient selected; 'Mark contacted' sets status Contacted; 'Close' sets status Closed and asks for a short note (mandatory? the FRD says 'asks for a short note'). Status 'Session booked' is set when a session is booked (by the ERP or by the action; Open question 49).

Open question 50: is the close note mandatory and what is its maximum length (proposal: mandatory, 300 characters like call-back notes)? Idempotency applies to each status change.

**Scope** — In: Three actions, close dialog, hand-off to Session dates, status refresh, audit. Out: Session dates screen.

**Acceptance criteria**
- AC-1 Given a New or Contacted request, Then 'Book session', 'Mark contacted' and 'Close' are offered; given Session booked or Closed, none are.
- AC-2 Given 'Mark contacted', Then the status becomes Contacted after the server confirmed.
- AC-3 Given 'Close', Then a dialog asks for a short note; Save is disabled when the note is empty or over the limit; the status becomes Closed after the server confirmed.
- AC-4 Given 'Book session', Then the Session dates screen opens with the patient selected and returns to the queue afterwards.
- AC-5 Given a request already closed by someone else, Then a mapped message is shown and the row refreshes.
- AC-6 Given a double click, Then a single request is sent (idempotency key).
- AC-7 Given a user without the capability or another clinic's request, Then the server returns 403 and the actions are hidden.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_TRAINER_REQUESTS_BOOK_BUTTON | Book session | Row action |
| ADMIN_TRAINER_REQUESTS_CONTACTED_BUTTON | Mark contacted | Row action |
| ADMIN_TRAINER_REQUESTS_CLOSE_BUTTON | Close | Row action |
| ADMIN_TRAINER_REQUESTS_CLOSE_TITLE | Close request | Dialog title |
| ADMIN_TRAINER_REQUESTS_CLOSE_NOTE_LABEL | Note | Field |
| ADMIN_TRAINER_REQUESTS_CLOSE_NOTE_ERROR | Add a short note (up to 300 characters). | Validation |
| ADMIN_TRAINER_REQUESTS_CLOSED_TOAST | Request closed | Toast after server OK |
| ADMIN_TRAINER_REQUESTS_CONTACTED_TOAST | Marked as contacted | Toast after server OK |
| ADMIN_TRAINER_REQUESTS_ALREADY_CLOSED | This request is already closed. | Conflict |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-089-01 | Component | P0 | One per status | Render | Actions only for open | AC-1 |
| TC-ADM-089-02 | E2E | P1 | New request | Mark contacted | Contacted after server OK | AC-2 |
| TC-ADM-089-03 | Component | P0 | Empty/301-char note | Close | Save disabled | AC-3 |
| TC-ADM-089-04 | E2E | P1 | Request | Book session | Session dates with patient | AC-4 |
| TC-ADM-089-05 | API | P1 | Closed elsewhere | Close | Mapped message | AC-5 |
| TC-ADM-089-06 | Component | P2 | Double click | Click twice | One request | AC-6 |
| TC-ADM-089-07 | Authz | P0 | No capability; foreign clinic | Replay | 403 | AC-7 |
| TC-ADM-089-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `session_requests` (B29). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Row actions use the three B29 endpoints with an Idempotency-Key each: Mark contacted (New only), Mark session booked (the ERP's interim button, replaces the Book session hand-off until the Session dates screen exists) and Close with a required note of up to 300 characters. A row changes only from the ERP's answer; SESSION_REQUEST_NOT_OPEN shows a mapped message with the status and reloads.
