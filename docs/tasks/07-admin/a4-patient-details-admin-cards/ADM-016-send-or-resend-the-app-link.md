# ADM-016 — Send or resend the app link

| Field | Value |
| ----- | ----- |
| Epic | A4 Patient details: admin cards and actions |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-015, ADM-013, FND-017, SHR-007 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 4.1 (Send App Link / Resend App Link), 8 Notifications & Audit; ERP guide portal.patient.send_app_link |

**Description** — Button on the App account card ('Send App Link' when never sent, 'Resend App Link' when invited), shown only when the patient is not signed up and the server says `can_send_link`. Calls `portal.patient.send_app_link` (capability `app_account.manage`; Idempotency-Key; 3 links per patient per 24 h including the one at creation, then 429 with `details.retry_in`). When `whatsapp` is null (never asked) the dialog requires ticking 'The patient agreed to receive WhatsApp messages' (`patient_agreed`); when `whatsapp` is false (the patient said no in the app) the button is disabled with an explanation. The server answers the updated card, which refreshes 'App Link Sent'. The server records 'Sent the app link to <patient> by WhatsApp' in the activity log (shown by SHR-007). FRD vs ERP: FRD calls it 'SMS' in section 8; follow ERP/WhatsApp. Open question: the FRD requires a 'valid WhatsApp mobile number on the record'; the ERP validates `app link not set up` and consent only, not number type.

**Scope** — In: button states, confirm dialog with consent checkbox, call, card refresh, rate-limit handling, errors. Out: Link at patient creation (ADM-013).

**Acceptance criteria**
- AC-1 Given the patient is not signed up and `can_send_link` is true, When the card renders, Then the button reads 'Send App Link' if no link was sent and 'Resend App Link' if invited; when signed up the button is not drawn.
- AC-2 Given `whatsapp` is null, When the user presses the button, Then a dialog requires ticking 'The patient agreed to receive WhatsApp messages' before Send is enabled and sends `patient_agreed: true`.
- AC-3 Given `whatsapp` is false, When the card renders, Then the button is disabled with 'The patient has said no to WhatsApp messages in the app.'
- AC-4 Given the server returns the updated card, When the call succeeds, Then 'App Link Sent' shows the new date and time, a toast reads 'App link sent to <mobile>' and the activity log (SHR-007) shows the server-written entry; nothing is shown before the answer.
- AC-5 Given 429 RATE_LIMITED with `details.retry_in`, When pressed, Then a message says the limit of 3 links in 24 hours is reached and when to retry.
- AC-6 Given 409 CONFLICT (patient already uses the app) or `fields.patient` (app link not set up), When pressed, Then a clear generic message is shown and the card refreshes.
- AC-7 Given the user lacks `app_account.manage` or the patient is out of scope, When the BFF route is called, Then it answers 403 and the UI shows nothing.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [x] Audit  [x] Notifications  [x] API adapter  [x] Accessibility  [x] Responsive  [x] Tests written  [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_APP_LINK_SEND_BUTTON | Send App Link | Card button |
| ADMIN_APP_LINK_RESEND_BUTTON | Resend App Link | Card button |
| ADMIN_APP_LINK_DIALOG_TITLE | Send the app link by WhatsApp | Dialog title |
| ADMIN_APP_LINK_AGREED_LABEL | The patient agreed to receive WhatsApp messages | Dialog checkbox |
| ADMIN_APP_LINK_DECLINED_HELPER | The patient has said no to WhatsApp messages in the app. | Disabled helper |
| ADMIN_APP_LINK_SENT_TOAST | App link sent to {mobile} | Toast |
| ADMIN_APP_LINK_RATE_LIMIT_ERROR | The limit of 3 links in 24 hours is reached. Try again in {time}. | Error |
| ADMIN_APP_LINK_CONFLICT_ERROR | This patient already uses the app. | Error |
| ADMIN_APP_LINK_GENERIC_ERROR | We could not send the link. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-016-01 | E2E | P1 | Never-sent and invited patients; signed-up patient | Render card | Send / Resend / none | AC-1 |
| TC-ADM-016-02 | Component | P0 | whatsapp=null | Open dialog | Send disabled until tick; payload patient_agreed true | AC-2 |
| TC-ADM-016-03 | Component | P1 | whatsapp=false | Render | Button disabled + helper | AC-3 |
| TC-ADM-016-04 | API | P0 | Mock success after 1 s | Send | No toast before answer; then date updated + toast | AC-4 |
| TC-ADM-016-05 | API | P1 | Mock 429 retry_in=3600 | Send | Rate-limit message with time | AC-5 |
| TC-ADM-016-06 | API | P1 | Mock 409 and fields.patient | Send | Generic messages; card refreshed | AC-6 |
| TC-ADM-016-07 | Authz | P0 | No app_account.manage | POST BFF route | 403 | AC-7 |
| TC-ADM-016-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Built the reusable `SendAppLink` control (button states, consent dialog, rate-limit time, 409 and not-set-up handling, idempotency key kept on network failure) and `POST /api/patients/{id}/app-link` (`portal.patient.send_app_link`). It is mounted today on the Add patient next-step panel, replacing the disabled button (ADM-013). The App account card (ADM-015) is not built, so AC-1's card button and AC-4's 'App Link Sent' date wait for it: ADM-015 only has to mount `SendAppLink` with the card state and call `onSent` to refresh. Status stays IN PROGRESS until then.

**Progress notes (2026-12-15)** — Finished with ADM-015: the card now hosts `SendAppLink` (Send / Resend by status) and refreshes after a send, so AC-1 and AC-4 ('App Link Sent' date) are met on the card as well as on the Add patient next step.
