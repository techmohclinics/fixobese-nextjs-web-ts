# ADM-139 — Food notifications, no-log alert and audit expectations

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task |
| Priority | P3 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: notification event for 'patient has not logged food for 3 days' and nutrition audit events (C15 to C22; PENDING.md section 1; no task id yet) |
| Depends on | FND-014, FND-015, ADM-132, ADM-137, ADM-138 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 15 |

**Description** — FRD 15: to the patient, reminders to log meals at the meal slot times and 'Your diet plan was updated by <dietitian>' (server/app, not built here); to the clinic, an OPTIONAL alert when a patient has not logged food for 3 days; audit trail: Meal slot and photo scan setting changes, and flagged custom foods, with user, role, record and timestamp; failed nutrition API calls are logged for support. This task wires the clinic alert in the notification panel (FND-014) if the feed delivers it (link opens the patient's Food log) and verifies the audit entries by API tests. Open question 28: is the 3-day alert wanted, who receives it (care team, front desk) and is '3 days' configurable? Nothing is synthesised client-side.

**Scope** — In: rendering and link target of the alert, audit verification tests. Out: creating notifications, patient reminders.

**Acceptance criteria**
- AC-1 Given the feed has a 'no food logged for 3 days' entry for a patient in the user's scope, Then the panel shows its title and description and clicking opens that patient's Food log tab.
- AC-2 Given the entry belongs to a patient now out of scope, When clicked, Then the not-found state is shown without patient data.
- AC-3 Given the feed has no such event, Then nothing is faked and the task stays WAITING EXTERNAL.
- AC-4 Given meal slot setting changes, photo scan setting changes and a flagged custom food (API tests), Then each produces an audit entry with user, role, record and timestamp.
- AC-5 Given a failed nutrition API call, Then the Food log shows no raw error text and the failure is logged for support (verified in server logs, not in the UI).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_FOODLOG_NOTIFICATION_OPEN_ARIA | Open food log of {patient} | Notification row aria-label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-139-01 | Component | P2 | Mock feed entry | Click | Opens Food log tab | AC-1 |
| TC-ADM-139-02 | Authz | P0 | Out-of-scope patient entry | Click | Not-found; no data | AC-2 |
| TC-ADM-139-03 | Component | P2 | Feed without event | Open panel | No synthetic entries | AC-3 |
| TC-ADM-139-04 | API | P1 | Staging | Change settings; flag a custom food; read audit | Three audit entries | AC-4 |
| TC-ADM-139-05 | API | P2 | Mock failing nutrition API | Open Food log | No raw error text | AC-5 |
| TC-ADM-139-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
