# ADM-040 — Messages to patients

| Field | Value |
| ----- | ----- |
| Epic | A9 Clinic details, reminders and patient content |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team) |
| Depends on | FND-013, FND-017, ADM-005, ADM-006, ADM-039 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 5.3 Messages to Patients, 8.1 Notifications, 8.2 Audit |

**Description** — A card on Reminders & content that lets staff send a short message to patients, filling the app's 'Messages from the clinic' and 'Offers and clinic updates' categories. 'New message' opens 'New message to patients' with: Send to ('All patients · <clinic>' or one patient of the clinic; mandatory), Category (Messages from the clinic or Offers and clinic updates; mandatory), Title (mandatory, max 60; bold in the bell and the push), Message (mandatory, max 300). Send sends straight away, adds the message to the list with category, audience and date, and records it in the audit log (with audience). The patient gets a bell item, and a push unless the category or push is off (ADM-039). Empty state 'No messages sent yet.' Open question 1: does 'All patients' for a Super-admin mean one chosen clinic or every clinic (assumed: one chosen clinic at a time). Open question 2: a message to all patients cannot be recalled; add a confirmation dialog stating the number of recipients (not in the FRD). Open question 3: any rate limit or approval step? Open question 4: do patients without an app account (no push, no bell) count as recipients?

**Scope** — In: list, compose dialog, validation, patient picker (scoped search), confirm, send, list refresh. Out: Sending and delivery (server).

**Acceptance criteria**
- AC-1 Given Messages to patients, When the card renders, Then it lists sent messages with category, audience and date, newest first; with none it shows 'No messages sent yet.'
- AC-2 Given the compose dialog, When Title is empty or over 60 characters, or Message is empty or over 300 characters, or Category/Send to is not chosen, Then the field error shows and Send is disabled.
- AC-3 Given 'One patient', When the user searches, Then only patients in scope of the selected clinic are offered (server scope); a patient outside the user's clinics can never be addressed.
- AC-4 Given the user presses Send, When the confirmation dialog states the audience and the user confirms, Then the message is sent once (Idempotency-Key) and appears in the list only after the server confirms.
- AC-5 Given the user lacks the capability, When the card renders, Then 'New message' is not drawn and the server refuses a direct call with 403.
- AC-6 Given the audit rule, When a message is sent, Then the audit log records user, role, audience, category and time server-side.
- AC-7 Given a failure (5xx), When sending, Then the dialog stays open with a generic error and the message is not listed.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_MESSAGES_TITLE | Messages to patients | Card title |
| ADMIN_MESSAGES_NEW_BUTTON | New message | Button |
| ADMIN_MESSAGES_DIALOG_TITLE | New message to patients | Dialog title |
| ADMIN_MESSAGES_SEND_TO_LABEL | Send to | Field |
| ADMIN_MESSAGES_AUDIENCE_ALL | All patients · {clinic} | Option |
| ADMIN_MESSAGES_AUDIENCE_ONE | One patient | Option |
| ADMIN_MESSAGES_CATEGORY_LABEL | Category | Field |
| ADMIN_MESSAGES_TITLE_LABEL | Title | Field |
| ADMIN_MESSAGES_BODY_LABEL | Message | Field |
| ADMIN_MESSAGES_SEND_BUTTON | Send | Button |
| ADMIN_MESSAGES_CONFIRM_TITLE | Send to {audience}? | Confirm dialog (proposed) |
| ADMIN_MESSAGES_CONFIRM_BODY | This cannot be recalled once sent. | Confirm dialog |
| ADMIN_MESSAGES_COLUMN_CATEGORY | Category | Column |
| ADMIN_MESSAGES_COLUMN_AUDIENCE | Audience | Column |
| ADMIN_MESSAGES_COLUMN_DATE | Date | Column |
| ADMIN_MESSAGES_EMPTY | No messages sent yet. | Empty state |
| ADMIN_MESSAGES_TITLE_ERROR | Enter a title of up to 60 characters. | Error |
| ADMIN_MESSAGES_BODY_ERROR | Enter a message of up to 300 characters. | Error |
| ADMIN_MESSAGES_REQUIRED_ERROR | This field is required. | Error |
| ADMIN_MESSAGES_SENT_TOAST | Message sent. | Toast |
| ADMIN_MESSAGES_SEND_ERROR | We could not send the message. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-040-01 | API | P1 | Two sent messages | Render | Newest first; empty text when none | AC-1 |
| TC-ADM-040-02 | Unit | P0 | Boundary strings 60/61, 300/301 | Validate | Boundaries enforced; required fields | AC-2 |
| TC-ADM-040-03 | Authz | P0 | Admin of A; patient of B | Search patient | Not offered; server rejects payload | AC-3 |
| TC-ADM-040-04 | API | P0 | Delayed success; retry same key | Send; resend | One message; listed after response | AC-4 |
| TC-ADM-040-05 | Authz | P0 | No capability | Render; POST | Button absent; 403 | AC-5 |
| TC-ADM-040-06 | API | P1 | ERP contract test | Send | Audit entry with audience | AC-6 |
| TC-ADM-040-07 | API | P1 | Mock 503 | Send | Dialog open; error; not listed | AC-7 |
| TC-ADM-040-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
