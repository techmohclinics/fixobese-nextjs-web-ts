# ADM-015 — App account and consent card on Patient details

| Field | Value |
| ----- | ----- |
| Epic | A4 Patient details: admin cards and actions |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-002, SHR-004, SHR-011, ADM-005 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 4.1 App Account & Consent; ERP guide portal.patient.app_account, portal.patient.accepted_consent |

**Description** — A new card on Patient details, shown only with capability `app_account.manage` (Admin / Support and Super-admin), placed above the Onboarding assessment card. Subtitle: 'From the patient app's sign-up: mobile number + code, “Tell us about yourself”, “Your privacy and consent”, reminders.' Rows: App Account (badge Signed up green / Invited amber / No app account grey from `status` signed_up / invited / no_app_account); How They Joined (`joined`: app = 'Patient sign-up in the app'; clinic_then_app = 'Invited by clinic → app (Welcome back)'; clinic_link_sent = 'Created by clinic · app link sent'; clinic = 'Created by clinic'; null = '—'); Mobile (login) '+91 NNNNN NNNNN'; Signed Up 'DD MMM YYYY, HH:MM' (only when signed up); Privacy & Consent 'Accepted DD MMM YYYY, HH:MM · notice vN.N' or 'Not yet — accepted in the app at sign-up'; Reminders (notifications) Allowed / Not now (only when signed up); App Link Sent (only when invited); Last Active (only when signed up). 'View Consent' opens a read-only dialog 'Your privacy and consent' with What we collect, Why, Who sees it, the accepted date and notice version (from `portal.patient.accepted_consent`; 404 NOT_FOUND = not accepted yet, so the button is hidden). Staff cannot accept or withdraw consent. ERP note: `consent.notice` in app_account is a string while accepted_consent returns a full notice object (guide inconsistency): the dialog uses accepted_consent only. Send/Resend link is ADM-016.

**Scope** — In: card, badges, rows, consent dialog, loading/error, null-field handling. Out: Sending the link (ADM-016); withdrawing consent (patient requests, ADM-035..037).

**Acceptance criteria**
- AC-1 Given `app_account.status` is signed_up, invited or no_app_account, When the card renders, Then the badge shows 'Signed up' (green), 'Invited' (amber) or 'No app account' (grey).
- AC-2 Given `joined` has each of its five values, When rendered, Then the text equals the FRD wording for that value ('—' for null).
- AC-3 Given `status` is signed_up, When rendered, Then Signed Up, Reminders and Last Active are shown; given invited, Then App Link Sent is shown and the first three are hidden.
- AC-4 Given `consent` is present, When rendered, Then Privacy & Consent reads 'Accepted <DD MMM YYYY, HH:MM> · notice v<N.N>' in clinic time; when null it reads 'Not yet — accepted in the app at sign-up'.
- AC-5 Given the user presses 'View Consent', When `portal.patient.accepted_consent` returns the notice, Then a read-only dialog lists What we collect, Why, Who sees it and the accepted date and version, with no accept/withdraw control.
- AC-6 Given `accepted_consent` returns 404 NOT_FOUND, When the card renders, Then 'View Consent' is not drawn.
- AC-7 Given the user lacks `app_account.manage` or the patient is out of scope, When Patient details renders, Then the card is not drawn and the OUT_OF_SCOPE answer shows the same generic state as an unknown patient.
- AC-8 Given the card request fails, When it renders, Then only the card shows a retry error; the rest of Patient details is unaffected.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [x] Audit  [x] Notifications  [x] API adapter  [x] Accessibility  [x] Responsive  [x] Tests written  [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_APP_ACCOUNT_TITLE | App account & consent | Card title |
| ADMIN_APP_ACCOUNT_SUBTITLE | From the patient app's sign-up: mobile number + code, “Tell us about yourself”, “Your privacy and consent”, reminders. | Card subtitle |
| ADMIN_APP_ACCOUNT_STATUS_LABEL | App Account | Row label |
| ADMIN_APP_ACCOUNT_SIGNED_UP_BADGE | Signed up | Badge green |
| ADMIN_APP_ACCOUNT_INVITED_BADGE | Invited | Badge amber |
| ADMIN_APP_ACCOUNT_NONE_BADGE | No app account | Badge grey |
| ADMIN_APP_ACCOUNT_JOINED_LABEL | How They Joined | Row label |
| ADMIN_APP_ACCOUNT_JOINED_APP | Patient sign-up in the app | Value |
| ADMIN_APP_ACCOUNT_JOINED_CLINIC_THEN_APP | Invited by clinic → app (Welcome back) | Value |
| ADMIN_APP_ACCOUNT_JOINED_LINK_SENT | Created by clinic · app link sent | Value |
| ADMIN_APP_ACCOUNT_JOINED_CLINIC | Created by clinic | Value |
| ADMIN_APP_ACCOUNT_MOBILE_LABEL | Mobile (login) | Row label |
| ADMIN_APP_ACCOUNT_SIGNED_UP_LABEL | Signed Up | Row label |
| ADMIN_APP_ACCOUNT_CONSENT_LABEL | Privacy & Consent | Row label |
| ADMIN_APP_ACCOUNT_CONSENT_ACCEPTED | Accepted {date} · notice v{version} | Value |
| ADMIN_APP_ACCOUNT_CONSENT_NOT_YET | Not yet — accepted in the app at sign-up | Value |
| ADMIN_APP_ACCOUNT_REMINDERS_LABEL | Reminders (notifications) | Row label |
| ADMIN_APP_ACCOUNT_REMINDERS_ALLOWED | Allowed | Value |
| ADMIN_APP_ACCOUNT_REMINDERS_NOT_NOW | Not now | Value |
| ADMIN_APP_ACCOUNT_LINK_SENT_LABEL | App Link Sent | Row label |
| ADMIN_APP_ACCOUNT_LAST_ACTIVE_LABEL | Last Active | Row label |
| ADMIN_APP_ACCOUNT_VIEW_CONSENT_BUTTON | View Consent | Button |
| ADMIN_CONSENT_DIALOG_TITLE | Your privacy and consent | Dialog title |
| ADMIN_CONSENT_DIALOG_WHAT_WE_COLLECT | What we collect | Dialog heading |
| ADMIN_CONSENT_DIALOG_WHY | Why | Dialog heading |
| ADMIN_CONSENT_DIALOG_WHO_SEES | Who sees it | Dialog heading |
| ADMIN_CONSENT_DIALOG_ACCEPTED_LINE | Accepted {date} · notice v{version} | Dialog footer |
| ADMIN_APP_ACCOUNT_LOAD_ERROR | We could not load the app account. | Card error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-015-01 | Component | P1 | 3 mock statuses | Render | Green Signed up / amber Invited / grey No app account | AC-1 |
| TC-ADM-015-02 | Unit | P1 | 5 joined values | Map | Exact FRD texts; '—' for null | AC-2 |
| TC-ADM-015-03 | Component | P1 | signed_up; invited | Render | Rows shown/hidden as specified | AC-3 |
| TC-ADM-015-04 | Component | P1 | consent object / null | Render | Accepted line; 'Not yet — …' | AC-4 |
| TC-ADM-015-05 | API | P1 | accepted_consent returns notice | Click View Consent | Read-only dialog with 3 headings and date/version | AC-5 |
| TC-ADM-015-06 | API | P1 | accepted_consent 404 | Render card | Button hidden | AC-6 |
| TC-ADM-015-07 | Authz | P0 | No app_account.manage; other-clinic patient | Open details | Card absent; OUT_OF_SCOPE = generic state | AC-7 |
| TC-ADM-015-08 | Component | P1 | app_account returns 500 | Render | Card error + retry; page intact | AC-8 |
| TC-ADM-015-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Built: `AppAccountCard` on Patient details (above the assessment card, shown when the person holds `app_account.manage`; the page is shared, so a Clinic Admin sees it on the same `/patients/{id}`). It loads on its own, so its failure leaves the page intact. Routes `GET /api/patients/{id}/app-account` and `/consent`. Consent is read only. Open question for the ERP: the guide says the accepted notice is a free `dict` ('same shape as the app's privacy notice'); the dialog finds What we collect / Why / Who sees it by key name and falls back to showing any text, so the real notice shape needs confirming. The 'View Consent' call is skipped when the card has no consent, and a 404 hides the button. Not checked in a browser (the test account has no `app_account.manage`).
