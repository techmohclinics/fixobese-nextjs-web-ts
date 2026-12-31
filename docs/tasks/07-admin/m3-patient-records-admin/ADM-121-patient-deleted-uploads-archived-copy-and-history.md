# ADM-121 — Patient-deleted uploads: archived copy and history

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP C29 (records lifecycle) and the patient app delete flow; no ERP task id for the archived copy |
| Depends on | ADM-111, ADM-113, ADM-127 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 5 (Patient Deletes Their Own Upload), 6.2 (Patient Delete) |

**Description** — When a patient deletes their own upload the app removes it at once; the clinic keeps an archived copy for the medical record (setting 'Keep an archived copy for the clinic', on by default, ADM-127) and the staff list shows 'Deleted by patient' in history. The ERP guide documents no endpoint or list state for deleted documents (`records.documents` has no deleted filter). Open question 16: where does staff see the history (a 'Deleted' filter on Records, a separate history section) and can staff still open the archived copy? Built only after the ERP defines it.

**Scope** — In: display of deleted-by-patient items in a history view and viewer access to the archived copy, honouring the setting. Out: the patient app behaviour, the setting UI (ADM-127).

**Acceptance criteria**
- AC-1 Given a patient has deleted an upload and archiving is on, Then staff see an entry marked 'Deleted by patient' with name, category, date and the deletion date in the history view.
- AC-2 Given archiving is off, Then no archived copy is offered and the history shows only that a deletion happened (if the ERP provides it).
- AC-3 Given the archived copy is opened, Then it is read-only (view/download via ADM-113 rules) and audited.
- AC-4 Given the user lacks `document.view` or the patient is out of scope, Then the server refuses with 403 and the UI shows the generic not-found state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_DELETED_BY_PATIENT_BADGE | Deleted by patient | Badge in history |
| ADMIN_RECORDS_DELETED_ON_LABEL | Deleted on {date} | History row |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-121-01 | Component | P2 | Stub with a deleted item | Open history | Badge and dates shown | AC-1 |
| TC-ADM-121-02 | Component | P2 | Stub without archive | Open history | No view button | AC-2 |
| TC-ADM-121-03 | API | P2 | Stub archived copy | Open copy | Read-only; audit | AC-3 |
| TC-ADM-121-04 | Authz | P0 | No document.view / other clinic | Call history | 403; not-found state | AC-4 |
| TC-ADM-121-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
