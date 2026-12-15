# ADM-044 — Terms and conditions and grievance topics (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | A10 Super-admin settings: privacy, terms, clinics, care team, staff |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | CANCELLED |
| Blocked by | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team) |
| Depends on | ADM-042, ADM-043, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 6 Privacy & Consent (Super-admin): 6.1 Terms and Conditions, 6.2 Grievance Topics, 6.3 Consents in the App |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Two more cards on Administration > Privacy & consent. Terms and Conditions: shows the live version, 'Last updated <date>' and its sections as the app shows them under Help > Terms and conditions (default sections: Using the app, No medical advice, Your package, Your account, Changes to these terms). 'Edit' opens 'Edit terms and conditions' with a heading and text per section (every section needs both). 'Publish v<next>' publishes a new version, updates 'Last updated' in the app and adds a history entry with version, date and name. Publishing terms does NOT ask patients to accept again (unlike the privacy notice). Grievance Topics: the list the app shows under Raise a grievance > What is this about? (defaults: Correct my data, My data request was not answered, Consent or privacy concern, Data shared without my consent, Something else); 'Add' appends a topic (max 50 characters, unique); remove (✕) removes a topic (grievances already raised keep their topic; at least one topic must remain). Admin / Support has view access only, Super-admin edits. 6.3 (Consents in the App) is explanatory: Terms & privacy notice and Care & treatment are locked in the app ('This consent is needed to use the app, so it can't be switched off here. To stop, use Withdraw consent or Delete account.'), Research database and Push notifications are switches; nothing to build here beyond the help text. Open question: the capability (`settings.privacy` is the only related code and Admin lacks it, but the FRD gives Admin view access).

**Scope** — In: terms card, edit dialog, publish, history, topics list with add/remove and rules. Out: Privacy notice (ADM-042, ADM-043).

**Acceptance criteria**
- AC-1 Given the Terms card, When rendered, Then it shows the live version, 'Last updated <date>' and the sections with heading and text.
- AC-2 Given 'Edit terms and conditions', When a section has an empty heading or text, Then an error shows and Publish is disabled; with all filled 'Publish v<next>' is enabled.
- AC-3 Given publish is confirmed and the server answers, When it succeeds, Then 'Last updated' and the history (version, date, name) update, and no re-acceptance warning is shown (unlike ADM-043).
- AC-4 Given Grievance Topics, When 'Add' is used with an empty, over-50-character or duplicate topic, Then an error shows; a valid topic is appended at the end of the list.
- AC-5 Given only one topic remains, When remove is pressed, Then removal is blocked with 'At least one topic must remain.'
- AC-6 Given a topic is removed, When confirmed, Then it disappears from the list, and already raised grievances keep their topic text.
- AC-7 Given an Admin / Support user, When the cards render, Then they are read-only (no Edit, Add, Remove); a direct write is refused with 403 by the server.
- AC-8 Given the audit rule, When terms or topics change, Then the change is recorded server-side.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_TERMS_TITLE | Terms and conditions | Card title |
| ADMIN_TERMS_LAST_UPDATED | Last updated {date} | Caption |
| ADMIN_TERMS_EDIT_BUTTON | Edit | Button |
| ADMIN_TERMS_EDIT_TITLE | Edit terms and conditions | Dialog title |
| ADMIN_TERMS_SECTION_HEADING_LABEL | Heading | Field |
| ADMIN_TERMS_SECTION_TEXT_LABEL | Text | Field |
| ADMIN_TERMS_PUBLISH_BUTTON | Publish v{version} | Button |
| ADMIN_TERMS_NO_REACCEPT_NOTE | Publishing new terms does not ask patients to accept again. | Note |
| ADMIN_TERMS_SECTION_REQUIRED_ERROR | Every section needs a heading and text. | Error |
| ADMIN_TERMS_PUBLISHED_TOAST | Terms version {version} published. | Toast |
| ADMIN_TOPICS_TITLE | Grievance topics | Card title |
| ADMIN_TOPICS_ADD_BUTTON | Add | Button |
| ADMIN_TOPICS_ADD_PLACEHOLDER | New topic | Input placeholder |
| ADMIN_TOPICS_REMOVE_ARIA | Remove topic {topic} | Remove aria-label |
| ADMIN_TOPICS_TOO_LONG_ERROR | Use at most 50 characters. | Error |
| ADMIN_TOPICS_DUPLICATE_ERROR | This topic already exists. | Error |
| ADMIN_TOPICS_LAST_ONE_ERROR | At least one topic must remain. | Error |
| ADMIN_TOPICS_REMOVE_CONFIRM | Remove “{topic}”? Grievances already raised keep their topic. | Confirm |
| ADMIN_CONSENT_LOCKED_EXPLANATION | This consent is needed to use the app, so it can't be switched off here. To stop, use Withdraw consent or Delete account. | Help text |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-044-01 | API | P2 | Mock terms | Render | Version, date, sections | AC-1 |
| TC-ADM-044-02 | Unit | P1 | Section with empty text | Edit | Error; Publish disabled | AC-2 |
| TC-ADM-044-03 | API | P1 | Delayed success | Publish | History/date after response; no re-accept warning | AC-3 |
| TC-ADM-044-04 | Unit | P1 | '', 51 chars, existing topic, new topic | Add | Errors; valid appended | AC-4 |
| TC-ADM-044-05 | Component | P1 | One topic | Remove | Blocked with message | AC-5 |
| TC-ADM-044-06 | Component | P2 | Several topics | Remove; confirm | Removed; wording kept in confirm | AC-6 |
| TC-ADM-044-07 | Authz | P0 | Admin / Support | Render; POST | Read-only; 403 | AC-7 |
| TC-ADM-044-08 | API | P1 | ERP contract test | Change terms/topics | Audit entry | AC-8 |
| TC-ADM-044-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
