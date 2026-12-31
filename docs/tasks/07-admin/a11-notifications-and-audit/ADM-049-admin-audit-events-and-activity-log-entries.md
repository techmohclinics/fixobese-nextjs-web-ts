# ADM-049 — Admin audit events and activity-log entries

| Field | Value |
| ----- | ----- |
| Epic | A11 Admin notifications and audit |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS (portal side done; ERP contract checklist and the Activity panel wait on ERP B34) |
| Blocked by | Showing the entries in the Comments & Activity panel needs ERP B34; the portal-side audit and the tests are buildable now |
| Depends on | FND-015, SHR-007, ADM-008 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 8 (Every create, update and send action ... audit trail); FRD_Fixobese_Admin_Home_Profile_Settings 8.2 Audit |

**Description** — Cross-cutting for the Admin module. (1) Server-side: Next.js route handlers record through the FND-015 `audit.record` helper the events the portal itself must record (denied writes, 403 on admin routes, failed saves of privacy publish etc.) without secrets, tokens or full request bodies. (2) ERP-recorded mutations are verified by contract tests, not re-recorded: create patient, send app link, patient edits, assessment save (which sections edited or entered), set active, privacy publish, clinic changes, care-team linking and unlinking, patient request status changes and replies, messages sent, resource/terms/grievance topic changes, notification default changes. Each entry has user, role, action, record and timestamp in the format YYYY-MM-DDTHH:MM:SS.SSSZ (UTC with ms); changes to personal details carry old and new values. (3) UI: add labels for the Admin activity event types shown by the shared Comments & Activity panel (SHR-007, ERP B34), for example 'Sent the app link to <patient> by WhatsApp'. Neither FRD defines an audit-trail screen for Super-admin to browse the log (Open question 1: is one wanted; no ERP endpoint exists). Open question 2: retention of the audit trail.

**Scope** — In: portal-side audit calls for admin routes, contract-test checklist of ERP audit entries, activity-event labels, timestamp format helper. Out: An audit viewer screen (not specified).

**Acceptance criteria**
- AC-1 Given an Admin route is called without the capability, When the BFF denies it, Then an audit entry with user, role, action 'denied', record type and UTC timestamp is written and no request body or token is logged.
- AC-2 Given the checklist of ERP-recorded actions, When the contract suite runs against the ERP sandbox, Then each listed action produces an audit entry with user, role, action, record and ISO timestamp with milliseconds.
- AC-3 Given a personal-details edit, When audited, Then the entry carries the old and new values (PII access restricted to Super-admin viewers, server-side).
- AC-4 Given an assessment save, When audited, Then the entry names the sections edited or entered.
- AC-5 Given activity events of the Admin module, When the shared Activity panel (SHR-007) renders them, Then each event type has a label key (for example 'Sent the app link to {patient} by WhatsApp') and unknown types fall back to a generic label.
- AC-6 Given the audit helper, When any admin route logs, Then passwords, OTPs, invite or reset tokens, session tokens and signed file URLs never appear in the entry (test with canary strings).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_ACTIVITY_EVENT_PATIENT_CREATED | Added patient {patient} | Activity event |
| ADMIN_ACTIVITY_EVENT_APP_LINK_SENT | Sent the app link to {patient} by WhatsApp | Activity event (FRD wording) |
| ADMIN_ACTIVITY_EVENT_ASSESSMENT_SECTIONS | Updated assessment sections: {sections} | Activity event |
| ADMIN_ACTIVITY_EVENT_PROFILE_CHANGED | Changed personal details | Activity event |
| ADMIN_ACTIVITY_EVENT_SET_ACTIVE | Marked {patient} {state} | Activity event |
| ADMIN_ACTIVITY_EVENT_UNKNOWN | Updated the record | Fallback event |
| existing: COMMON_ACTIVITY_*, PATIENT_ACTIVITY_EVENT_* | from FND-015 / SHR-007 | Activity panel |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-049-01 | Authz | P0 | Dietitian calls an admin route | Call | Audit 'denied' entry; no body/token | AC-1 |
| TC-ADM-049-02 | API | P0 | ERP sandbox | Run the checklist actions | Entry per action with required fields and ISO ms timestamp | AC-2 |
| TC-ADM-049-03 | API | P1 | Edit mobile | Save | Old/new values in entry | AC-3 |
| TC-ADM-049-04 | API | P1 | Save sections 6 and 7 | Save | Entry lists sections 6 and 7 | AC-4 |
| TC-ADM-049-05 | Component | P2 | Events incl. unknown type | Render activity | Labels; fallback for unknown | AC-5 |
| TC-ADM-049-06 | Unit | P0 | Canary secrets in request | Log through helper | Canaries absent | AC-6 |
| TC-ADM-049-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-17)** — Built the portal side. `src/lib/audit/denied.ts` is called from `staffCall`, so every route that the ERP refuses (FORBIDDEN or OUT_OF_SCOPE) writes one audit entry with user, role, endpoint, one record id, outcome 'denied' and a UTC ms timestamp; no body, query values, tokens or ERP text. It never changes the answer to the browser. `src/lib/audit/admin-events.ts` maps the Admin event types to the six labels, with 'Updated the record' for an unknown type. Tests TC-ADM-049-01, 05 and 06 pass (canary secrets absent). Still open: AC-2 to AC-4 need the ERP sandbox contract run and ERP B34 for the panel.

**Decision (2026-12-29) — portal-side refusal audit removed.** The ERP audits every refused call itself (answer 71), so the owner chose to rely on the ERP's record. Removed `src/lib/audit/denied.ts`, its call in `staffCall` and the three tests TC-ADM-049-01 (refused call audited). AC-1 (portal copy of each refusal) is now met by the ERP only, which this repo cannot show; the Admin audit screen must read refusals from the ERP. TC-ADM-049-05 and 06 stay. Checked with unit tests only; not checked in a browser or against the real ERP.
