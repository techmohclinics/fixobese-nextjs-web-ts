# ADM-034 — Profile & settings: notifications, consent and requests (read-only)

| Field | Value |
| ----- | ----- |
| Epic | A7 Patient details: Profile & settings tab |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P3 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B33: no endpoint for the patient's notification categories, research-database consent or per-patient requests; request list also needs ADM-035 |
| Depends on | ADM-029, ADM-035 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 2.5 Notifications & Consent, 2.6 Requests, 6.3 Consents in the App |

**Description** — Two read-only cards on the Profile & settings tab. Notifications & Consent: every notification category of ADM-039 with On or Off as the patient set it in the app, and the Research database consent as Given or Withdrawn; staff cannot change these ('A patient who wants a consent changed uses Privacy & consent in the app'). Requests: this patient's Patient requests with request number, type and status and an Open link to the request (ADM-036); empty 'No requests from this patient.' The other consents (Terms & privacy notice, Care & treatment) are locked in the app and change only through a Withdraw consent request; they are listed with the explanation of FRD 6.3. Open question: which source returns the consent and category state.

**Scope** — In: two read-only cards, categories list, consent states, request list, empty states. Out: Editing any choice, request handling (ADM-036).

**Acceptance criteria**
- AC-1 Given a patient, When the card renders, Then each category from ADM-039 shows On or Off and Research database shows Given or Withdrawn, with no edit control.
- AC-2 Given the patient has requests, When the Requests card renders, Then each row shows request number (PR-NNNN), type and status with an Open action that opens the request dialog (ADM-036).
- AC-3 Given the patient has no requests, When rendered, Then the card shows 'No requests from this patient.'
- AC-4 Given the user lacks `request.work`, When Requests renders, Then the card is not drawn (consultants see only the read-only categories if they hold `patient.view` for an assigned patient).
- AC-5 Given the patient is out of scope, When requested, Then the generic state appears and nothing is returned.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PROFILE_NOTIF_TITLE | Notifications & consent | Card title |
| ADMIN_PROFILE_NOTIF_ON | On | Value |
| ADMIN_PROFILE_NOTIF_OFF | Off | Value |
| ADMIN_PROFILE_RESEARCH_LABEL | Research database | Row label |
| ADMIN_PROFILE_CONSENT_GIVEN | Given | Value |
| ADMIN_PROFILE_CONSENT_WITHDRAWN | Withdrawn | Value |
| ADMIN_PROFILE_NOTIF_READ_ONLY_NOTE | Staff cannot change these choices. A patient who wants a consent changed uses Privacy & consent in the app. | Note |
| ADMIN_PROFILE_REQUESTS_TITLE | Requests | Card title |
| ADMIN_PROFILE_REQUESTS_OPEN_BUTTON | Open | Row action |
| ADMIN_PROFILE_REQUESTS_EMPTY | No requests from this patient. | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-034-01 | API | P2 | Mock categories | Render | On/Off, Given/Withdrawn; no controls | AC-1 |
| TC-ADM-034-02 | API | P2 | 2 requests | Render; Open | Rows PR-0012 etc.; dialog opens | AC-2 |
| TC-ADM-034-03 | Component | P2 | None | Render | Empty text | AC-3 |
| TC-ADM-034-04 | Authz | P1 | No request.work | Render | Card absent | AC-4 |
| TC-ADM-034-05 | Authz | P0 | Other-clinic patient | Request | Generic state | AC-5 |
| TC-ADM-034-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `profile_settings` (B33); its `requests` card is still null. Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — The Notifications & consent card is built on the `notifications` card of `portal.profile_settings.profile_settings` (B33): Push notifications and each category On or Off under its group, Research database, read-only note, no control. The ERP sends nothing without `notification_choice.view`, so then no card is drawn. `research_consent` is always null today (nothing records it), so the row reads "Not recorded yet" until the ERP fills it. The Requests card is not built: the ERP always sends `requests` as null (Phase 3) and ADM-035/036 are still blocked. The route passes on only the notifications card.
