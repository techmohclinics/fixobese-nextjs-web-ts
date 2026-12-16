# ADM-118 — Delete a clinic document

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP C29 (Records rename/move/delete not built) |
| Depends on | ADM-111, FND-013, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 2.3 (Delete), 5 (Delete This Document?), 7 |

**Description** — Row action 'Delete' for documents added by the clinic or system (source clinic or system). Confirmation dialog titled 'Delete this document?' with the document card and the text 'It will be removed from the patient's records. You can't undo this.' and buttons Cancel and Delete. After the server confirms, the row disappears and the patient is told the document was removed (server push, FRD section 7). Prescription PDFs created by the system when a doctor issues a prescription: the FRD says 'clinic documents: delete' without exception; Open question 14: may a system-issued prescription PDF be deleted from Records (it is also referenced from the Medicines tab and ADM-102)? Proposed: not deletable until confirmed. Capability `document.manage`. Patient uploads use ADM-119 instead.

**Scope** — In: confirm dialog, delete, refresh, audit expectation, not offered for patient uploads. Out: patient uploads (ADM-119).

**Acceptance criteria**
- AC-1 Given a clinic document row and `document.manage`, When 'Delete' is chosen, Then the dialog 'Delete this document?' shows the document card and 'It will be removed from the patient's records. You can't undo this.' with Cancel and Delete.
- AC-2 Given Cancel is pressed, Then nothing is sent and the row stays.
- AC-3 Given Delete is pressed, Then the button is disabled while pending and the row disappears with the toast 'Document deleted.' only after the server confirms.
- AC-4 Given a patient upload row, Then the menu shows 'Remove from the patient's records' (ADM-119), not 'Delete'.
- AC-5 Given the server rejects (403, 404, 409 or 5xx), Then the row stays, the dialog shows the mapped message and no success is displayed.
- AC-6 Given a user without `document.manage`, Then the action is not shown and a direct call is refused with 403.
- AC-7 Given a successful delete, Then the server audit log records user, role, patient, document and timestamp.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_DELETE_ACTION | Delete | Row menu |
| ADMIN_RECORDS_DELETE_TITLE | Delete this document? | Dialog title |
| ADMIN_RECORDS_DELETE_BODY | It will be removed from the patient's records. You can't undo this. | Dialog body |
| ADMIN_RECORDS_DELETE_DONE_TOAST | Document deleted. | Toast |
| ADMIN_RECORDS_DELETE_ERROR | The document couldn't be deleted. Try again. | Inline |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-118-01 | Component | P1 | Clinic document | Choose Delete | Dialog text exact | AC-1 |
| TC-ADM-118-02 | Component | P1 | Dialog open | Press Cancel | No request | AC-2 |
| TC-ADM-118-03 | Component | P0 | Slow stub | Double-click Delete | One request; row gone after confirm | AC-3 |
| TC-ADM-118-04 | Component | P1 | Patient upload row | Open menu | Shows Remove, not Delete | AC-4 |
| TC-ADM-118-05 | API | P1 | Stub 409 | Delete | Row stays; message | AC-5 |
| TC-ADM-118-06 | Authz | P0 | User without document.manage | Open menu; call delete | No action; 403 | AC-6 |
| TC-ADM-118-07 | API | P1 | Staging when C29 exists | Delete; read audit | Audit entry | AC-7 |
| TC-ADM-118-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `records.delete` (C29). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Delete: confirm dialog with the exact text, Cancel sends nothing, one request with an Idempotency-Key, the row goes after the ERP answered. Offered for clinic documents only (source clinic); a system or prescription PDF is not offered (the ERP refuses it, open question 14). Route `/api/records/[id]/delete`. Tests TC-ADM-118-01, -04, -05, -08.
