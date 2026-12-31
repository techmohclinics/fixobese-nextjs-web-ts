# ADM-119 — Remove a patient upload with a reason

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP C29 (Records rename/move/delete not built; capability `document.manage` 'remove a patient upload with a reason') |
| Depends on | ADM-111, ADM-118, FND-013, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 1.3, 2.3, 5 (Remove a Patient Upload), 7 |

**Description** — For patient (app) uploads the row action is 'Remove from the patient's records' with a mandatory Reason: Duplicate, Wrong patient, Not readable, Other (with free text). The patient is told 'Your clinic removed <name>: <reason>' (server push). The reason is stored in the audit trail. Open question 15: maximum length of the 'Other' text is not in the FRD (proposed 140, like other 'Other' fields in the ERP guide).

**Scope** — In: dialog, reason select and text, validation, save, refresh, audit expectation. Out: clinic document delete (ADM-118), patient self-delete (ADM-121).

**Acceptance criteria**
- AC-1 Given a patient upload and `document.manage`, When the action is chosen, Then a dialog opens with the document card and a mandatory Reason with the options Duplicate, Wrong patient, Not readable and Other.
- AC-2 Given no reason, When Remove is pressed, Then 'Choose a reason.' is shown and nothing is sent; given 'Other' with empty text, Then 'Describe the reason.' is shown.
- AC-3 Given 'Other' text longer than the maximum (proposed 140), Then 'The reason can be at most 140 characters.' is shown.
- AC-4 Given a valid reason, When Remove is pressed, Then the button is disabled while pending and the row disappears with the toast 'Document removed.' only after the server confirms.
- AC-5 Given the server rejects the request, Then the row stays, the dialog shows the mapped message and no success is displayed.
- AC-6 Given a user without `document.manage`, Then the action is not shown and a direct call is refused with 403.
- AC-7 Given a successful removal, Then the audit log records user, role, patient, document, reason and timestamp.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_REMOVE_ACTION | Remove from the patient's records | Row menu |
| ADMIN_RECORDS_REMOVE_TITLE | Remove this upload? | Dialog title (proposed) |
| ADMIN_RECORDS_REMOVE_REASON_LABEL | Reason | Select |
| ADMIN_RECORDS_REMOVE_REASON_DUPLICATE | Duplicate | Option |
| ADMIN_RECORDS_REMOVE_REASON_WRONG_PATIENT | Wrong patient | Option |
| ADMIN_RECORDS_REMOVE_REASON_NOT_READABLE | Not readable | Option |
| ADMIN_RECORDS_REMOVE_REASON_OTHER | Other | Option |
| ADMIN_RECORDS_REMOVE_OTHER_PLACEHOLDER | Describe the reason | Textarea |
| ADMIN_RECORDS_REMOVE_REASON_ERROR | Choose a reason. | Inline |
| ADMIN_RECORDS_REMOVE_OTHER_ERROR | Describe the reason. | Inline |
| ADMIN_RECORDS_REMOVE_OTHER_MAX_ERROR | The reason can be at most 140 characters. | Inline (proposed) |
| ADMIN_RECORDS_REMOVE_BUTTON | Remove | Button |
| ADMIN_RECORDS_REMOVE_DONE_TOAST | Document removed. | Toast |
| ADMIN_RECORDS_REMOVE_ERROR | The document couldn't be removed. Try again. | Inline |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-119-01 | Component | P1 | Patient upload | Choose Remove | Dialog with four reasons | AC-1 |
| TC-ADM-119-02 | Component | P0 | Dialog | Press Remove with none; with Other and empty text | Required errors; no request | AC-2 |
| TC-ADM-119-03 | Unit | P1 | Other text | 141 characters | Max error | AC-3 |
| TC-ADM-119-04 | Component | P0 | Slow stub | Choose Wrong patient; Remove twice | One request; row gone after confirm | AC-4 |
| TC-ADM-119-05 | API | P1 | Stub 500 | Remove | Row stays; message | AC-5 |
| TC-ADM-119-06 | Authz | P0 | User without document.manage | Open menu; call remove | No action; 403 | AC-6 |
| TC-ADM-119-07 | API | P1 | Staging when C29 exists | Remove; read audit | Audit has reason | AC-7 |
| TC-ADM-119-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `records.remove` (C29). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Remove with a reason: Duplicate, Wrong patient, Not readable, Other (text required). The text limit is **300**, the ERP's own, not the proposed 140 (the label says 300). The text goes only with Other. Idempotency-Key sent. Route `/api/records/[id]/remove`. Tests TC-ADM-119-01, -08.
