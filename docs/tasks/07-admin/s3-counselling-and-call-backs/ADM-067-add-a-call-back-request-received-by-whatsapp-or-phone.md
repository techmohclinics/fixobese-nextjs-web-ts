# ADM-067 — Add a call-back request received by WhatsApp or phone

| Field | Value |
| ----- | ----- |
| Epic | S3 Counselling sessions and call-backs |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-066, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 2.1, 2.2 |

**Description** — The front desk adds enquiries that came by WhatsApp ('Book on WhatsApp' opens a chat with the clinic) or phone to the call-back list. `portal.scheduling.add_callback` (capability `callback.work`): required `clinic`, `person_name` (max 50; letters, space, . - '), `mobile` (10-digit Indian), `source` WhatsApp or Phone call; optional `help_with` (Weight loss, Diabetes / metabolic, PCOS / hormones, Not sure yet), `best_time` (Morning, Afternoon, Evening), `note` (max 300). The new request has no patient, status New and 0 calls. FRD 2.1 validations for the app request are reused: mobile must be 10 digits starting with 6, 7, 8 or 9; note max 300; help with defaults to Weight loss and best time to Morning in the app, but for the front desk the fields stay optional as in the ERP (Open question 20: should the front desk dialog preselect Weight loss and Morning as the app does?).

**Scope** — In: Button 'Add request', dialog, validation, submit with Idempotency-Key, list refresh. Out: Source App call-back (created by the app).

**Acceptance criteria**
- AC-1 Given 'Add request', Then a dialog asks Clinic (default the user's clinic), Name, Mobile number, Source (WhatsApp or Phone call), Help with, Best time to call and Note.
- AC-2 Given the Mobile number is not 10 digits starting with 6, 7, 8 or 9, Then an inline error is shown and Save is disabled.
- AC-3 Given the Name is empty, over 50 characters or has characters other than letters, space, dot, hyphen or apostrophe, Then an inline error is shown.
- AC-4 Given the Note is over 300 characters, Then the counter turns to the error state and Save is disabled.
- AC-5 Given Save, Then `add_callback` is called with an Idempotency-Key and the new row appears with status New and no calls after the server confirmed.
- AC-6 Given the ERP returns `fields.person_name`, `fields.mobile` or `fields.note`, Then the message is shown under that field using the mapped label key.
- AC-7 Given a retry after a timeout, Then the same Idempotency-Key is used and no duplicate row is created.
- AC-8 Given a user without `callback.work` or another clinic's id, Then the action is hidden and the server returns 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CALLBACK_ADD_BUTTON | Add request | Page button |
| ADMIN_CALLBACK_ADD_TITLE | Add call-back request | Dialog title |
| ADMIN_CALLBACK_ADD_NAME_LABEL | Name | Field |
| ADMIN_CALLBACK_ADD_MOBILE_LABEL | Mobile number | Field |
| ADMIN_CALLBACK_ADD_MOBILE_HELPER | +91 followed by 10 digits | Field helper |
| ADMIN_CALLBACK_ADD_SOURCE_LABEL | Source | Field |
| ADMIN_CALLBACK_ADD_HELP_LABEL | What would they like help with? | Field |
| ADMIN_CALLBACK_HELP_WEIGHT | Weight loss | Option |
| ADMIN_CALLBACK_HELP_DIABETES | Diabetes / metabolic | Option |
| ADMIN_CALLBACK_HELP_PCOS | PCOS / hormones | Option |
| ADMIN_CALLBACK_HELP_NOT_SURE | Not sure yet | Option |
| ADMIN_CALLBACK_ADD_BEST_TIME_LABEL | Best time to call | Field |
| ADMIN_CALLBACK_TIME_MORNING | Morning | Option |
| ADMIN_CALLBACK_TIME_AFTERNOON | Afternoon | Option |
| ADMIN_CALLBACK_TIME_EVENING | Evening | Option |
| ADMIN_CALLBACK_ADD_NOTE_LABEL | Anything else? (Optional) | Field |
| ADMIN_CALLBACK_NOTE_HELPER | Maximum 300 characters | Helper |
| ADMIN_CALLBACK_MOBILE_ERROR | Enter a 10-digit mobile number starting with 6, 7, 8 or 9. | Validation |
| ADMIN_CALLBACK_NAME_ERROR | Enter a name of up to 50 letters. | Validation |
| ADMIN_CALLBACK_NOTE_ERROR | The note can have at most 300 characters. | Validation |
| ADMIN_CALLBACK_ADDED_TOAST | Request added | Toast after server OK |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-067-01 | E2E | P0 | Admin | Add a WhatsApp request | Row New with 0 calls after server OK | AC-1, AC-5 |
| TC-ADM-067-02 | Component | P0 | Mobile 5123456789 | Type | Inline error; Save disabled | AC-2 |
| TC-ADM-067-03 | Component | P1 | Name '12@' | Type | Inline error | AC-3 |
| TC-ADM-067-04 | Component | P1 | 301 characters | Type | Error; Save disabled | AC-4 |
| TC-ADM-067-05 | API | P1 | Stub 422 on mobile | Save | Message under field | AC-6 |
| TC-ADM-067-06 | API | P1 | Timeout then retry | Retry | Same key; one row | AC-7 |
| TC-ADM-067-07 | Authz | P0 | Role without callback.work | Replay add_callback | 403 | AC-8 |
| TC-ADM-067-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — 'Add request' on the page: dialog with clinic (shown when the user has several), name, mobile, source (WhatsApp or Phone call), help with, best time and note. Name, mobile and note are checked here first (Save stays disabled); `POST /api/callbacks` validates again, sends the ERP's field names with an Idempotency-Key (kept on a network failure, renewed after a refusal or an edit), and an ERP field rejection shows our text under that field (never the ERP's sentence). The list reloads after the ERP confirmed. Help with and best time stay optional (open question 20 unchanged). Not tried against the real ERP (it notifies clinic admins).

**Progress note (2026-12-29)** — FRD 2.4 check: the Add call-back dialog now marks the mandatory fields (preferred clinic, name, mobile number) with the red `*`, sets `aria-required` on name and mobile, and shows the "* Required" note like the shared form dialog. Test TC-ADM-067-20; the older tests find the name and mobile fields by their label start. Checked with unit tests only; not checked in a browser.
