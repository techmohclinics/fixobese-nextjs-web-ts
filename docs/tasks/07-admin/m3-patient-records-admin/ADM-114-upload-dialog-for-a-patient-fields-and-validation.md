# ADM-114 — Upload dialog for a patient: fields and validation

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none for the fields; saved note and document date depend on an ERP answer (Open question 11) |
| Depends on | ADM-111, FND-013, FND-017, FND-016, ADM-125 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 3, 6.2 |

**Description** — '+ Upload document' on the Records tab (capability `document.upload`: Business Admin and Clinic Admin) opens a dialog with: What are you uploading? (Prescription or Report, mandatory), Document type (dropdown of ACTIVE types of that category, mandatory), File (PDF, JPG, PNG, HEIC, or camera photo; mandatory; maximum size and formats from Upload settings, default 10 MB), Document name (placeholder 'e.g. blood report', defaults to the type name, mandatory, max 60), Note for the patient (optional, max 300), Document date (defaults to today, not in the future). ERP differences (ERP wins, written as Open question 11): `files.init_upload` takes only `patient`, `file_name` (1..140), `size`, `category` and `doc_type`; it has NO fields for a note, a document date or a separate display name. So until the ERP adds them, the dialog sends the document name as `file_name` (with the file's extension) and note/date cannot be stored; the fields are built behind a flag and hidden until the ERP confirms. Category values are the API enum Prescriptions|Reports. The upload transfer itself is ADM-115.

**Scope** — In: form, validation, type list from the Document types master (active types only, `portal.records_masters.document_types` needs `masters.document_types`, which Clinic Admin lacks: Open question 12 how Clinic Admin gets the list of types), client checks of format and size from Upload settings. Out: transfer and progress (ADM-115), notifications (ADM-120).

**Acceptance criteria**
- AC-1 Given the dialog opens, Then the fields are What are you uploading?, Document type, File, Document name, Note for the patient and Document date; Document type stays disabled until a category is chosen.
- AC-2 Given the category 'Report', Then Document type lists only active types whose category is Reports and 'who can upload' allows the clinic; an inactive type is not offered; changing the category clears the type.
- AC-3 Given nothing is chosen, When Upload is pressed, Then each mandatory field shows an inline error ('Choose Prescription or Report.', 'Choose a document type.', 'Choose a file.', 'Enter a document name.'), no request is sent and focus moves to the first.
- AC-4 Given a file larger than the maximum (default 10 MB, 1 to 25 MB per Upload settings) or of a format that is turned off, Then 'The file is too large. The limit is {max} MB.' or 'This file type isn't allowed. Use {formats}.' is shown and nothing is uploaded; the server rules (`fields.size`, `fields.file_name`) are shown the same way if they differ.
- AC-5 Given a Document name of 61 characters, Then 'Document name can be at most 60 characters.' is shown; 60 is accepted; the name defaults to the type name when the type is chosen.
- AC-6 Given a Note of 301 characters, Then 'Note can be at most 300 characters.' is shown; given a Document date in the future, Then 'The document date can't be in the future.' is shown (both only while the ERP supports storing them).
- AC-7 Given a user without `document.upload`, Then the '+ Upload document' button is not drawn and `files.init_upload` is refused with 403.
- AC-8 Given Cancel is pressed, Then the dialog closes without sending anything.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_UPLOAD_BUTTON | + Upload document | Records tab button |
| ADMIN_RECORDS_UPLOAD_TITLE | Upload a document | Dialog title |
| ADMIN_RECORDS_UPLOAD_CATEGORY_LABEL | What are you uploading? | Radio/select |
| ADMIN_RECORDS_CATEGORY_PRESCRIPTION_OPTION | Prescription | Option |
| ADMIN_RECORDS_CATEGORY_REPORT_OPTION | Report | Option |
| ADMIN_RECORDS_UPLOAD_TYPE_LABEL | Document type | Select |
| ADMIN_RECORDS_UPLOAD_FILE_LABEL | File | File input |
| ADMIN_RECORDS_UPLOAD_FILE_HELPER | PDF, JPG, PNG or HEIC. Maximum {max} MB. | Helper |
| ADMIN_RECORDS_UPLOAD_NAME_LABEL | Document name | Input |
| ADMIN_RECORDS_UPLOAD_NAME_PLACEHOLDER | e.g. blood report | Placeholder |
| ADMIN_RECORDS_UPLOAD_NOTE_LABEL | Note for the patient (optional) | Textarea |
| ADMIN_RECORDS_UPLOAD_DATE_LABEL | Document date | Date |
| ADMIN_RECORDS_UPLOAD_CATEGORY_ERROR | Choose Prescription or Report. | Inline |
| ADMIN_RECORDS_UPLOAD_TYPE_ERROR | Choose a document type. | Inline |
| ADMIN_RECORDS_UPLOAD_FILE_ERROR | Choose a file. | Inline |
| ADMIN_RECORDS_UPLOAD_NAME_ERROR | Enter a document name. | Inline |
| ADMIN_RECORDS_UPLOAD_NAME_MAX_ERROR | Document name can be at most 60 characters. | Inline |
| ADMIN_RECORDS_UPLOAD_NOTE_MAX_ERROR | Note can be at most 300 characters. | Inline |
| ADMIN_RECORDS_UPLOAD_DATE_FUTURE_ERROR | The document date can't be in the future. | Inline |
| ADMIN_RECORDS_UPLOAD_TOO_LARGE_ERROR | The file is too large. The limit is {max} MB. | Inline |
| ADMIN_RECORDS_UPLOAD_FORMAT_ERROR | This file type isn't allowed. Use {formats}. | Inline |
| ADMIN_RECORDS_UPLOAD_SUBMIT_BUTTON | Upload | Dialog |
| existing: COMMON_BUTTON_CANCEL | Cancel | Dialog |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-114-01 | Component | P0 | User with document.upload | Open dialog | Six fields; type disabled until category | AC-1 |
| TC-ADM-114-02 | Component | P1 | Types master with active/inactive per category | Choose Report then Prescription | Only active types of that category; type cleared on change | AC-2 |
| TC-ADM-114-03 | Component | P0 | Empty form | Press Upload | Four inline errors; no request; focus first | AC-3 |
| TC-ADM-114-04 | Unit | P0 | Settings 10 MB, HEIC off | Pick 11 MB file; pick .heic | Size error; format error; no request | AC-4 |
| TC-ADM-114-05 | Unit | P1 | Name field | Type 60 and 61 chars; pick type | Accept; error; default = type name | AC-5 |
| TC-ADM-114-06 | Unit | P1 | Note/date | 301 chars; tomorrow's date | Errors shown | AC-6 |
| TC-ADM-114-07 | Authz | P0 | User with only document.view | Open Records; call init_upload | No button; 403 | AC-7 |
| TC-ADM-114-08 | Component | P2 | Dialog open | Press Cancel | Closed; zero requests | AC-8 |
| TC-ADM-114-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-17)** — Built 2026-12-17: `+ Upload document` on the Records tab (shown with `document.upload`), dialog with category, type, file, name, note and date. Types, formats and size limit come from `portal.records.upload_options`. The v3 ERP now stores name, note and date (C29), so the fields are shown, not hidden. Tests TC-ADM-114-01 to 06 and 08 are in `upload-dialog.test.tsx`; the 403 case is covered in the route test.
