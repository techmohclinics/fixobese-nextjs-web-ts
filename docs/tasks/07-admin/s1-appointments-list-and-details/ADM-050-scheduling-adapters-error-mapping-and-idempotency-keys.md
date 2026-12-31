# ADM-050 — Scheduling adapters, error mapping and idempotency keys

| Field | Value |
| ----- | ----- |
| Epic | S1 Appointments list and details |
| Portal | Admin / Support |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-001, SHR-011 (shared scheduling adapter base) |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 3, 4, 6, 7, 12 (plus ERP guide scheduling endpoints) |

**Description** — Server-side typed adapters for every scheduling and call-back endpoint the Admin portal calls: `portal.scheduling.appointments`, `day_view`, `appointment`, `book`, `book_counselling`, `after_counselling`, `nutritionist_after`, `move`, `cancel`, `record_outcome`, `set_meeting_link`, `callbacks_list`, `callback_details`, `add_callback`, `log_call`. SHR-011 already owns the read adapters shared with other portals; this task adds the admin-only writes, one `Idempotency-Key` per user action (generated when the dialog opens, reused on retry, new key after an edit), and the single mapping from ERP domain error codes to label keys (SLOT_TAKEN, NO_NUTRITIONIST, VISIT_NOT_OPEN, VISIT_NOT_STARTED, OUTCOME_RECORDED, NOT_ONLINE, NO_MEETING_LINK, CALLBACK_NOT_OPEN, RATE_LIMITED, CONFLICT). Raw ERP messages are never shown. ERP guide wins over the FRD where they differ (see ADM-060, ADM-061).

Open question 1: the ERP guide uses SLOT_TAKEN for many unrelated causes (unknown practitioner, closed day, wrong mode, past time). Until the ERP adds `details.reason` the UI can only show the FRD message 'That slot was just taken — pick another time'. Open question 2: the FRD gives wording only for SLOT_TAKEN and NO_NUTRITIONIST; the wording of the other error messages below is a proposal for BA approval.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Adapter functions, zod response schemas, error-code to label-key table, idempotency-key helper, in-memory stub for tests, 429 `details.retry_in` handling. Out: Screens (ADM-051 onwards); call-back screens' own validation (ADM-066 to ADM-069).

**Acceptance criteria**
- AC-1 Given any adapter call, When the ERP answers 401/403/405/422/500/503, Then the shared error mapping returns a label key (ERR_FORBIDDEN, ERR_VALIDATION, ERR_SERVER ...) and the raw ERP message is never returned to the browser.
- AC-2 Given `scheduling.book` returns 409 SLOT_TAKEN, Then the adapter returns key ADMIN_SCHED_ERROR_SLOT_TAKEN with the text 'That slot was just taken — pick another time'.
- AC-3 Given 409 NO_NUTRITIONIST, VISIT_NOT_OPEN, VISIT_NOT_STARTED, OUTCOME_RECORDED (with `details.current`), NOT_ONLINE, NO_MEETING_LINK or CALLBACK_NOT_OPEN (with `details.status`), Then each maps to its own label key and the `details` value is exposed to the caller for the message placeholder.
- AC-4 Given a write action, When the dialog opens, Then one Idempotency-Key is created and sent on every retry of that action; Given the user edits any field after a failure, Then a new key is created.
- AC-5 Given 429 RATE_LIMITED with `details.retry_in`, Then the caller receives ERR_RATE_LIMITED with the seconds value and no automatic retry happens.
- AC-6 Given an out-of-scope or unknown id, Then the ERP 403 OUT_OF_SCOPE is returned to the UI as the same 'not found' answer as an unknown id (no leak of existence).
- AC-7 Given a mutation, Then the UI layer gets success only after the ERP confirmed it; a timeout leaves the state 'unknown' and the caller must refetch before showing success.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_SCHED_ERROR_SLOT_TAKEN | That slot was just taken — pick another time | Booking and change-time dialogs |
| ADMIN_SCHED_ERROR_NO_NUTRITIONIST | No dietitian free right after — pick another time | Booking dialog step 4 |
| ADMIN_SCHED_ERROR_VISIT_NOT_OPEN | This appointment can no longer be changed. | Change, cancel, outcome, link dialogs (proposal) |
| ADMIN_SCHED_ERROR_VISIT_NOT_STARTED | This appointment has not started yet. | Outcome dialog (proposal) |
| ADMIN_SCHED_ERROR_OUTCOME_RECORDED | An outcome is already recorded: {current}. | Outcome dialog (proposal) |
| ADMIN_SCHED_ERROR_NOT_ONLINE | This appointment is not an online visit. | Meeting link (proposal) |
| ADMIN_SCHED_ERROR_CALLBACK_NOT_OPEN | This request is already {status}. | Call-back actions (proposal) |
| existing: ERR_RATE_LIMITED | (existing value) | 429 answers |
| existing: ERR_CONFLICT | (existing value) | 409 CONFLICT retry advice |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-050-01 | API | P0 | Stub ERP returns each domain code | Call each adapter write against the stub | Mapped label key and placeholder values returned; no raw text | AC-1, AC-2, AC-3 |
| TC-ADM-050-02 | Unit | P0 | Idempotency helper | Open dialog, submit twice, edit a field, submit again | Same key twice, new key after the edit | AC-4 |
| TC-ADM-050-03 | API | P1 | Stub returns 429 retry_in 40 | Call book | ERR_RATE_LIMITED with 40, no second call | AC-5 |
| TC-ADM-050-04 | Authz | P0 | Patient outside the user's clinics | Call appointment and move for that patient | Same answer as for a non-existent id | AC-6 |
| TC-ADM-050-05 | API | P1 | Stub delays then times out | Call move | Result 'unknown', no success returned, refetch triggered | AC-7 |
| TC-ADM-050-06 | Unit | P2 | Error table | Iterate all codes | Every code in ERP-ENDPOINTS 'Domain error codes' has a key | AC-3 |
| TC-ADM-050-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — The scheduling adapters are in place as routes under `src/app/api/appointments` and `src/app/api/scheduling` (appointments, day_view, appointment, free_days, free_slots, move, cancel, record_outcome, set_meeting_link), each with the Idempotency-Key forwarded. `src/lib/scheduling-errors.ts` maps every domain refusal (SLOT_TAKEN, NO_NUTRITIONIST, VISIT_NOT_OPEN, VISIT_NOT_STARTED, OUTCOME_RECORDED, NOT_ONLINE, NO_MEETING_LINK, CALLBACK_NOT_OPEN) to a 409 with its lower-case code and the one value the text needs, OUT_OF_SCOPE to the same 404 as an unknown id, CONFLICT to 409 `conflict`; `src/components/appointments/refusal.ts` turns each code into its label (the three missing ones were added now). 429 goes through the shared `ERR_RATE_LIMITED` mapping. The idempotency key is one per dialog attempt, kept on a network failure and renewed after a refusal or an edit. Not done here: `book`, `book_counselling`, `after_counselling`, `nutritionist_after` (blocked with ADM-058 to ADM-063) and the call-back endpoints (ADM-066 to ADM-069); they will use the same mapping.
