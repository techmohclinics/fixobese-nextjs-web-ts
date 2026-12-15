# END-003 — Dosage Forms master

| Field | Value |
| ----- | ----- |
| Epic | E1 Endocrinologist shell and masters |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | END-002 |
| Depends on | END-002, END-029 (adapter) |
| FRD reference | Endocrinologist.txt 9.3 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Endpoints exist: `portal.masters.dosage_forms/save_dosage_form/delete_dosage_form`. No paging or search (filter in the browser); no `active` flag, so a form in use can be renamed but not retired; delete of an in-use record gives 422. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Built as the first master on the framework: `/endocrinologist/dosage-forms` (list of the ERP's dosage forms, add, rename, delete; the name is the id, so editing renames it). Labels `ENDO_DOSAGE_FORMS_*`, `ENDO_MASTER_*`. The task's extra rules (case-insensitive duplicate check, 140 characters) are the ERP's; the portal shows the ERP's duplicate message on the name field. The "last updated" column shows the age ("5 min ago"). Not checked in a browser or against the real ERP.

**Description** — Master of dosage forms (Tablet, Capsule, Injection, Syrup, Cream, Sachet, Drops) used by Medications and the prescription table.

**Scope** — In: list (column Dosage Form), dialog field Dosage Form, uniqueness, archive/delete per END-002. Out: the framework.

**Acceptance criteria**
- AC-1 Given the screen, When it opens, Then the title is 'Dosage forms', the subtitle 'Tablet, capsule, injection…', the column 'Dosage Form' and the button '+ Add Dosage Form'.
- AC-2 Given the dialog, When Dosage Form is empty, Then Save shows the required error; the field is marked with a red asterisk.
- AC-3 Given a record 'Tablet' exists, When the user adds 'tablet', Then 'A record with this name already exists.' is shown.
- AC-4 Given a new form 'Gel' is saved, When the user opens Medications, Then 'Gel' appears in the Dosage form dropdown immediately.
- AC-5 Given 'Injection' is used by Semaglutide, When the user edits it, Then it can be renamed to 'Injection (pen)' (history keeps linking) and cannot be deleted; Archive is offered; archived forms are not listed for new medications but display on existing ones.
- AC-6 Given the seed list (Tablet, Capsule, Injection, Syrup, Cream, Sachet, Drops), When a fresh environment is provisioned, Then all seven exist (seed script, not UI).

**Checklist**
- [ ] Dev (descriptor + seed)  [ ] Labels  [ ] Authorization (Endocrinologist, Admin only)  [ ] Audit (via END-002)  [ ] Notifications n/a  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_DOSAGE_FORMS_TITLE | Dosage forms | Screen title |
| ENDO_DOSAGE_FORMS_SUBTITLE | Tablet, capsule, injection… | Subtitle |
| ENDO_DOSAGE_FORMS_MASTER_NAME | Dosage Form | '+ Add Dosage Form', dialog title |
| ENDO_DOSAGE_FORMS_COLUMN_NAME | Dosage Form | Column |
| ENDO_DOSAGE_FORMS_NAME_LABEL | Dosage Form | Dialog field |
| ENDO_DOSAGE_FORMS_NAME_PLACEHOLDER | e.g. Tablet | Field placeholder (proposed) |
| ENDO_DOSAGE_FORMS_NAME_REQUIRED_ERROR | Dosage form is required. | Inline error (proposed) |
| ENDO_DOSAGE_FORMS_USED_IN_NOTE | Used in Medications and the prescription table | Footer (proposed, OD-new-1) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-003-01 | Component | P1 | Seeded forms | Open screen | Title, subtitle, column, '+ Add Dosage Form', 7 rows | AC-1, AC-6 |
| TC-END-003-02 | Component | P1 | Add dialog | Save empty | Required error on Dosage Form | AC-2 |
| TC-END-003-03 | API | P0 | 'Tablet' exists | Add 'tablet' | Duplicate message | AC-3 |
| TC-END-003-04 | E2E | P1 | Medications dialog open in other tab | Add 'Gel' | Appears in Medication dosage form dropdown | AC-4 |
| TC-END-003-05 | API | P0 | 'Injection' used by Semaglutide | Rename; then Delete | Rename OK, history shows new name; delete refused, Archive shown | AC-5 |
| TC-END-003-06 | Authz | P0 | Dietitian session | GET/POST dosage forms | 403 | AC-1 |
| TC-END-003-07 | Component | P2 | Boundary | Name 1 char / 100 chars / whitespace only | Accepted / accepted (server limit TBD) / required error | AC-2 |
| TC-END-003-LBL | Component | P1 | Labels | Label check | Pass | all |
