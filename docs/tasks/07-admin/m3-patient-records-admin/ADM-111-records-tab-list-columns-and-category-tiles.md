# ADM-111 — Records tab: list, columns and category tiles

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (`portal.records.documents` documented) |
| Depends on | SHR-002, SHR-007, SHR-011, FND-013, FND-012 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 1.3, 2, 2.1 |

**Description** — The Records tab of patient details (Patients > patient > Records; no sidebar entry) for Admin / Support and the Super-admin. SHR-007 provides a minimal read-only records card for doctors; the admin tab is the full list and is specified here: columns Name (with 'Image' or 'PDF' tag), Category (with the document type below), Uploaded by, Date (DD MMM YYYY, time on hover), Note, Size and Pages, Seen by Clinic, Actions (View, Download and the three-dot menu from ADM-116..ADM-119). Category tiles at the top show counts: Prescriptions, Reports and 'New from patient' (from `tiles`, which ignore filters). Data: `portal.records.documents` (capability `document.view`, paged page_size 20/100/500/2500, default 20, `total`). ERP notes: `pages` is always null (so show only the size); `size` can be null; the call does not mark documents seen. Uploaded by is 'Staff name, practitioner name, System or Patient (app)' from `uploaded_by` and `source` (app|clinic|system).

**Scope** — In: list, columns, tiles, pager, sort newest first, empty/loading/error, row display rules. Out: search and filters (ADM-112), viewer and download (ADM-113), upload (ADM-114, ADM-115), row menu actions (ADM-116..ADM-119).

**Acceptance criteria**
- AC-1 Given a patient with documents, When the Records tab opens, Then the list is newest first with the columns Name, Category, Uploaded by, Date, Note, Size and pages, Seen by Clinic and Actions, and the page size defaults to 20 with sizes 20, 100, 500, 2500.
- AC-2 Given a row, Then the Name shows an 'Image' or 'PDF' tag, Category shows 'Prescriptions' or 'Reports' with the document type below it, Date shows 'DD MMM YYYY' and the time on hover.
- AC-3 Given a document with size 430080 bytes and `pages` null, Then Size shows '420 KB' and no page count is shown; given size null, Then '-' is shown.
- AC-4 Given a patient upload that no staff has opened, Then 'Seen by Clinic' shows 'New'; after opening it shows 'Seen · <name>' taken from `seen`; clinic and system documents show no seen state.
- AC-5 Given the tiles, Then 'Prescriptions', 'Reports' and 'New from patient' show the counts from `tiles` and do not change when filters or search change.
- AC-6 Given the patient has no documents, Then 'No documents yet. Upload one for the patient or ask them to add it in the app.' is shown (with the Upload button if the user holds `document.upload`).
- AC-7 Given the user lacks `document.view` or the patient is out of scope, Then the Records tab is not shown / the server answers 403 and the page shows the generic not-found state.
- AC-8 Given the list call fails, Then an inline retry state is shown and no stale rows are presented as current.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| existing: PATIENT_RECORDS_TITLE | Records | Tab heading (SHR-007) |
| ADMIN_RECORDS_NAME_COLUMN | Name | Column |
| ADMIN_RECORDS_CATEGORY_COLUMN | Category | Column |
| ADMIN_RECORDS_UPLOADED_BY_COLUMN | Uploaded by | Column |
| ADMIN_RECORDS_DATE_COLUMN | Date | Column |
| ADMIN_RECORDS_NOTE_COLUMN | Note | Column |
| ADMIN_RECORDS_SIZE_COLUMN | Size and pages | Column |
| ADMIN_RECORDS_SEEN_COLUMN | Seen by Clinic | Column |
| ADMIN_RECORDS_ACTIONS_COLUMN | Actions | Column |
| ADMIN_RECORDS_IMAGE_BADGE | Image | Format tag |
| ADMIN_RECORDS_PDF_BADGE | PDF | Format tag |
| ADMIN_RECORDS_SOURCE_SYSTEM_LABEL | System | Uploaded by value |
| ADMIN_RECORDS_SOURCE_PATIENT_LABEL | Patient (app) | Uploaded by value |
| ADMIN_RECORDS_SEEN_NEW_BADGE | New | Seen state |
| ADMIN_RECORDS_SEEN_BY_LABEL | Seen · {name} | Seen state |
| ADMIN_RECORDS_TILE_PRESCRIPTIONS | Prescriptions | Tile |
| ADMIN_RECORDS_TILE_REPORTS | Reports | Tile |
| ADMIN_RECORDS_TILE_NEW_FROM_PATIENT | New from patient | Tile |
| ADMIN_RECORDS_EMPTY | No documents yet. Upload one for the patient or ask them to add it in the app. | Empty state |
| ADMIN_RECORDS_LOAD_ERROR | Documents can't be loaded right now. | Inline error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-111-01 | Component | P0 | Mock documents (3 rows) | Open the tab | Columns present; newest first; page size 20 selected | AC-1, AC-2 |
| TC-ADM-111-02 | Unit | P1 | size 430080 / null; pages null | Format size | '420 KB'; '-'; no page text | AC-3 |
| TC-ADM-111-03 | Component | P1 | Patient upload with seen null then set | Render both | 'New' then 'Seen · Dr. A'; none for clinic rows | AC-4 |
| TC-ADM-111-04 | Component | P1 | Filter applied | Change filter | Tile counts unchanged | AC-5 |
| TC-ADM-111-05 | Component | P1 | No documents | Open tab with and without document.upload | Empty message; Upload button only with capability | AC-6 |
| TC-ADM-111-06 | Authz | P0 | User without document.view; clinic B patient | Open tab; call documents | Tab hidden; 403 OUT_OF_SCOPE; generic not-found | AC-7 |
| TC-ADM-111-07 | API | P1 | Mock 500 | Open tab; retry | Inline error; retry loads | AC-8 |
| TC-ADM-111-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — A 'Records' tab on the patient details for the Admin portal with `document.view` (other portals keep the Records card on Overview). `GET /api/patients/<id>/records` calls `portal.records.documents` (patient, filters, page, page size 20/100/500/2500); an out-of-scope patient is a 404. Columns Name (Image or PDF tag), Category (with the type below), Uploaded by (staff name, System or Patient (app)), Date (DD MMM YYYY, time on hover), Note, Size (`420 KB`, `-` when null; pages are always null so none are shown), Seen by Clinic (New or Seen · name, patient uploads only) and Actions (View, Download; the three-dot menu is ADM-116 to 119). The three tiles come from `tiles` and keep their last values while filters change. Empty message when there are no documents at all, a different one when filters match nothing; a failed load shows Try again and no rows. The Upload button of AC-6 comes with ADM-114.

**Progress notes (2026-12-16, guide v3)** — Records rows read `document_date` and `removed`; a patient's own delete kept by the clinic shows a "Deleted by patient" badge (the list now asks for `history`, default true). TC-ADM-111-14.

## Update (2026-12-30, Bills)
- Bills (decision 0127) is a third category in the filter, the tiles, upload and move. Tests in records-tab and upload-dialog (TC-ADM-114-12). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
