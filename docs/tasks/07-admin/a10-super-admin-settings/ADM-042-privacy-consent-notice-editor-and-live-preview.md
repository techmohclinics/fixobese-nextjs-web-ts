# ADM-042 — Privacy & consent: notice editor and live preview

| Field | Value |
| ----- | ----- |
| Epic | A10 Super-admin settings: privacy, terms, clinics, care team, staff |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | Open question 1 (first version published in Desk) does not block coding |
| Depends on | FND-013, FND-017, SHR-011, ADM-005 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 7.2 Privacy & Consent; ERP guide portal.privacy.editor, portal.privacy.preview |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Super-admin screen Administration > Privacy & consent (capability `settings.privacy`, Business Admin only): the content the app shows on 'Your privacy and consent' and 'Privacy notice'. Subtitle: 'What the app shows on “Your privacy and consent” and “Privacy notice”. Publishing a new version asks every patient to accept again at their next sign-in.' Current Version: 'Privacy notice vN.N' with a 'Live' badge and 'Last updated DD MMM YYYY' (`current` of `portal.privacy.editor`; null on a new site). Fields: Organisation Name Shown to Patients (mandatory; used in 'Who sees it' and 'Who can see it'), How Long We Keep Data (mandatory; fills section 5; ERP max 5000), Grievance Officer Name, Email (valid format), Phone (all mandatory; ERP max 140 each). Preview: the seven sections exactly as the app shows them (1. What we collect; 2. Why we use it; 3. Who can see it; 4. Research (only if you agree); 5. How long we keep it; 6. Your rights; 7. Questions or complaints) from `portal.privacy.preview` (saves nothing; returns `version`, `summary[]`, `sections[]`). Publishing, Discard and history are ADM-043. Open question 1: the ERP refuses to publish version 1.0 on a new site ('first version is published in Desk') although `editor` returns `next_version: '1.0'`: what does the portal show on a new site (assumed: read-only preview with an explanation). Open question 2: the FRD says Admin / Support has no access to this screen; the catalogue agrees (`settings.privacy` is Business Admin only).

**Scope** — In: screen, editor form, validation, preview call (debounced), version header, new-site state. Out: Publish, discard, history (ADM-043); Terms (ADM-044).

**Acceptance criteria**
- AC-1 Given a Business Admin, When the screen opens, Then it shows the subtitle, 'Privacy notice vN.N' with a 'Live' badge and 'Last updated DD MMM YYYY' and the five fields prefilled from `portal.privacy.editor`.
- AC-2 Given a user without `settings.privacy` (Clinic Admin, consultants), When the route is opened, Then the forbidden state shows and the BFF refuses the editor call with 403.
- AC-3 Given the fields, When Organisation, How Long We Keep Data, Officer Name, Email or Phone are empty, Then each shows a mandatory error; Email must be a valid format; Phone follows the ERP `fields.officer_phone` rule; lengths follow the ERP limits.
- AC-4 Given the user edits a field, When they pause typing, Then `portal.privacy.preview` is called and the seven sections update in the app's order and wording; nothing is saved.
- AC-5 Given the preview returns '[DRAFT]' placeholders, When rendered, Then they are shown as returned so the user sees what blocks publishing (ADM-043).
- AC-6 Given `current` is null (new site), When the screen opens, Then no 'Live' badge shows, the preview works, and a notice explains that the first version is published in Desk.
- AC-7 Given the editor request fails, When the screen opens, Then a generic error with retry is shown (no raw message).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PRIVACY_TITLE | Privacy & consent | Page title |
| ADMIN_PRIVACY_SUBTITLE | What the app shows on “Your privacy and consent” and “Privacy notice”. Publishing a new version asks every patient to accept again at their next sign-in. | Subtitle |
| ADMIN_PRIVACY_CURRENT_VERSION | Privacy notice v{version} | Current version |
| ADMIN_PRIVACY_LIVE_BADGE | Live | Badge |
| ADMIN_PRIVACY_LAST_UPDATED | Last updated {date} | Caption |
| ADMIN_PRIVACY_ORG_LABEL | Organisation Name Shown to Patients | Field |
| ADMIN_PRIVACY_RETENTION_LABEL | How Long We Keep Data | Field |
| ADMIN_PRIVACY_RETENTION_HELPER | Fills section 5 of the privacy notice. | Helper |
| ADMIN_PRIVACY_OFFICER_NAME_LABEL | Grievance Officer — Name | Field |
| ADMIN_PRIVACY_OFFICER_EMAIL_LABEL | Grievance Officer — Email | Field |
| ADMIN_PRIVACY_OFFICER_PHONE_LABEL | Grievance Officer — Phone | Field |
| ADMIN_PRIVACY_REQUIRED_ERROR | This field is required. | Error |
| ADMIN_PRIVACY_EMAIL_ERROR | Enter a valid email address. | Error |
| ADMIN_PRIVACY_PHONE_ERROR | Enter a valid phone number. | Error |
| ADMIN_PRIVACY_PREVIEW_TITLE | Preview | Section title |
| ADMIN_PRIVACY_NEW_SITE_NOTICE | The first version is published in Desk. You can preview the next version here. | Notice |
| ADMIN_PRIVACY_LOAD_ERROR | We could not load the privacy notice. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-042-01 | API | P1 | Editor mock v1.2 | Open | Header, badge, date, prefilled fields | AC-1 |
| TC-ADM-042-02 | Authz | P0 | Clinic Admin | Open route; call BFF | Forbidden; 403 | AC-2 |
| TC-ADM-042-03 | Unit | P1 | Empty fields; bad email; >5000 chars | Edit | Errors | AC-3 |
| TC-ADM-042-04 | API | P1 | Preview mock | Type and pause | Debounced preview; 7 sections; no save call | AC-4 |
| TC-ADM-042-05 | Component | P2 | Preview with [DRAFT] | Render | Shown as returned | AC-5 |
| TC-ADM-042-06 | API | P2 | editor.current=null | Open | No badge; notice shown | AC-6 |
| TC-ADM-042-07 | Component | P1 | editor 500 | Open | Error + retry | AC-7 |
| TC-ADM-042-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
