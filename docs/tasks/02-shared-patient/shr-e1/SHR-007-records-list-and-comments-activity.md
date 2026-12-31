# SHR-007 — Records list and Comments & Activity

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-new-SHR-3 (trainer comments; comment length), OD-new-SHR-4 (open file from Records) |
| Depends on | SHR-002, SHR-011, SHR-013 |
| FRD reference | Endo §4.9, §4.10, §10; Dietitian §5.1, §11; Endo §6.5, §5.2, §7.2, §8.1 (event texts) |

**ERP guide v2 (2026-12-15)** — Comments and Activity now use the real endpoints (`portal.patient.comments`, `activity`, `add_comment`, `delete_comment`); the dummy data and `DEMO_COMMENTS` are gone. Activity is one sentence per entry written by the server with `who` and the time (no event registry in the client). The author can delete their own comment for 15 minutes. Only the first page of each list is shown (20 entries); paging by `next` is not built.

**Progress (2026-12-14)** — **Records** is real: `RecordsCard` from `records` of `portal.patient.overview` (newest first, name, date, who added it: "Uploaded by patient", the prescriber for system files, "Uploaded by clinic"; display only). **Comments & Activity** is built on DUMMY data: `CommentsActivity` (comment box with empty check, disabled while saving, idempotency key, text kept on failure, trainer read-only via `canComment`, activity timeline through an event registry with a fallback) calls `/api/patients/<id>/comments`, which serves `src/lib/patient/fixtures/comments.ts` (in-memory, resets on restart) only when `DEMO_COMMENTS=true`, after the same scope check as the overview; otherwise it answers 404 `not_available` and the section is not drawn. Tests TC-SHR-007-01 to 05, 07, 08, 10, 11. To go live: the ERP comments/activity endpoints (B33/B34), then delete the fixture and flag. Not done: activity paging (AC-12), refetch on focus (AC-13), the full event list of AC-11 (only four types are registered), the trainer details route, file opening.

**Description.** Records: the patient's documents (prescriptions, lab reports, body-composition reports, other uploads) newest first with who added them; documents are shown as uploaded, no OCR. Comments & Activity at the bottom of the page: comment box and list, plus a read-only activity timeline that renders server-generated events (record created, prescription issued, flags actioned, consult joined, referral saved, targets saved, plan published).

**Scope**
- In: Records list, Comments (create + list), Activity timeline, event-type to label mapping, relative time, empty/loading/error, double-submit guard.
- Out: uploading records (Admin / patient app), comment edit/delete (not in FRD), opening files (OD-new-SHR-4), Package/Referral events text beyond the registry.

**Acceptance criteria**
- AC-1 Given records, Then they are listed newest first; each row shows document name, date 'DD MMM' and who added it: 'Uploaded by clinic', 'Uploaded by patient' or the prescriber's name.
- AC-2 Given no records, Then 'No records yet.' (proposed) is shown.
- AC-3 Given a record row, Then it is display-only in Phase 1 (no value extraction, no OCR text); document names are rendered as plain text and truncated with full text in a tooltip/aria-label.
- AC-4 Given an Endocrinologist or Dietitian, When they type 'Visit went well' and press 'Comment', Then one comment is created by the server and appears at the top of the list (comments are newest first) with author name, text and time; the input is cleared only after the server confirms.
- AC-5 Given the comment box is empty or whitespace only, When 'Comment' is pressed, Then the message 'Type a comment first' is shown inline, no request is sent and focus returns to the box.
- AC-6 Given the user double-clicks 'Comment' or presses Enter twice, Then exactly one comment is created (button disabled while pending; idempotency key sent).
- AC-7 Given the server returns 403/404 (scope lost) or a network error, Then the typed text stays in the box, an inline generic error is shown, and no success state is displayed; on 403/404 the page switches to the not-found state (SHR-002 AC-8).
- AC-8 Given a Personal trainer context (`canComment=false`), Then no comment input/button is rendered (existing comments may be listed read-only if the server allows; OD-new-SHR-3).
- AC-9 Given comments, Then each shows author, text and time (HH:MM today, 'DD MMM' otherwise per README time rule); the text is plain, escaped, line breaks preserved.
- AC-10 Given the activity timeline, Then it is read-only, newest first, each entry showing a label-rendered sentence and relative time, e.g. 'Record created · 2 weeks ago'.
- AC-11 Given event types, Then each is rendered through a registry mapping event type to a label key with placeholders: record created; 'Issued a prescription for {patient}: {medicines}'; 'Joined the online consult with {patient}'; 'Actioned the wellbeing flag for {patient} ({flag})'; 'Referred {patient} to {consultants}'; 'Saved macro targets for {patient}: {kcal} kcal · {protein} g protein'; 'Published diet plan for {patient}'; 'Marked the consultation with {patient} attended' (proposed); an unknown event type renders the generic 'Activity recorded' (proposed) and never raw backend text.
- AC-12 Given the activity list is long (>50), Then it loads in pages of 20 with a 'Load more' control (proposed).
- AC-13 Given a mutation is committed in the same session (for example a consult joined or a prescription issued in another screen), Then the timeline shows it after refetch (invalidate on navigation back / window focus).
- AC-14 Given each comment creation, Then the server records an audit entry (user, role, action, record, timestamp); the UI does not need to display it.

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (comment create requires patient scope; trainer blocked server-side)  [ ] Audit (comment create audited server-side; verify in API test)  [ ] Notifications (N/A)  [ ] API adapter (`getRecords`, `getComments`, `createComment`, `getActivity`)  [ ] Accessibility (label tied to textarea, error via aria-describedby, live region on new comment)  [ ] Responsive  [ ] Tests written  [ ] Docs (event registry table)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_RECORDS_TITLE | Records | Card title |
| PATIENT_RECORDS_EMPTY (proposed) | No records yet. | Empty state |
| PATIENT_RECORDS_ADDED_BY_CLINIC_LABEL | Uploaded by clinic | Row |
| PATIENT_RECORDS_ADDED_BY_PATIENT_LABEL | Uploaded by patient | Row |
| PATIENT_RECORDS_ROW_LABEL | {name} · {date} · {addedBy} | Row summary/aria |
| PATIENT_RECORDS_NOTE (proposed) | Files are shown as uploaded — values are not read automatically. | Helper (Dietitian FRD 5.1 wording) |
| PATIENT_COMMENTS_TITLE | Comments & Activity | Section title |
| PATIENT_COMMENTS_INPUT_LABEL (proposed) | Comment | Textarea label |
| PATIENT_COMMENTS_INPUT_PLACEHOLDER (proposed) | Write a comment | Placeholder |
| PATIENT_COMMENTS_SUBMIT_BUTTON | Comment | Button |
| PATIENT_COMMENTS_EMPTY_ERROR | Type a comment first | Validation |
| PATIENT_COMMENTS_LIST_EMPTY (proposed) | No comments yet. | Empty |
| PATIENT_COMMENTS_ENTRY_LABEL | {author} · {time} | Comment meta |
| PATIENT_COMMENTS_SAVE_ERROR (proposed) | Your comment wasn't saved. Try again. | Network error |
| PATIENT_ACTIVITY_TITLE | Activity | Timeline heading |
| PATIENT_ACTIVITY_EMPTY (proposed) | No activity yet. | Empty |
| PATIENT_ACTIVITY_LOAD_MORE_BUTTON (proposed) | Load more | Pager |
| PATIENT_ACTIVITY_EVENT_RECORD_CREATED | Record created | Event |
| PATIENT_ACTIVITY_EVENT_PRESCRIPTION_ISSUED | Issued a prescription for {patient}: {medicines} | Event |
| PATIENT_ACTIVITY_EVENT_CONSULT_JOINED | Joined the online consult with {patient} | Event |
| PATIENT_ACTIVITY_EVENT_FLAG_ACTIONED | Actioned the wellbeing flag for {patient} ({flag}) | Event |
| PATIENT_ACTIVITY_EVENT_REFERRED | Referred {patient} to {consultants} | Event |
| PATIENT_ACTIVITY_EVENT_TARGETS_SAVED | Saved macro targets for {patient}: {kcal} kcal · {protein} g protein | Event |
| PATIENT_ACTIVITY_EVENT_PLAN_PUBLISHED | Published diet plan for {patient} | Event |
| PATIENT_ACTIVITY_EVENT_CONSULT_ATTENDED (proposed) | Marked the consultation with {patient} attended | Event |
| PATIENT_ACTIVITY_EVENT_UNKNOWN (proposed) | Activity recorded | Fallback |
| PATIENT_ACTIVITY_ENTRY_LABEL | {event} · {when} | Timeline row |
| existing: PATIENT_AGO_*_LABEL (SHR-013) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-007-01 | Component | P0 | Records: 'HbA1c report' 05 Dec by patient; 'RX-2026-0042' 01 Dec by 'Dr Rao'; 'DEXA scan' 20 Nov by clinic | Render | Order 05 Dec, 01 Dec, 20 Nov; added-by texts 'Uploaded by patient', 'Dr Rao', 'Uploaded by clinic' | AC-1 |
| TC-SHR-007-02 | Component | P1 | No records | Render | 'No records yet.' | AC-2 |
| TC-SHR-007-03 | Component | P2 | 200-char file name | Render | Truncated, full text in tooltip, no overflow | AC-3 |
| TC-SHR-007-04 | E2E | P0 | Dietitian D1 in scope | Type 'Visit went well', click Comment | One comment with D1's name, text and time appears; box cleared after confirmation | AC-4 |
| TC-SHR-007-05 | Component | P0 | Empty and '   ' input | Click Comment | 'Type a comment first'; zero requests; focus in textarea | AC-5 |
| TC-SHR-007-06 | Component | P0 | Slow API | Double-click Comment | One request; button disabled until response; one comment in list | AC-6 |
| TC-SHR-007-07 | Component | P1 | API 500, then 403 | Submit twice | 500: text kept + 'Your comment wasn't saved. Try again.'; 403: page becomes not-found | AC-7 |
| TC-SHR-007-08 | Component | P0 | Trainer context | Render | No textarea/button | AC-8 |
| TC-SHR-007-09 | Component | P1 | Comment text '<b>x</b>\nline2' | Render | Literal text, line break kept | AC-9 |
| TC-SHR-007-10 | Component | P0 | Events across all registry types | Render | Each renders its exact FRD sentence e.g. 'Issued a prescription for Asha Sharma: Semaglutide, Metformin' and 'Record created · 2 weeks ago' | AC-10, AC-11 |
| TC-SHR-007-11 | Unit | P1 | Unknown event type 'x_y' | Render | 'Activity recorded'; raw type string absent | AC-11 |
| TC-SHR-007-12 | Component | P2 | 45 events | Render + Load more | 20 then 40 then 45 events | AC-12 |
| TC-SHR-007-13 | E2E | P1 | Endo joins an online consult (SHR-010) | Return to patient details | New 'Joined the online consult with <patient>' entry visible | AC-13 |
| TC-SHR-007-14 | API | P0 | Comment created | Inspect audit API | Entry with user, role, action 'create', record, UTC timestamp | AC-14 |
| TC-SHR-007-15 | Authz | P0 | Dietitian not on care team | POST comment via API directly | 404, no comment stored, no audit-leak | scope |
| TC-SHR-007-16 | A11y | P1 | Rendered | Screen reader + keyboard | Textarea labelled; error announced; new comment announced politely | AC-5 |
| TC-SHR-007-LBL | Unit | P1 | none | Label check | Keys exist; no hard-coded text | all |
