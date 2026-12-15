# ADM-043 — Privacy & consent: publish, discard and version history

| Field | Value |
| ----- | ----- |
| Epic | A10 Super-admin settings: privacy, terms, clinics, care team, staff |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | none (note field and re-accept warning wording need BA confirmation) |
| Depends on | ADM-042, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 7.2 Privacy & Consent (Publish, Discard, Version History); ERP guide portal.privacy.publish |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Completes the Privacy & consent screen. 'Publish vN.N' (N.N = `next_version`) is enabled only when something changed; it calls `portal.privacy.publish` with `current` (the id from the editor, the concurrency token), the five fields and an optional `note` (max 140). Publishing creates a new version, records it in Version history and logs it; every patient is asked to accept the new version at their next sign-in (app answers 403 CONSENT_REQUIRED until then; not a portal concern). 'Discard' reverts unsaved changes. Version History: Version, note, date and who published it (`history[]`: version, note, published_on, published_by_name; newest first). Server rules to map to messages: stale `current` gives 409 CONFLICT (two simultaneous publishes: one gets 409); all fields must be filled: 'Fill every field before publishing.' (VALIDATION_ERROR with `fields`); `fields.officer_email` / `officer_phone`; '[DRAFT]' text left in a field (may name a field not on the form, so show the message at the top); 'Nothing has changed since the current version.' (no `fields`; a note-only change does not count); 'first version is published in Desk'. The FRD has no note input but the history has a note column: add an optional 'Version note' field (Open question 1). Because publishing forces every patient to re-accept, a confirmation dialog warns about it before sending (not in the FRD; Open question 2).

**Scope** — In: publish and discard actions, confirmation, note field, error mapping, history list, refresh after publish. Out: Editor and preview (ADM-042).

**Acceptance criteria**
- AC-1 Given nothing has changed, When the screen renders, Then 'Publish vN.N' is disabled; after any field change it is enabled and Discard reverts every field to the stored values.
- AC-2 Given the user presses Publish, When the confirmation dialog warns that every patient will be asked to accept again and the user confirms, Then `portal.privacy.publish` is called once with `current`, the fields and the note.
- AC-3 Given the server confirms, When publish succeeds, Then the screen shows the new 'Live' version, the history gains the new row (version, note, date, publisher name) and a success toast appears; before that nothing changes.
- AC-4 Given an empty field, When the server answers 'Fill every field before publishing.', Then each field named in `fields` shows its error and the message shows at the top.
- AC-5 Given 409 CONFLICT (someone else published), When Publish fails, Then a dialog says the notice changed, offers 'Reload', and the user's edits stay visible until they choose.
- AC-6 Given the '[DRAFT]' or 'Nothing has changed since the current version.' errors, When they come back without `fields`, Then the message is shown at the top of the form.
- AC-7 Given the user lacks `settings.privacy`, When publish is sent through the BFF, Then it answers 403 before the ERP is called.
- AC-8 Given the history is empty, When rendered, Then it shows 'No versions yet.'

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PRIVACY_PUBLISH_BUTTON | Publish v{version} | Button |
| ADMIN_PRIVACY_DISCARD_BUTTON | Discard | Button |
| ADMIN_PRIVACY_NOTE_LABEL | Version note (optional) | Field |
| ADMIN_PRIVACY_PUBLISH_CONFIRM_TITLE | Publish version {version}? | Dialog title |
| ADMIN_PRIVACY_PUBLISH_CONFIRM_BODY | Every patient will be asked to accept the new version at their next sign-in. | Dialog body |
| ADMIN_PRIVACY_FILL_EVERY_FIELD_ERROR | Fill every field before publishing. | Error (FRD wording) |
| ADMIN_PRIVACY_NOTHING_CHANGED_ERROR | Nothing has changed since the current version. | Error (ERP wording) |
| ADMIN_PRIVACY_DRAFT_TEXT_ERROR | Replace the [DRAFT] text before publishing. | Error |
| ADMIN_PRIVACY_CONFLICT_TITLE | The privacy notice was changed | Dialog title |
| ADMIN_PRIVACY_CONFLICT_BODY | Someone else published a version while you were editing. Reload to see it. | Dialog body |
| ADMIN_PRIVACY_PUBLISHED_TOAST | Version {version} published. | Toast |
| ADMIN_PRIVACY_HISTORY_TITLE | Version history | Section title |
| ADMIN_PRIVACY_HISTORY_COLUMN_VERSION | Version | Column |
| ADMIN_PRIVACY_HISTORY_COLUMN_NOTE | Note | Column |
| ADMIN_PRIVACY_HISTORY_COLUMN_DATE | Date | Column |
| ADMIN_PRIVACY_HISTORY_COLUMN_BY | Published by | Column |
| ADMIN_PRIVACY_HISTORY_EMPTY | No versions yet. | Empty state |
| ADMIN_PRIVACY_PUBLISH_ERROR | We could not publish. Try again. | Generic error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-043-01 | Component | P1 | Editor loaded | Edit then Discard; no edit | Publish disabled/enabled; Discard reverts | AC-1 |
| TC-ADM-043-02 | API | P0 | Fields filled | Publish; confirm | One publish call with current, fields, note | AC-2 |
| TC-ADM-043-03 | API | P0 | Delayed success | Publish | Version, history row and toast appear only after response | AC-3 |
| TC-ADM-043-04 | API | P0 | Mock fields error | Publish | Field errors + top message | AC-4 |
| TC-ADM-043-05 | API | P0 | Mock 409 | Publish | Conflict dialog; edits kept | AC-5 |
| TC-ADM-043-06 | API | P1 | Mock no-fields errors | Publish | Top message | AC-6 |
| TC-ADM-043-07 | Authz | P0 | Clinic Admin | POST publish via BFF | 403, no ERP call | AC-7 |
| TC-ADM-043-08 | Component | P2 | history=[] | Render | 'No versions yet.' | AC-8 |
| TC-ADM-043-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
