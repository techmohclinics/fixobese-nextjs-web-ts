# ADM-104 — Medicines events: staff notifications and audit expectations

| Field | Value |
| ----- | ----- |
| Epic | Patient medicines (Admin view) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: notification event types for 'Prescription issued' and 'Medicine stopped' (PENDING.md section 1, notification feed titles; no ERP task id yet) |
| Depends on | FND-014, FND-015, ADM-102, END-021 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 6.1, 6.2 |

**Description** — FRD 6.1 says a feed entry for the care team when a prescription is issued or a medicine is stopped, and 'Ending soon' on the Medicines tab (display only, SHR-009). The notification panel (FND-014) reads `portal.notifications.list`, whose feed has 11 fixed titles and a `link`; it is not confirmed that these two events are among them. Patient pushes (new prescription, dose change, stopped) are server/mobile concerns (END-021, OD-9) and not built here. Audit (6.2) is written by the server; this task verifies it. Open question 4: which feed titles cover prescription issued and medicine stopped, and does `link` open the patient's Medicines tab?

**Scope** — In: rendering the two events in the panel if the feed delivers them, link target `/admin/patients/<id>?tab=medicines`, verification of server audit entries (issue, stop with reason, PDF opened, master and settings changes). Out: patient push content, scheduled dose-change pushes (OD-9), Ending soon computation.

**Acceptance criteria**
- AC-1 Given the feed returns an entry for a prescription issued for a patient in the user's scope, Then the panel shows its `title` and `description` and clicking opens that patient's Medicines tab.
- AC-2 Given an entry whose patient is no longer in scope, When it is clicked, Then the not-found state is shown and nothing about the patient is revealed.
- AC-3 Given the feed has no such event type (ERP not ready), Then nothing is faked client-side and the task stays WAITING EXTERNAL.
- AC-4 Given audit verification, Then each of: prescription issued (every line, start date, change type, When to take), medicine stopped (with reason), PDF opened, change to Medications / Prescription dosage / Medicine slots / Medication settings produces an audit entry with user, role, date and time (API tests against staging).
- AC-5 Given a notification is read, Then `mark_read` is called and the unread count updates only after the server confirms.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_MEDICINES_NOTIFICATION_OPEN_ARIA | Open medicines of {patient} | Notification row aria-label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-104-01 | Component | P1 | Mock feed entry with link | Click it | Opens Medicines tab of that patient | AC-1 |
| TC-ADM-104-02 | Authz | P0 | Entry for out-of-scope patient | Click it | Not-found state, no patient name | AC-2 |
| TC-ADM-104-03 | Component | P2 | Feed without the event | Open panel | No synthetic entries | AC-3 |
| TC-ADM-104-04 | API | P1 | Staging with seeded actions | Perform each audited action; read audit | All entries present with user, role, timestamp | AC-4 |
| TC-ADM-104-05 | API | P2 | Mock mark_read failing | Click entry | Unread count unchanged until success | AC-5 |
| TC-ADM-104-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
