# ADM-036 — Patient request dialog: details, in progress, complete, reject

| Field | Value |
| ----- | ----- |
| Epic | A8 Patient requests (data rights, grievances, deletion) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: patient requests (data-rights, grievance, erasure, deletion) have no endpoint; the catalogue lists `request.work` and `request.complete_erasure` but the guide documents no ERP task id (ask the ERP team) |
| Depends on | ADM-035, FND-013, FND-017, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 3.3 Request Details, 3.1 Request Types, 8.1 Notifications |

**Description** — Dialog opened from the list or from Profile & settings > Requests. Header '<Request number> · <Type>' with patient, clinic, raised date and reply-by date. Patient's Input: topic (grievances), what happened or reason text, the consent chosen (Withdraw consent: Research database, Push notifications or Care & treatment) and the attachment (grievances; screenshot). Guidance: one line per type (the 'What the clinic does' column of 3.1). Reply to the Patient / Note: free text, mandatory to complete or reject, maximum 1,000 characters; it becomes the text of the patient's notification. Timeline: each step with date, staff name and status, starting with 'Raised in the app'. Actions: 'Mark in progress' (for New requests; adds a timeline entry; the patient is not notified), 'Complete' (status Completed, reply recorded, patient notified in the app; a completed Withdraw consent of Research database sets the patient's Research database consent to Withdrawn), 'Reject' (status Rejected, reason mandatory, patient notified). Completed and rejected requests cannot be reopened. Erase my data and Account deletion can be completed only by the Super-admin (ADM-037). Attachment viewing uses the signed-link rules (FND-016; links last 300 s and are never stored).

**Scope** — In: dialog layout, guidance, reply validation, three actions, timeline, attachment view, errors. Out: Super-admin-only completion rules and erasure effects (ADM-037).

**Acceptance criteria**
- AC-1 Given a request, When the dialog opens, Then the header reads '<Request number> · <Type>' and shows patient, clinic, raised and reply-by dates, the patient's input and the one-line guidance for the type.
- AC-2 Given a New request, When 'Mark in progress' is pressed and the server confirms, Then the status becomes In progress, a timeline entry is added and the patient is not notified; the button is then not drawn.
- AC-3 Given the reply field, When Complete or Reject is pressed with an empty reply, Then the error 'A reply is mandatory.' is shown; more than 1,000 characters is blocked.
- AC-4 Given a valid reply, When Complete is pressed and the server confirms, Then the status becomes Completed and the reply is recorded; on Reject, the status becomes Rejected with the reason recorded.
- AC-5 Given a Completed or Rejected request, When the dialog opens, Then no action buttons are drawn and the reply is read-only (no reopening).
- AC-6 Given the Timeline, When rendered, Then it starts with 'Raised in the app' and lists each step with date, staff name and status.
- AC-7 Given a grievance with an attachment, When the user opens it, Then a fresh signed link is requested each time and never stored or logged.
- AC-8 Given the user lacks `request.work` or the request is out of scope, When any action is sent, Then the server answers 403 and no success state is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_REQUEST_DIALOG_TITLE | {number} · {type} | Dialog title |
| ADMIN_REQUEST_RAISED_LABEL | Raised {date} | Header |
| ADMIN_REQUEST_REPLY_BY_LABEL | Reply by {date} | Header |
| ADMIN_REQUEST_INPUT_TITLE | Patient's input | Section |
| ADMIN_REQUEST_TOPIC_LABEL | Topic | Field |
| ADMIN_REQUEST_CONSENT_LABEL | Consent | Field |
| ADMIN_REQUEST_ATTACHMENT_LABEL | Attachment | Field |
| ADMIN_REQUEST_GUIDANCE_TITLE | What to do | Section |
| ADMIN_REQUEST_GUIDANCE_ACCESS | Email the patient a copy of their data: profile and contact details, questionnaire answers, measurements, lab and body-composition reports, prescriptions, bills and appointments, food and activity logs. | Guidance |
| ADMIN_REQUEST_GUIDANCE_WITHDRAW | Turn the consent off. For Care & treatment, call the patient first. | Guidance |
| ADMIN_REQUEST_GUIDANCE_GRIEVANCE | Investigate and reply; correct data on the patient record when needed. | Guidance |
| ADMIN_REQUEST_GUIDANCE_ERASE | Erase data the clinic is not required by law to keep; the account stays open. | Guidance |
| ADMIN_REQUEST_GUIDANCE_DELETION | Close the account and remove the patient's data from the app, keeping what the law requires. | Guidance |
| ADMIN_REQUEST_REPLY_LABEL | Reply to the patient | Field |
| ADMIN_REQUEST_REPLY_HELPER | Becomes the text of the patient's notification. | Helper |
| ADMIN_REQUEST_REPLY_REQUIRED_ERROR | A reply is mandatory. | Error |
| ADMIN_REQUEST_REPLY_TOO_LONG_ERROR | Use at most 1,000 characters. | Error |
| ADMIN_REQUEST_TIMELINE_TITLE | Timeline | Section |
| ADMIN_REQUEST_TIMELINE_RAISED | Raised in the app | First timeline step |
| ADMIN_REQUEST_MARK_IN_PROGRESS_BUTTON | Mark in progress | Action |
| ADMIN_REQUEST_COMPLETE_BUTTON | Complete | Action |
| ADMIN_REQUEST_REJECT_BUTTON | Reject | Action |
| ADMIN_REQUEST_ACTION_TOAST | Request updated. | Toast |
| ADMIN_REQUEST_ACTION_ERROR | We could not update the request. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-036-01 | API | P1 | Grievance mock | Open | Header, input, guidance as FRD | AC-1 |
| TC-ADM-036-02 | API | P0 | New request | Mark in progress (delayed OK) | Status after response; no patient notification | AC-2 |
| TC-ADM-036-03 | Component | P0 | Empty / 1001-char reply | Complete; Reject | 'A reply is mandatory.'; blocked at 1000 | AC-3 |
| TC-ADM-036-04 | API | P0 | Reply valid | Complete; Reject | Completed / Rejected recorded | AC-4 |
| TC-ADM-036-05 | Component | P1 | Completed request | Open | No actions; read-only | AC-5 |
| TC-ADM-036-06 | Component | P2 | Timeline mock | Render | Starts with 'Raised in the app' | AC-6 |
| TC-ADM-036-07 | API | P1 | Attachment | Open twice | Two fresh signed links; none stored | AC-7 |
| TC-ADM-036-08 | Authz | P0 | No request.work | POST action | 403; no success state | AC-8 |
| TC-ADM-036-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
