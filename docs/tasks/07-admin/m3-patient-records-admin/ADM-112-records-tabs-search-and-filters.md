# ADM-112 — Records: tabs, search and filters

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-111, FND-013 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 2.2 |

**Description** — Controls above the list: search box (placeholder 'Search documents', matches document name or type, server limit 140 characters), tabs All / Documents / Images, filters Document type (All, Prescription, Reports), Format (All, Image, Document), Uploaded by (Anyone, Clinic, Patient) and a date range, and 'Clear' that resets everything. The list updates as filters change. Mapping to `portal.records.documents`: `search`, `category` (Prescriptions|Reports), `format` (Document|Image), `uploaded_by` (clinic|patient), `date_from`, `date_to` (inclusive clinic-time days). The FRD calls the types 'Prescription, Reports'; the API enum is Prescriptions|Reports (singular/plural mismatch, ERP wins). The Documents tab maps to format=Document and Images tab to format=Image; combining a tab with the Format filter must not contradict (Open question 10: does the Format filter replace or intersect with the tab? Proposed: choosing a tab sets Format and the Format control mirrors it).

**Scope** — In: search debounce, tabs, filters, date range validation (from after to), Clear, URL-synced state, empty-result message. Out: list rendering (ADM-111).

**Acceptance criteria**
- AC-1 Given the user types in 'Search documents', Then after a short pause the list is requested with `search` (trimmed, at most 140 characters) and the page resets to 1.
- AC-2 Given the Documents tab, Then only format=Document rows are requested; given Images, only format=Image; All sends no format.
- AC-3 Given Uploaded by = Patient or Clinic, Then `uploaded_by` is sent; Anyone sends nothing.
- AC-4 Given a date range where From is after To, Then 'The From date can't be after the To date.' is shown and no request is sent (the server would answer 422 on `fields.date_to`).
- AC-5 Given any filter is active, When 'Clear' is pressed, Then search, tab, filters and dates reset to defaults and the list reloads.
- AC-6 Given filters return no rows, Then 'No documents match these filters.' is shown with a Clear button (different from the no-documents-at-all empty state).
- AC-7 Given the page is reloaded or the URL is shared, Then the same filters are restored from the query string.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_SEARCH_PLACEHOLDER | Search documents | Search box |
| ADMIN_RECORDS_TAB_ALL | All | Tab |
| ADMIN_RECORDS_TAB_DOCUMENTS | Documents | Tab |
| ADMIN_RECORDS_TAB_IMAGES | Images | Tab |
| ADMIN_RECORDS_FILTER_TYPE_LABEL | Document type | Filter |
| ADMIN_RECORDS_FILTER_FORMAT_LABEL | Format | Filter |
| ADMIN_RECORDS_FILTER_UPLOADED_BY_LABEL | Uploaded by | Filter |
| ADMIN_RECORDS_FILTER_ANYONE_OPTION | Anyone | Option |
| ADMIN_RECORDS_FILTER_CLINIC_OPTION | Clinic | Option |
| ADMIN_RECORDS_FILTER_PATIENT_OPTION | Patient | Option |
| ADMIN_RECORDS_FILTER_FROM_LABEL | From | Date |
| ADMIN_RECORDS_FILTER_TO_LABEL | To | Date |
| ADMIN_RECORDS_DATE_RANGE_ERROR | The From date can't be after the To date. | Inline |
| ADMIN_RECORDS_CLEAR_BUTTON | Clear | Button |
| ADMIN_RECORDS_NO_MATCH_EMPTY | No documents match these filters. | Empty result |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-112-01 | Component | P1 | Mock API; fake timers | Type 'lab' then wait | One request with search=lab, page 1 | AC-1 |
| TC-ADM-112-02 | Component | P1 | Mock API | Select Images, Documents, All | format=Image, format=Document, none | AC-2 |
| TC-ADM-112-03 | Component | P1 | Mock API | Choose Patient and Clinic and Anyone | uploaded_by=patient, clinic, none | AC-3 |
| TC-ADM-112-04 | Component | P0 | Date inputs | From 10 Dec, To 01 Dec | Inline error; no request | AC-4 |
| TC-ADM-112-05 | Component | P1 | Active filters | Press Clear | All defaults; reload | AC-5 |
| TC-ADM-112-06 | Component | P1 | Empty result with filters | Apply | 'No documents match these filters.' and Clear | AC-6 |
| TC-ADM-112-07 | E2E | P2 | Filters applied | Reload page | Filters restored | AC-7 |
| TC-ADM-112-08 | Authz | P0 | Out-of-scope patient | Call documents with filters | 403 OUT_OF_SCOPE, no rows | AC-6 |
| TC-ADM-112-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Search (300 ms, trimmed, at most 140), format tabs All, Documents and Images (they and the Format select write the same `rformat`, so they always agree — the proposal for open question 10), Document type, Uploaded by, From and To dates, Clear. Everything lives in the address (`q`, `rtype`, `rformat`, `rby`, `rfrom`, `rto`) so a reload or a shared link restores it, and any change goes back to page 1. A From date after the To date shows 'The From date can't be after the To date.' and sends nothing (the route also refuses it with 422). No-match state with Clear.
