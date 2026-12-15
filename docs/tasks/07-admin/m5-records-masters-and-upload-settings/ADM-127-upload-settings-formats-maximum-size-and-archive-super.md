# ADM-127 — Upload settings: formats, maximum size and archive (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | Records masters and upload settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | none (`portal.records_masters.upload_settings` / `save_upload_settings` documented) |
| Depends on | ADM-125, FND-013, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 6.2 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Settings card (next to Document types) for holders of `masters.document_types`: Allowed formats (PDF, JPG (also .jpeg), PNG, HEIC tick boxes), Maximum file size (default 10 MB, between 1 and 25 MB, integer), Patient delete 'Keep an archived copy for the clinic' (on by default). All six values are required on save; `modified` is sent as returned (null only before the first save). Errors: `fields.max_file_size_mb` (checked first), `fields.allow_pdf` ('all formats off' is refused: at least one format must stay on; the FRD does not state this, ERP wins), `fields.modified` zoned, CONFLICT 409 (stale or concurrent). The settings feed the upload dialog (ADM-114) and the app. Audit: setting changes are audited (FRD section 7 lists record actions; settings audit expectation is assumed, Open question 19).

**Scope** — In: view, edit, validation, save, conflict flow, audit expectation. Out: document types (ADM-125, ADM-126), effect in the app.

**Acceptance criteria**
- AC-1 Given the settings card, Then it shows the four format checkboxes, 'Maximum file size' (MB) and the archive checkbox with the saved values (defaults 10 MB and archive on before the first save).
- AC-2 Given a size of 0, 26, 7.5 or empty, When Save is pressed, Then 'Enter a whole number from 1 to 25.' is shown and nothing is sent; 1 and 25 are accepted.
- AC-3 Given all four formats are unticked, When Save is pressed, Then 'Allow at least one file format.' is shown and nothing is sent.
- AC-4 Given valid values, When Save is pressed, Then the button is disabled while pending and the toast 'Upload settings saved.' is shown only after the server confirms; the saved `modified` replaces the old token.
- AC-5 Given the server answers 409 CONFLICT, Then 'Someone else changed these settings. Reload and try again.' is shown with the user's values kept.
- AC-6 Given a user without `masters.document_types`, Then the card is not shown and a direct save is refused with 403.
- AC-7 Given the settings cannot be loaded, Then 'Upload settings can't be loaded. Try again.' is shown and the upload dialog (ADM-114) does not guess limits.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_UPLOADSET_TITLE | Upload settings | Card title |
| ADMIN_UPLOADSET_FORMATS_LABEL | Allowed formats | Group label |
| ADMIN_UPLOADSET_PDF_LABEL | PDF | Checkbox |
| ADMIN_UPLOADSET_JPG_LABEL | JPG | Checkbox |
| ADMIN_UPLOADSET_PNG_LABEL | PNG | Checkbox |
| ADMIN_UPLOADSET_HEIC_LABEL | HEIC | Checkbox |
| ADMIN_UPLOADSET_MAX_SIZE_LABEL | Maximum file size (MB) | Number |
| ADMIN_UPLOADSET_ARCHIVE_LABEL | Keep an archived copy for the clinic | Checkbox |
| ADMIN_UPLOADSET_ARCHIVE_HELPER | Used when a patient deletes their own upload. | Helper |
| ADMIN_UPLOADSET_MAX_SIZE_ERROR | Enter a whole number from 1 to 25. | Inline |
| ADMIN_UPLOADSET_FORMAT_ERROR | Allow at least one file format. | Inline |
| ADMIN_UPLOADSET_SAVE_BUTTON | Save settings | Button |
| ADMIN_UPLOADSET_SAVED_TOAST | Upload settings saved. | Toast |
| ADMIN_UPLOADSET_CONFLICT_ERROR | Someone else changed these settings. Reload and try again. | 409 |
| ADMIN_UPLOADSET_LOAD_ERROR | Upload settings can't be loaded. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-127-01 | Component | P1 | Stub null modified | Open card | Defaults shown | AC-1 |
| TC-ADM-127-02 | Unit | P0 | Size field | 0, 26, 7.5, '', 1, 25 | Four errors; two accepted | AC-2 |
| TC-ADM-127-03 | Unit | P0 | All formats off | Save | Format error; no request | AC-3 |
| TC-ADM-127-04 | API | P0 | Slow stub | Save twice | One request; toast after confirm; modified updated | AC-4 |
| TC-ADM-127-05 | API | P0 | Mock 409 | Save | Conflict message; values kept | AC-5 |
| TC-ADM-127-06 | Authz | P0 | Clinic Admin | Open page; call save | No card; 403 | AC-6 |
| TC-ADM-127-07 | API | P1 | Stub 500 | Open card | Error; upload dialog has no guessed limits | AC-7 |
| TC-ADM-127-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
