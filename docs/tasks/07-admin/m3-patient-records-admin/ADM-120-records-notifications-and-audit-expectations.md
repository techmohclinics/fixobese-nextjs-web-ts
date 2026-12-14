# ADM-120 — Records notifications and audit expectations

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: notification event for 'patient uploaded a document' and confirmation of audit coverage (PENDING.md section 1; C29 for move/remove) |
| Depends on | FND-014, FND-015, ADM-113, ADM-114, ADM-115 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 7 |

**Description** — Notifications: to the clinic, '<Patient> uploaded <name> (<category>)' with the patient's note appears in the portal notification panel (FND-014) and the patient's care team also sees it in their portals; to the patient, pushes are server-side ('New document from your clinic: <name>', 'Your clinic moved <name> to <category>' or removed it). Audit: every upload, view, download, rename, move and delete is recorded with user, role, patient, document and timestamp (YYYY-MM-DDTHH:MM:SS.SSSZ). The panel only renders what `portal.notifications.list` delivers (title, description, link); this task wires the link target and verifies audit through API tests. Open question 4 also applies (are patient uploads in the 11 fixed feed titles?).

**Scope** — In: rendering and link target of the patient-upload entry, audit verification tests. Out: creating notifications (server), push content.

**Acceptance criteria**
- AC-1 Given the feed has an entry for a patient upload in the user's scope, Then the panel shows its title and description (patient, document name, category, note) and clicking opens that patient's Records tab.
- AC-2 Given the entry belongs to a patient now out of scope, When clicked, Then the not-found state is shown without revealing patient data.
- AC-3 Given the entry opens the Records tab, Then the upload is shown with 'New' until a staff member views it (ADM-113).
- AC-4 Given the feed has no such event type, Then nothing is faked client-side.
- AC-5 Given an upload, view, download, rename, move and delete are each performed (API tests), Then each produces an audit entry with user, role, patient, document and an ISO timestamp with milliseconds and Z.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_NOTIFICATION_OPEN_ARIA | Open records of {patient} | Notification row aria-label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-120-01 | Component | P1 | Mock feed entry | Click | Opens Records tab | AC-1, AC-3 |
| TC-ADM-120-02 | Authz | P0 | Entry for out-of-scope patient | Click | Not-found; no patient data | AC-2 |
| TC-ADM-120-03 | Component | P2 | Feed without event | Open panel | No synthetic entries | AC-4 |
| TC-ADM-120-04 | API | P1 | Staging | Perform the six actions; read audit | Six audit entries with ISO ms Z timestamps | AC-5 |
| TC-ADM-120-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
