# ADM-116 — Rename a document

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP C29 (Records rename/move/delete not built; capability `document.manage` exists) |
| Depends on | ADM-111, FND-013, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 1.3, 2.3 (Rename), 5 (Rename Document), 7 |

**Description** — Row action 'Rename' for every document (clinic documents and patient uploads) for holders of `document.manage` (Business Admin, Clinic Admin). Dialog 'Rename document' with field 'Document name' pre-filled (mandatory, maximum 60) and buttons Cancel and 'Save name'. Built against a typed adapter and stub until the ERP delivers C29. Audited (every rename with user, role, patient, document and timestamp YYYY-MM-DDTHH:MM:SS.SSSZ). Open question 13: is the patient notified of a rename (FRD only lists move and remove)?

**Scope** — In: row action, dialog, validation, save, list refresh, audit expectation. Out: move (ADM-117), delete (ADM-118, ADM-119).

**Acceptance criteria**
- AC-1 Given a document row and `document.manage`, When 'Rename' is chosen from the row menu, Then the dialog opens with the current name pre-filled and focus in the field.
- AC-2 Given the field is empty or only spaces, When 'Save name' is pressed, Then 'Enter a document name.' is shown and no request is sent; 61 characters shows 'Document name can be at most 60 characters.'; 60 is accepted.
- AC-3 Given a valid name, When 'Save name' is pressed, Then the button is disabled while pending and the list shows the new name and 'Document renamed.' only after the server confirms.
- AC-4 Given the server rejects (403, 404, 409 or 5xx), Then the dialog stays open with the entered value, the mapped message is shown and the list is unchanged.
- AC-5 Given a user without `document.manage`, Then 'Rename' is not in the menu and a direct call is refused with 403.
- AC-6 Given a successful rename, Then the server audit log has an entry with user, role, patient, document, old and new name and timestamp.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_RENAME_ACTION | Rename | Row menu |
| ADMIN_RECORDS_RENAME_TITLE | Rename document | Dialog |
| ADMIN_RECORDS_RENAME_NAME_LABEL | Document name | Field |
| ADMIN_RECORDS_RENAME_SAVE_BUTTON | Save name | Button |
| ADMIN_RECORDS_RENAME_DONE_TOAST | Document renamed. | Toast |
| ADMIN_RECORDS_RENAME_ERROR | The document couldn't be renamed. Try again. | Inline |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-116-01 | Component | P1 | Stub | Choose Rename on a row | Pre-filled dialog | AC-1 |
| TC-ADM-116-02 | Unit | P0 | Field | '', '   ', 60 chars, 61 chars | Required error; required error; ok; max error | AC-2 |
| TC-ADM-116-03 | Component | P0 | Slow stub | Save name twice | One request; list and toast after confirm | AC-3 |
| TC-ADM-116-04 | API | P1 | Stub 409 and 500 | Save | Dialog kept; message; list unchanged | AC-4 |
| TC-ADM-116-05 | Authz | P0 | User without document.manage | Open menu; call rename | No Rename; 403 | AC-5 |
| TC-ADM-116-06 | API | P1 | Staging when C29 exists | Rename; read audit | Audit entry | AC-6 |
| TC-ADM-116-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `records.rename` (C29). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Rename: row menu "More" (shown with `document.manage`; the ERP decides again on every call) > Rename, dialog pre-filled, empty and over 60 refused with no request, the list reloads and the toast shows only after the ERP answered; a failure keeps the dialog and the typed value. Route `/api/records/[id]/rename` (`portal.records.rename`). The ERP's "Use up to 60 characters" is shown in our own words. Open question 13 (patient notified of a rename): the ERP does not notify. Tests TC-ADM-116-01, -04, -05, -07, -08.
