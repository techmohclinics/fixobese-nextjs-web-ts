# END-021 — Patient notifications on issue, step and stop

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist (events) / patient app (delivery) |
| Type | Task |
| Priority | P1 |
| Initial status | WAITING EXTERNAL |
| Blocked by | OD-9 (owner and timing of scheduled pushes), OD-11 (patient push contract), OD-1 |
| Depends on | END-019, END-020 |
| FRD reference | Endocrinologist.txt 6.5; m5.txt section 6; m7.txt section 9; DEVELOPMENT_PLAN 13.2 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Patient notices are sent by the server (B40, B41); the portal has nothing to build except showing results. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Define and verify the patient-facing events triggered by issuing a prescription. The portal records the event and passes a contract payload; delivery (and scheduling for future start dates) is a backend/ERPNext concern (OD-9). Pushes follow the patient's notification settings but always appear under the app bell.

**Scope** — In: event contract, message templates in the label catalogue, scheduling rules, cancellation/supersede rules, contract tests with the sandbox outbox. Out: push infrastructure, patient settings UI, dose-due reminders at slot time (patient app).

**Acceptance criteria**
- AC-1 Given a prescription is issued, Then the patient receives the push 'New prescription from <clinic>' (for example 'New prescription from Fixobese Clinic A · Surat') that opens Dose history in the app.
- AC-2 Given the PDF exists, Then the patient receives 'New document from your clinic: RX-2026-0012' (Records module) opening the document; if the PDF failed (END-019 AC-12) this push is held until the PDF is ready; an attachment produces its own 'New document from your clinic: <file name>' only if the contract defines the attachment as a separate record (OD-11).
- AC-3 Given a line with Change Step-up or Step-down (a step with a different dose), Then 'Your Semaglutide dose changes to 1.0 mg today' is sent on the step's start date (scheduled), not at issue time; when the start date is today it is sent once immediately after issue; Start and Maintain do not send this push (proposal; OD-new-20 whether a Start with a future date should).
- AC-4 Given a Stop line, Then '<medicine> has been stopped by your doctor' is sent when the stop takes effect (immediately if the start date is today or earlier; on the start date if later) — the Endocrinologist FRD does not mention it, m5 section 6 requires it (OD-9 for timing).
- AC-5 Given a scheduled dose-change push exists and a later prescription changes or stops the same step before its start date, Then the earlier scheduled push is cancelled or replaced and the patient never receives a message about a dose that no longer applies.
- AC-6 Given retries, duplicate submits or outbox replays, Then each event is delivered at most once per prescription line (dedupe key = prescription ID + line + event type).
- AC-7 Given the patient's notification settings turn pushes off, Then the in-app bell entry is still created.
- AC-8 Given the patient is outside scope or the prescription failed to save, Then no notification is created.
- AC-9 Given the event payload, Then it contains ids and the values for placeholders ({clinic}, {medicine}, {dose}, {rx}) only; no note text, no attachment content, no diagnosis; message templates come from the label catalogue (NOTIF_*), never hard-coded in handlers.
- AC-10 Given the portal cannot confirm the backend scheduled the dose-change push (contract returns no schedule id), Then the issue still succeeds but a monitoring alert/log (without clinical data) is raised (OD-9).

**Checklist** — [ ] Dev (event contract + adapter)  [ ] Labels  [ ] Authorization  [ ] Audit (event queued)  [ ] Notifications (this task)  [ ] API adapter  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written (contract/sandbox)  [ ] Docs (event table, owner decision)

**UI labels** (patient-facing push texts; stored in the catalogue so no handler hard-codes them)

| Key | English value | Where used |
| --- | ------------- | ---------- |
| NOTIF_PATIENT_RX_ISSUED | New prescription from {clinic} | Push on issue |
| NOTIF_PATIENT_DOSE_CHANGES | Your {medicine} dose changes to {dose} today | Push on step start date |
| NOTIF_PATIENT_MEDICINE_STOPPED | {medicine} has been stopped by your doctor | Push on stop |
| NOTIF_PATIENT_NEW_DOCUMENT | New document from your clinic: {name} | Push when RX PDF / upload added |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-021-01 | API | P0 | Sandbox outbox | Issue RX | One 'New prescription from Fixobese Clinic A · Surat' to patient, deep link Dose history | AC-1 |
| TC-END-021-02 | API | P1 | PDF ready / PDF failed then retried | Issue | Document push after PDF only; name 'RX-2026-0012' | AC-2 |
| TC-END-021-03 | API | P0 | Step-up 0.5 -> 1.0 mg start today; another with start 2026-12-20 | Issue; advance clock to 2026-12-20 | Immediate push for first; scheduled push exactly on 20 Dec 'Your Semaglutide dose changes to 1.0 mg today' | AC-3 |
| TC-END-021-04 | API | P1 | Start and Maintain lines | Issue | No dose-change push | AC-3 |
| TC-END-021-05 | API | P0 | Stop with start today / start +3 days | Issue | Immediate / on start date '<medicine> has been stopped by your doctor' | AC-4 |
| TC-END-021-06 | API | P0 | Scheduled step-up for 20 Dec; second Rx on 10 Dec changes it | Issue second | First scheduled push cancelled/replaced; one push on 20 Dec only | AC-5 |
| TC-END-021-07 | API | P1 | Outbox replay / double submit | Replay | Exactly one delivery per line/event | AC-6 |
| TC-END-021-08 | API | P2 | Patient pushes off | Issue | Bell entry exists, no push | AC-7 |
| TC-END-021-09 | API | P0 | Failed issue / out-of-scope | Attempt | No notification rows | AC-8 |
| TC-END-021-10 | API | P1 | Payload inspection | Issue with note 'Take care' | Payload has ids/values only; no note text | AC-9 |
| TC-END-021-11 | API | P2 | Backend returns no schedule id | Issue | Issue succeeds; monitoring entry without clinical data | AC-10 |
| TC-END-021-LBL | Component | P1 | Labels | Label check | NOTIF_PATIENT_* keys present in both files | all |
