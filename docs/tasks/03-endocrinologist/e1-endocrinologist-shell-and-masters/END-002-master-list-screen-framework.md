# END-002 — Master list screen framework

| Field | Value |
| ----- | ----- |
| Epic | E1 Endocrinologist shell and masters |
| Portal | Endocrinologist (shared with Admin) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW (archive and cache open questions remain) |
| Blocked by | OD-3 (archive proposal is implemented), OD-new-1, OD-new-2 |
| Depends on | FND-005 (list components), FND-013 (list/dialog behaviour), FND-015 (audit), END-001 |
| FRD reference | Endocrinologist.txt 2.4, 9, 9.1, 11 |

**Progress (2026-12-15)** — Built on the shared list and dialog (FND-005/013): `MasterListScreen` driven by a descriptor (`src/components/masters/`), generic routes `GET/POST /api/masters/<master>` and `POST /api/masters/<master>/delete` driven by `src/lib/masters/erp-masters.ts` (add a master there, then a descriptor). The ERP returns every record with no paging or search, so search, sort and paging run in the browser; default sort is Last updated, newest first, page sizes 20/100/500/2500 and the "N of M" footer with the "Used in" note come from the shared list. Add and edit use one dialog; an edit sends the record's `id` and the `modified` from the list (a stale edit is a 409), the actor is never sent, a duplicate name shows on the field, an empty name shows its error and sends nothing, a double click sends one request, delete asks for confirmation and a record in use says to rename it. Tests TC-END-002-01, 02, 03, 04, 06, 07, 10, 12, 13, 14. **Open:** the ERP has no archive, no "in use" flag and no inactive state for dosage forms (OD-3: "in use" means rename only; the Archive button, "Show archived" and the inUse-based Delete/Archive swap are not built); other masters need extra fields (a descriptor `renderFields` extension, with END-005 to END-007); the "Delete {name}? This can't be undone." text is the shared delete confirmation ("This cannot be undone."); other screens see a new record when they next load the masters (no shared cache to invalidate yet); the discard-confirmation on closing a changed dialog is whatever the shared dialog does. Not checked in a browser or against the real ERP.

**Progress (2026-12-15)** — The framework now has two forms: `MasterListScreen` for name-only masters and `MasterPage` for masters with more fields (dosages, medications, lab tests). ERP lists are filtered in the browser; the in-use refusal and field messages are passed on. Tests in `src/components/masters/records-masters.test.tsx` and `src/lib/masters/records-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — One reusable master-list screen and add/edit dialog framework used by the five masters. Each master supplies a descriptor: title, subtitle, columns, form fields, validators, 'Used in' footer text and adapter. The framework owns search, sort, pager, row click, dialog chrome, inline validation, duplicate handling, archive/delete behaviour and audit expectations. Masters are shared across the platform: a record added here must appear immediately in every role's lists and screens that use it (cache invalidation).

**Scope**
- In: list (ID/search filter, default sort 'Last updated on' descending, page sizes 20/100/500/2500 default 20, 'N of M' footer), '+ Add <Master>' button, columns 'ID plus key fields' and a 'last updated' age column, row-click dialog, footer 'Used in …' note and record count, dialog (title, close ✕, footer Delete left on edit only / Cancel / Save), mandatory asterisk, inline errors with dialog staying open, duplicate message, archive/deactivate path, shared cache invalidation, loading/empty/error states, double-submit protection.
- Out: field sets per master (END-003..007); master permissions for other roles (Admin FRD).

**Acceptance criteria**
- AC-1 Given a master list, When it first loads, Then it is sorted by 'Last updated on' descending, shows 20 rows per page with page-size buttons 20, 100, 500, 2500 and the footer 'N of M' records plus the master's 'Used in …' note.
- AC-2 Given the ID/search filter, When the user types 'sema' (any case), Then rows filter as they type, case-insensitively, matching the ID/name column only.
- AC-3 Given a list, When the user clicks '+ Add <Master>' (for example '+ Add Medication'), Then an empty centred dialog opens with the title, a close ✕, and footer buttons Cancel and Save (no Delete).
- AC-4 Given a row, When it is clicked, Then the dialog opens pre-filled with the footer Delete (left), Cancel and Save (right).
- AC-5 Given mandatory fields are empty, When the user presses Save, Then each missing field shows its inline error, the dialog stays open, no request is sent and focus moves to the first invalid field; mandatory labels carry a red asterisk and the aria-required attribute.
- AC-6 Given the user saves a name that already exists, When the server (or pre-check) detects the duplicate, Then 'A record with this name already exists.' is shown inline on the name field and the dialog stays open (OD-new-2: trimmed, case-insensitive).
- AC-7 Given a save succeeds, When the server confirms, Then the dialog closes, the list refreshes with the record on top ('Last updated' now), and every other consumer of that master (dropdowns, Admin lists) sees it without reload after cache invalidation.
- AC-8 Given a save, When the user clicks Save twice quickly, Then exactly one create/update request is sent and one audit record exists (button disabled while pending, idempotency key).
- AC-9 Given an edit dialog of a record that is referenced by any prescription, dose step, medication default or OASIS mapping (server flag `inUse=true`), When the dialog renders, Then 'Delete' is replaced by 'Archive' (OD-3); archived records disappear from pickers, remain in history and show an 'Archived' badge when the list option 'Show archived' is ticked; renaming remains possible (FRD 11).
- AC-10 Given a record never referenced (`inUse=false`), When Delete is pressed, Then a confirmation 'Delete {name}? This can't be undone.' appears and, on confirm, the record is deleted; if the record became in use meanwhile the server returns a conflict and the dialog shows "{name} is now used in prescriptions and can't be deleted. Archive it instead." without losing the user's edits.
- AC-11 Given any save, archive or delete, When it succeeds, Then the server writes an audit record with the signed-in user's own name and role, action, record and UTC timestamp (YYYY-MM-DDTHH:MM:SS.SSSZ); the client never sends the actor.
- AC-12 Given the master has no rows, When the list renders, Then the shared empty state (existing COMMON_EMPTY_*) is shown with the '+ Add <Master>' button still available; given a load failure, Then the shared error state with Retry appears.
- AC-13 Given the user closes the dialog with unsaved changes, When ✕ or Cancel is pressed, Then the shared discard-confirmation (FND-013) appears; session timeout discards the form.

**Status transition notes** — QA must verify audit actor on every master type; UAT needs client answer on OD-3.

**Checklist**
- [ ] Dev: `MasterListScreen<TRecord>` + `MasterDialog` driven by a descriptor; adapter interface `MasterAdapter` (list, get, create, update, archive, delete)
- [ ] Labels: framework keys below; per-master keys in END-003..007
- [ ] Authorization: all five masters allowed for Endocrinologist only; other masters (practitioners, departments, appointment types, document types, body composition, complications, exercises, diet templates) not routable
- [ ] Audit: server-side actor/role; verify in contract test
- [ ] Notifications: none
- [ ] API adapter: typed `MasterAdapter` with error-code mapping (duplicate, in-use, validation, conflict) — wire in END-029
- [ ] Accessibility: dialog focus trap and restoration, aria-describedby for errors, asterisk plus aria-required
- [ ] Responsive: dialog becomes full-width sheet on small screens
- [ ] Tests written
- [ ] Docs: descriptor authoring guide

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_MASTER_ADD_BUTTON | + Add {master} | Add button (for example '+ Add Medication') |
| ENDO_MASTER_SEARCH_PLACEHOLDER | Search by ID or name | Filter box (proposed) |
| ENDO_MASTER_COLUMN_ID | ID | Column |
| ENDO_MASTER_COLUMN_LAST_UPDATED | Last updated | Column ('last updated' age) |
| ENDO_MASTER_LAST_UPDATED_AGE | {age} ago | Age cell |
| ENDO_MASTER_FOOTER_COUNT | {shown} of {total} records | Footer |
| ENDO_MASTER_DIALOG_ADD_TITLE | Add {master} | Dialog title (proposed) |
| ENDO_MASTER_DIALOG_EDIT_TITLE | Edit {master} | Dialog title (proposed) |
| ENDO_MASTER_DIALOG_CLOSE_ARIA | Close dialog | ✕ icon |
| ENDO_MASTER_DUPLICATE_ERROR | A record with this name already exists. | Inline duplicate error |
| ENDO_MASTER_REQUIRED_ERROR | This field is required. | Inline mandatory error (proposed; confirm FND shared required key) |
| ENDO_MASTER_ARCHIVE_BUTTON | Archive | Footer button for in-use records |
| ENDO_MASTER_ARCHIVE_CONFIRM | Archive {name}? It stays in existing histories and can no longer be picked. | Confirmation |
| ENDO_MASTER_ARCHIVED_BADGE | Archived | Row badge |
| ENDO_MASTER_SHOW_ARCHIVED_LABEL | Show archived | List option |
| ENDO_MASTER_DELETE_CONFIRM | Delete {name}? This can't be undone. | Confirmation |
| ENDO_MASTER_IN_USE_ERROR | {name} is now used in prescriptions and can't be deleted. Archive it instead. | Conflict (proposed) |
| ENDO_MASTER_SAVED_TOAST | {master} saved | Toast |
| ENDO_MASTER_ARCHIVED_TOAST | {master} archived | Toast |
| ENDO_MASTER_DELETED_TOAST | {master} deleted | Toast |
| existing | COMMON_BUTTON_SAVE, COMMON_BUTTON_CANCEL, COMMON_BUTTON_DELETE, COMMON_BUTTON_CLOSE, COMMON_PAGER_*, COMMON_SEARCH_*, COMMON_EMPTY_*, ERR_* | Shared |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-002-01 | Component | P0 | 45 medication fixtures with distinct updated times | Open list | Sorted by last updated desc; 20 rows; footer '20 of 45 records'; buttons 20/100/500/2500 | AC-1 |
| TC-END-002-02 | Component | P1 | Rows 'Semaglutide', 'Metformin' | Type 'SEMA', then 'sema' | Only Semaglutide in both; clearing restores all | AC-2 |
| TC-END-002-03 | Component | P1 | List | Click '+ Add Medication' | Empty dialog; footer Cancel + Save only; ✕ present | AC-3 |
| TC-END-002-04 | Component | P1 | List | Click row 'Metformin' | Pre-filled dialog with Delete (left), Cancel, Save | AC-4 |
| TC-END-002-05 | Component | P0 | Add dialog | Save with all empty | Inline errors on mandatory fields, dialog open, no request, focus on first invalid, asterisks visible | AC-5 |
| TC-END-002-06 | API | P0 | 'Metformin' exists | Create ' metformin ' | Duplicate error 'A record with this name already exists.' no new row | AC-6 |
| TC-END-002-07 | E2E | P1 | Admin session B open on same list | Endocrinologist adds 'Cetirizine' | Dropdown in prescribe screen and Admin list include it after invalidation | AC-7 |
| TC-END-002-08 | Component | P0 | Slow API fixture | Double-click Save | 1 request, button disabled, 1 audit row | AC-8 |
| TC-END-002-09 | Component | P0 | Record flagged inUse=true | Open dialog | 'Archive' instead of 'Delete'; archived row hidden until 'Show archived' ticked; archived badge shown | AC-9 |
| TC-END-002-10 | API | P0 | Record unused then referenced by another tab before confirm | Delete | Server conflict; message with name; edits preserved | AC-10 |
| TC-END-002-11 | API | P0 | Save/archive/delete | Inspect audit | Actor = 'Dr Mehta', role Endocrinologist, UTC ISO timestamp; client payload contains no actor | AC-11 |
| TC-END-002-12 | Component | P2 | Empty/failed list | Render | Empty state with Add button; error state with Retry | AC-12 |
| TC-END-002-13 | Component | P2 | Edited dialog | Press ✕ | Discard confirmation; confirm closes, cancel keeps | AC-13 |
| TC-END-002-14 | A11y | P1 | Dialog | Keyboard through dialog, Esc | Focus trapped, restored to row, errors announced | AC-5 |
| TC-END-002-LBL | Component | P1 | Labels table | Label check | All keys exist; no hard-coded text | all |
