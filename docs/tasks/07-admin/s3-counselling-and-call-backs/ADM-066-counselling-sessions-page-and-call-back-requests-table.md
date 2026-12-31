# ADM-066 — Counselling sessions page and call-back requests table

| Field | Value |
| ----- | ----- |
| Epic | S3 Counselling sessions and call-backs |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-050, FND-006, FND-012 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 2, 2.2, 13 |

**Description** — The existing 'First consults' screen is renamed 'Counselling sessions' (`/counselling-sessions`, menu item already in the Admin sidebar). At the top a table of call-back requests, newest first, with a count of new requests. Columns: Patient (name, phone, received date and time, the note if any), Preferred clinic, Help with, Best time, Source (App call-back, WhatsApp, Phone call, Psychologist request), Status (New, Called, Call later, Not reachable, Session booked, Closed; the number of calls logged is shown under the status), Actions ('Log call' and 'Book session' while the request is open; Psychologist requests keep 'Called · mark scheduled'). Backed by `portal.scheduling.callbacks_list` (capability `callback.work`; `status`, `clinic`, `page`, `page_size`; returns `items`, `new`, no `total`, so page until a short page).

ERP guide vs FRD: the ERP `source` values are App call-back, WhatsApp, Phone call; 'Psychologist request' does not exist, so those rows and the action 'Called · mark scheduled' cannot be built (Open question 18: where do psychologist requests live and which endpoint marks them scheduled?). Capability `callback.work` defaults to Business Admin and Clinic Admin only, but the FRD and the sidebar give this screen to the FX Counsellor role too (Open question 19: ERP to grant `callback.work` and `appointment.book` to Counsellor, or the counsellor works only through the Counsellor consults card on Today). The menu item is shown only when `me.capabilities` contains `callback.work`.

**Scope** — In: Page, table, status filter, clinic filter, 'N new' counter, paging by short page, row actions wiring to ADM-068/069, the note and phone display. Out: Add request (ADM-067), dialogs (ADM-068, ADM-069), after-counselling card (ADM-070).

**Acceptance criteria**
- AC-1 Given the page opens, Then the table lists requests newest first with the columns Patient, Preferred clinic, Help with, Best time, Source, Status, Actions and the heading shows the count of New requests from `new` (ignores the status filter).
- AC-2 Given a row, Then Patient shows name, phone, received date and time and the note when present; Status shows the status and 'N calls' when calls were logged.
- AC-3 Given status New, Called, Call later or Not reachable, Then 'Log call' and 'Book session' are offered; given Session booked or Closed they are not.
- AC-4 Given the status filter or clinic filter changes, Then the list refetches with that filter.
- AC-5 Given the response page is shorter than the page size, Then paging stops (no total is shown).
- AC-6 Given no requests, Then 'No call-back requests' is shown.
- AC-7 Given a user without `callback.work`, Then the menu item is hidden and the server returns 403 on a replayed call.
- AC-8 Given a clinic the user cannot reach, Then the server answers 403 OUT_OF_SCOPE and the not-found state is shown.
- AC-9 Given the ERP call fails, Then the shared error state with 'Try again' is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CALLBACKS_TITLE | Counselling sessions | Page title (existing nav: SHELL_NAV_COUNSELLING_SESSIONS) |
| ADMIN_CALLBACKS_TABLE_TITLE | Call-back requests | Table heading |
| ADMIN_CALLBACKS_NEW_COUNT | {count} new | Heading counter |
| ADMIN_CALLBACKS_COLUMN_PATIENT | Patient | Column |
| ADMIN_CALLBACKS_COLUMN_CLINIC | Preferred clinic | Column |
| ADMIN_CALLBACKS_COLUMN_HELP_WITH | Help with | Column |
| ADMIN_CALLBACKS_COLUMN_BEST_TIME | Best time | Column |
| ADMIN_CALLBACKS_COLUMN_SOURCE | Source | Column |
| ADMIN_CALLBACKS_COLUMN_STATUS | Status | Column |
| ADMIN_CALLBACKS_COLUMN_ACTIONS | Actions | Column |
| ADMIN_CALLBACKS_STATUS_NEW | New | Status chip |
| ADMIN_CALLBACKS_STATUS_CALLED | Called | Status chip |
| ADMIN_CALLBACKS_STATUS_CALL_LATER | Call later | Status chip |
| ADMIN_CALLBACKS_STATUS_NOT_REACHABLE | Not reachable | Status chip |
| ADMIN_CALLBACKS_STATUS_SESSION_BOOKED | Session booked | Status chip |
| ADMIN_CALLBACKS_STATUS_CLOSED | Closed | Status chip |
| ADMIN_CALLBACKS_CALLS_COUNT | {count} calls | Under status |
| ADMIN_CALLBACKS_SOURCE_APP | App call-back | Source |
| ADMIN_CALLBACKS_SOURCE_WHATSAPP | WhatsApp | Source |
| ADMIN_CALLBACKS_SOURCE_PHONE | Phone call | Source |
| ADMIN_CALLBACKS_LOG_CALL_BUTTON | Log call | Row action |
| ADMIN_CALLBACKS_BOOK_SESSION_BUTTON | Book session | Row action |
| ADMIN_CALLBACKS_EMPTY | No call-back requests | Empty state |
| ADMIN_CALLBACKS_STATUS_FILTER_LABEL | Status | Filter |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-066-01 | E2E | P0 | Clinic with 6 requests in mixed statuses | Open page | Newest first; new counter; columns | AC-1 |
| TC-ADM-066-02 | Component | P1 | Row with note and 2 calls | Render | Phone, note, '2 calls' | AC-2 |
| TC-ADM-066-03 | Component | P0 | One row per status | Render | Actions only for open statuses | AC-3 |
| TC-ADM-066-04 | API | P1 | Filter Called | Change filter | Refetch with status | AC-4 |
| TC-ADM-066-05 | API | P1 | Page size 25, second page has 3 rows | Scroll | Stops after short page | AC-5 |
| TC-ADM-066-06 | Component | P1 | No data | Open | Empty text | AC-6 |
| TC-ADM-066-07 | Authz | P0 | Role without callback.work | Open URL; replay API | Hidden menu; 403 | AC-7 |
| TC-ADM-066-08 | Authz | P0 | Clinic of another user | Call with clinic id | 403 not-found state | AC-8 |
| TC-ADM-066-09 | Component | P1 | ERP 500 | Open | Error + Try again | AC-9 |
| TC-ADM-066-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — `/counselling-sessions` (menu item with `callback.work`, which also opens every action on it). `GET /api/callbacks` calls `callbacks_list` with status, clinic (the sidebar one), page and page size; the heading shows 'N new' from `new`. Columns Patient (name, phone, received time, note), Preferred clinic (name from the clinics list), Help with, Best time, Source, Status (with 'N calls') and Actions; Log call only for New, Called, Call later and Not reachable. The ERP gives no total, so the pager stays on while a page comes back full. An out-of-scope clinic is a 404 (not-found text), a failed load offers Try again. Not built: 'Book session' (needs ADM-069, blocked on the ERP's practitioner and appointment-type lists) and Psychologist requests (open question 18).
