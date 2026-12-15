# ADM-126 — Document type add and edit dialog with rule errors

| Field | Value |
| ----- | ----- |
| Epic | Records masters and upload settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | none |
| Depends on | ADM-125, FND-013, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 6.1 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Dialog for `portal.records_masters.save_document_type`. Fields: Document type (mandatory, unique, max 60 after tidy; the FRD says 1..140 input, rule 60), Category (mandatory: Prescriptions or Reports), Who can upload (Patient and clinic | Clinic only, default Patient and clinic), Visible to patient (default on), Status Active/Inactive (default Active). Edit sends `id` + `modified` exactly as listed (no time zone); stale gives 409 CONFLICT; missing/zoned gives 422 `fields.modified`. An edit replaces all fields, so the dialog always sends all five values. Server rules to surface (first broken rule only is returned): cannot rename, including a case change (ERP rule, not in the FRD: the name field is read-only on edit; Open question 18 confirm); name duplicate; category cannot change when the type is in use; a type that is hidden from the patient cannot be patient-uploadable; a type patients have uploaded cannot be hidden. No delete: deactivate by setting Status to Inactive (inactive types are not offered for new uploads).

**Scope** — In: dialog, validation mirrored from ERP rules, save, conflict flow, list refresh, audit expectation. Out: list (ADM-125), upload settings (ADM-127).

**Acceptance criteria**
- AC-1 Given '+ Add Document Type', Then an empty dialog opens with the defaults Who can upload = Patient and clinic, Visible to patient = on, Status = Active; Cancel and Save buttons are shown.
- AC-2 Given an empty name or no category, When Save is pressed, Then 'Enter a document type.' and 'Choose a category.' are shown and nothing is sent; a 61-character name shows 'Document type can be at most 60 characters.'.
- AC-3 Given the server answers a duplicate, Then 'This document type already exists.' is shown on the name field and the dialog stays open.
- AC-4 Given an existing type, Then the name is read-only (renaming is refused by the ERP) and, when `in_use` is true, the Category is read-only with the helper 'This type is in use, so its category can't change.'.
- AC-5 Given Visible to patient is off while Who can upload is 'Patient and clinic', When Save is pressed, Then 'A type hidden from patients must be Clinic only.' is shown; given a type that patients have already uploaded is set to hidden, Then the server's refusal is shown as 'Patients have uploaded this type, so it can't be hidden.'.
- AC-6 Given a valid form, When Save is pressed, Then the button is disabled while pending, the toast 'Document type saved.' is shown only after the server confirms and the list refreshes.
- AC-7 Given the server answers 409 CONFLICT or 422 `fields.modified`, Then 'Someone else changed this. Reload and try again.' is shown and the dialog keeps the user's values.
- AC-8 Given a user without `masters.document_types`, Then the dialog cannot be opened and a direct save is refused with 403.
- AC-9 Given a successful save, Then the server audit log records user, role, record and timestamp.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_DOCTYPES_ADD_TITLE | Add Document Type | Dialog title |
| ADMIN_DOCTYPES_EDIT_TITLE | Edit Document Type | Dialog title |
| ADMIN_DOCTYPES_NAME_LABEL | Document type | Field |
| ADMIN_DOCTYPES_CATEGORY_LABEL | Category | Select |
| ADMIN_DOCTYPES_CATEGORY_PRESCRIPTIONS_OPTION | Prescriptions | Option |
| ADMIN_DOCTYPES_CATEGORY_REPORTS_OPTION | Reports | Option |
| ADMIN_DOCTYPES_WHO_LABEL | Who can upload | Select |
| ADMIN_DOCTYPES_WHO_BOTH_OPTION | Patient & clinic | Option |
| ADMIN_DOCTYPES_WHO_CLINIC_OPTION | Clinic only | Option |
| ADMIN_DOCTYPES_VISIBLE_LABEL | Visible to patient | Toggle |
| ADMIN_DOCTYPES_VISIBLE_HELPER | When off, the document is staff-only and not shown in the app. | Helper |
| ADMIN_DOCTYPES_STATUS_LABEL | Status | Toggle |
| ADMIN_DOCTYPES_STATUS_HELPER | Inactive types are not offered for new uploads. | Helper |
| ADMIN_DOCTYPES_NAME_REQUIRED_ERROR | Enter a document type. | Inline |
| ADMIN_DOCTYPES_NAME_MAX_ERROR | Document type can be at most 60 characters. | Inline |
| ADMIN_DOCTYPES_CATEGORY_REQUIRED_ERROR | Choose a category. | Inline |
| ADMIN_DOCTYPES_DUPLICATE_ERROR | This document type already exists. | Inline |
| ADMIN_DOCTYPES_CATEGORY_LOCKED_HELPER | This type is in use, so its category can't change. | Helper |
| ADMIN_DOCTYPES_HIDDEN_UPLOADABLE_ERROR | A type hidden from patients must be Clinic only. | Inline |
| ADMIN_DOCTYPES_HIDDEN_HAS_UPLOADS_ERROR | Patients have uploaded this type, so it can't be hidden. | Inline |
| ADMIN_DOCTYPES_SAVED_TOAST | Document type saved. | Toast |
| ADMIN_DOCTYPES_CONFLICT_ERROR | Someone else changed this. Reload and try again. | 409 |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-126-01 | Component | P1 | Page open | Press + Add | Defaults set; Cancel/Save | AC-1 |
| TC-ADM-126-02 | Unit | P0 | Form | Empty name; no category; 61 chars | Required and max errors; no request | AC-2 |
| TC-ADM-126-03 | API | P1 | Mock duplicate | Save same name | Duplicate message on field | AC-3 |
| TC-ADM-126-04 | Component | P1 | Existing in-use type | Open edit | Name and category read-only with helper | AC-4 |
| TC-ADM-126-05 | API | P0 | Mocks | Hidden+patient-uploadable; hide a patient-uploaded type | Both messages shown | AC-5 |
| TC-ADM-126-06 | Component | P0 | Slow stub | Save twice | One request; toast after confirm; list reloaded | AC-6 |
| TC-ADM-126-07 | API | P0 | Mock 409 and fields.modified | Save | Conflict message; values kept | AC-7 |
| TC-ADM-126-08 | Authz | P0 | Clinic Admin | Try to open dialog; call save | Not available; 403 | AC-8 |
| TC-ADM-126-09 | API | P1 | Staging | Save; read audit | Audit entry | AC-9 |
| TC-ADM-126-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
