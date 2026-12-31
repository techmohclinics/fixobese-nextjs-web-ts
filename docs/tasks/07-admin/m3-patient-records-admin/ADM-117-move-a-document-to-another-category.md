# ADM-117 — Move a document to another category

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP C29 (Records rename/move/delete not built) |
| Depends on | ADM-111, ADM-125, FND-013, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 2.3 (Move), 5 (Move To), 7 |

**Description** — Row action 'Move to another category' for every document (used when a patient picked the wrong category). Dialog 'Move to' shows '<name> · now in <category>' and the two categories, the current one marked 'Where it is now'; buttons Cancel and Move. The current category cannot be chosen again. The document type changes to the first active type of the new category unless staff pick another (so the dialog also offers a Document type select limited to active types of the target category). The patient is notified 'Your clinic moved <name> to <category>' (push is server-side). Document types: the API forbids changing a type's own category when in use, but a document's category is moved here. Capability `document.manage`.

**Scope** — In: dialog, validation, type pre-selection, save, refresh, audit expectation. Out: rename (ADM-116), delete (ADM-118, ADM-119).

**Acceptance criteria**
- AC-1 Given a document in 'Reports', When Move is chosen, Then the dialog shows '<name> · now in Reports', both categories, with Reports marked 'Where it is now' and disabled, and Move disabled until 'Prescriptions' is chosen.
- AC-2 Given a category is chosen, Then the Document type select is pre-set to the first active type of that category and lists only active types of that category; staff may pick another.
- AC-3 Given a valid choice, When Move is pressed, Then the button shows a pending state (no double submit) and the row shows the new category and type only after the server confirms, with the toast 'Document moved.'.
- AC-4 Given the server rejects the move (403, 404, 409, 422 or 5xx), Then the dialog stays open and the mapped message is shown; the list is unchanged.
- AC-5 Given a user without `document.manage`, Then the action is not in the menu and a direct call is refused with 403.
- AC-6 Given a successful move of a patient upload, Then the tile counts update after refetch and the server audit log records user, role, patient, document, old and new category and timestamp.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_MOVE_ACTION | Move to another category | Row menu |
| ADMIN_RECORDS_MOVE_TITLE | Move to | Dialog |
| ADMIN_RECORDS_MOVE_NOW_IN_LABEL | {name} · now in {category} | Dialog subtitle |
| ADMIN_RECORDS_MOVE_WHERE_NOW_BADGE | Where it is now | Badge |
| ADMIN_RECORDS_MOVE_BUTTON | Move | Button |
| ADMIN_RECORDS_MOVE_DONE_TOAST | Document moved. | Toast |
| ADMIN_RECORDS_MOVE_ERROR | The document couldn't be moved. Try again. | Inline |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-117-01 | Component | P1 | Report document | Open Move | Reports disabled and marked; Move disabled | AC-1 |
| TC-ADM-117-02 | Component | P1 | Types master | Choose Prescriptions | First active type pre-set; only active listed | AC-2 |
| TC-ADM-117-03 | Component | P0 | Slow stub | Press Move twice | One request; row updates after confirm; toast | AC-3 |
| TC-ADM-117-04 | API | P1 | Stub 422 / 500 | Move | Dialog kept; message; list unchanged | AC-4 |
| TC-ADM-117-05 | Authz | P0 | User without document.manage | Open menu; call move | No action; 403 | AC-5 |
| TC-ADM-117-06 | API | P1 | Staging when C29 exists | Move a patient upload; read tiles and audit | Tiles updated; audit entry | AC-6 |
| TC-ADM-117-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `records.move` (C29). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Move: dialog with "{name} · now in {category}", the current category disabled and marked "Where it is now", Move disabled until the other is chosen, Document type select from `records.upload_options` (active types, first pre-set). A refused type (a patient's upload to a staff-only type) shows our message. Route `/api/records/[id]/move`, `/api/records/upload-options`. The ERP tells the patient, and only for a type they see. Tests TC-ADM-117-01, -04, -07, -08.
