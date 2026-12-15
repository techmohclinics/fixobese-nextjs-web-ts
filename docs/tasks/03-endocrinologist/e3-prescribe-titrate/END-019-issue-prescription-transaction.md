# END-019 — Issue prescription transaction

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (ERPNext issue/numbering/atomicity contract), clinical sign-off |
| Depends on | END-017, END-018, END-023, END-029 |
| FRD reference | Endocrinologist.txt 6.5; DEVELOPMENT_PLAN 5.B.4, 6, 7 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — `portal.prescriptions.issue` exists (capability `prescription.issue`, optional `Idempotency-Key`, max 30 `rows`, attachment `ticket` from `prescriptions.attachment_upload`). Only a staff member linked to an enabled Healthcare Practitioner (`me.staff.practitioner`) can issue; gate the screen on `can_prescribe` from `portal.medicines.*`. Rule errors come as `lines.<i>.<field>`, input errors as `rows.<i>.<field>`. Clinical sign-off is still open. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Built: Issue Prescription sends one request with an idempotency key kept for the form session (a retry reuses it; a refused issue gets a fresh key), shows "Prescription {rx} issued." with View PDF (the SHR-008 PDF route), resets the form and refreshes the Current lines, and maps field errors, not-a-doctor and in-progress. Transaction, RX numbering, steps, audit and notifications are the ERP's. **Not built:** the status-by-key check after a timeout (the ERP guide has no such endpoint; a retry with the same key is the recovery), disabling "← Patient Details" while issuing, the toast (an inline success notice is used), the dose-history list under the form (END-022). Tests: `src/components/prescribe/__tests__/prescribe-screen.test.tsx`, `src/lib/prescribing/calc.test.ts`, `src/lib/prescribing/prescribing-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — The 'Issue Prescription' action and its server transaction. One request saves the immutable prescription, allocates a sequential RX-YYYY-NNNN, creates the dose steps (and stop events), ends overlapped steps, writes the activity entry, links the attachment and queues notifications; then the PDF is produced (END-020). The UI never shows success until the server confirms.

**Scope** — In: button, idempotent submit, transaction contract, RX numbering, step creation/overlap/stop, activity log, immutability, failure recovery, post-success behaviour. Out: PDF rendering (END-020), push delivery (END-021).

**Status transition notes** — Clinical sign-off required before UAT; run UAT on the sandbox with synthetic patients only.

**Acceptance criteria**
- AC-1 Given a valid form, When 'Issue Prescription' is pressed, Then the button disables, one request is sent with an idempotency key (generated once per form session and reused on retries) and a loading state shows; on server confirmation the PDF viewer opens (END-020), the toast 'Prescription {rx} issued.' appears, the form resets and the lists below refresh.
- AC-2 Given the helper under the button, Then it reads "Visible in the patient's app, and to the dietitian and personal trainer on Patient details (view only)." (FRD says 'gym coach'; decided role name used).
- AC-3 Given the server transaction, Then the RX ID has the format RX-YYYY-NNNN (YYYY = issue year in the clinic timezone, NNNN zero-padded sequence) and is unique and sequential: 50 concurrent issues yield 50 distinct, consecutive numbers with no duplicates; a rolled-back transaction does not leave a duplicate (gaps policy and per-year/per-clinic reset: OD-new-18).
- AC-4 Given the transaction, Then it is atomic: prescription, lines, dose steps, overlap updates, stop events, attachment link, activity entry and notification outbox are all saved or none are.
- AC-5 Given one line per medicine, Then one dose step is created per non-Stop line with start date, end date (END-016), dose, frequency, When to take, weekly day, change type and prescription ID.
- AC-6 Given a medicine with an ongoing step that overlaps the new start date, Then that step's end date becomes the day before the new start date (for example ongoing 01 Oct – 22 Oct, new start 15 Oct, old step ends 14 Oct); a step is never changed otherwise.
- AC-7 Given a Stop line, Then no dose step is created, the previous step ends the day before the Stop start date, the course is marked Stopped on the start date with the chosen reason and prescriber, and the medicine shows 'Stopped on DD MMM · <reason> · <prescriber>'.
- AC-8 Given the issue succeeds, Then the activity log gets 'Issued a prescription for <patient>: <medicines>' (for example 'Issued a prescription for Anita Shah: Semaglutide, Metformin') with actor, role and UTC timestamp, and the audit trail records create prescription with RX ID.
- AC-9 Given the prescription is issued, Then it is immutable: no edit or delete endpoint exists for it (PUT/PATCH/DELETE return 405/403) and the UI shows no edit control; to change, issue a new prescription.
- AC-10 Given double submit (double-click, Enter twice, retry after timeout), Then exactly one prescription exists; the repeated request with the same key returns the same RX ID and PDF state.
- AC-11 Given the response is lost after the server committed (timeout), Then the UI queries the result by idempotency key before reporting failure and shows success with the existing RX ID; if the lookup shows nothing, the form is kept for safe retry.
- AC-12 Given PDF generation fails after the save, Then the prescription remains issued with its RX ID, the UI shows 'Prescription {rx} was issued, but its PDF isn't ready yet.' with a 'Retry PDF' action that regenerates the same RX PDF idempotently; the patient-visible document push is held until the PDF exists.
- AC-13 Given a stale history conflict, a validation conflict or an inactive medicine, Then the server rejects the whole request without consuming an RX number (END-017 messages).
- AC-14 Given a future-dated step exists for a medicine and the new start date is on or before that step's start (OD-new-17), Then the server rejects with 'There is already a scheduled step for {medicine} from {date}.' (proposed).
- AC-15 Given a Stop (or any step) would end a step before it started (for example Stop dated the day the current step started), Then the server applies the agreed rule (OD-new-19) and the UI shows the resulting dose history; until agreed the request is rejected with 'The start date can't be earlier than the current step of {medicine}.' (proposed).
- AC-16 Given a patient outside the clinic scope or a non-Endocrinologist/Admin role, Then the server returns 403/404 and nothing is created.
- AC-17 Given the issue succeeds, Then the prescription is visible to the dietitian and personal trainer view-only and in the patient app Records -> Prescriptions with note and attachment, and the Medicines schedule, Dose history and Next dose card update.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (role, clinic, active medication, server only)  [ ] Audit (create prescription, RX ID; no clinical payload in logs)  [ ] Notifications (outbox events, END-021)  [ ] API adapter (issue, status-by-key, retry PDF)  [ ] Accessibility (busy state, announcements)  [ ] Responsive  [ ] Tests written  [ ] Docs (state diagram: draft -> issued -> pdf pending/ready)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_ISSUE_BUTTON | Issue Prescription | Button |
| ENDO_PRESCRIBE_ISSUING | Issuing… | Busy state (proposed) |
| ENDO_PRESCRIBE_ISSUE_HELPER | Visible in the patient's app, and to the dietitian and personal trainer on Patient details (view only). | Helper under the button |
| ENDO_PRESCRIBE_ISSUED_TOAST | Prescription {rx} issued. | Toast (proposed) |
| ENDO_PRESCRIBE_PDF_PENDING_ERROR | Prescription {rx} was issued, but its PDF isn't ready yet. | Banner (proposed) |
| ENDO_PRESCRIBE_PDF_RETRY_BUTTON | Retry PDF | Button (proposed) |
| ENDO_PRESCRIBE_ISSUE_FAILED_ERROR | The prescription wasn't issued. Nothing was saved. Try again. | Error (proposed) |
| ENDO_PRESCRIBE_SCHEDULED_STEP_ERROR | There is already a scheduled step for {medicine} from {date}. | Error (proposed) |
| ENDO_PRESCRIBE_STEP_BEFORE_CURRENT_ERROR | The start date can't be earlier than the current step of {medicine}. | Error (proposed) |
| ENDO_PRESCRIBE_ACTIVITY_ISSUED | Issued a prescription for {patient}: {medicines} | Activity entry (FRD) |
| existing | ERR_* (network, timeout, server, forbidden, conflict), ENDO_PRESCRIBE_*_ERROR from END-017 | Shared |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-019-01 | E2E | P0 | Patient with no meds; Semaglutide 0.25 mg once weekly, 4 Week, start today | Issue | Viewer opens with RX-2026-NNNN; toast; form reset; history shows 'Starting dose' step | AC-1, AC-5 |
| TC-END-019-02 | Component | P1 | Form valid | Read helper | Exact text with 'personal trainer' | AC-2 |
| TC-END-019-03 | API | P0 | Empty sequence | 50 parallel issues for 50 patients | 50 unique consecutive RX numbers; none duplicated | AC-3 |
| TC-END-019-04 | API | P0 | Fault injected after steps, before activity write | Issue | Nothing persisted; no RX consumed; no notification | AC-4 |
| TC-END-019-05 | API | P0 | 3 lines | Issue | 3 steps with all fields incl. prescription ID | AC-5 |
| TC-END-019-06 | API | P0 | Ongoing 1.0 mg 01 Oct – 22 Oct 2026; Step-up 1.5 mg start 15 Oct | Issue | Old step ends 14 Oct 2026; new step 15 Oct onwards; history shows both | AC-6 |
| TC-END-019-07 | API | P0 | Ongoing Metformin; Stop 'Side effects' start 15 Oct | Issue | Previous step ends 14 Oct; status Stopped; 'Stopped on 15 Oct · Side effects · Dr Mehta'; no new step | AC-7 |
| TC-END-019-08 | API | P0 | Issue Semaglutide + Metformin for Anita Shah | Read activity/audit | 'Issued a prescription for Anita Shah: Semaglutide, Metformin'; audit has user, role, RX | AC-8 |
| TC-END-019-09 | Authz | P0 | Issued RX-2026-0001 | PUT/PATCH/DELETE it | 405/403; UI no edit | AC-9 |
| TC-END-019-10 | Component | P0 | Slow API | Double-click Issue / press Enter twice | Single request, single RX | AC-10 |
| TC-END-019-11 | API | P0 | Commit succeeds, response dropped | Issue | UI queries by key, shows success with same RX; no second prescription | AC-11 |
| TC-END-019-12 | API | P0 | PDF service down | Issue | Issued; banner; Retry PDF later yields same RX PDF; document push not sent until ready | AC-12 |
| TC-END-019-13 | API | P0 | Stale/inactive/validation failure | Issue | No RX consumed (next RX = previous + 1) | AC-13 |
| TC-END-019-14 | API | P1 | Scheduled step 2026-12-20 exists; start 2026-12-10 | Issue | Rejected with scheduled-step message | AC-14 |
| TC-END-019-15 | API | P1 | Current step started today; Stop start today | Issue | Behaviour per OD-new-19 (until agreed: rejected) | AC-15 |
| TC-END-019-16 | Authz | P0 | Clinic B patient; Dietitian token | POST issue | 403/404; nothing created | AC-16 |
| TC-END-019-17 | E2E | P1 | Issued | Open as Dietitian, then patient app fixture | View-only prescription; Records shows RX with note/attachment; Next dose updated | AC-17 |
| TC-END-019-LBL | Component | P1 | Labels | Label check | Pass | all |
