# ADM-113 — Records: document viewer and download

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (`portal.records.view`, `portal.records.download` documented) |
| Depends on | ADM-111, FND-016, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 2.3 (View, Download), 4, 7 (audit) |

**Description** — Opening a document: header with document name, category, uploader and date; preview (PDF pages with 'Page n of m' and previous/next; images fit to width with zoom); the patient's note under the preview for patient uploads; Download and Close buttons. View uses `portal.records.view` and marks a patient (app) upload as seen the first time (`seen`, `new` false); Download uses `portal.records.download`, returns `file_name` = document name + extension and does NOT mark seen. Both return a signed `url` valid 300 s, requested fresh each time, never stored or logged (shared viewer FND-016). The signed link downloads under the storage key name, so the UI fetches the bytes and saves under `file_name` (ERP note). Both calls are audited by the server (view and download are separate audit actions). The viewer is read-only; capability `document.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian).

**Scope** — In: viewer, download, seen state refresh, expired link, NOT_FOUND, audit expectation. Out: upload (ADM-114), row actions (ADM-116..ADM-119).

**Acceptance criteria**
- AC-1 Given a PDF of 2 pages, When View is pressed, Then the header shows name, category, uploader and date and the preview shows 'Page 1 of 2' with working next/previous; given an image, Then it fits the width and can be zoomed.
- AC-2 Given a patient upload with `new` true, When View succeeds, Then the row shows 'Seen · <name>' and the 'New from patient' tile count drops by one after refetch; given Download is used instead, Then the row stays 'New'.
- AC-3 Given a patient's note, Then it is shown under the preview as plain text with line breaks preserved; clinic documents show no note area.
- AC-4 Given Download is pressed, Then the file is saved under `file_name` (document name plus extension) and no signed URL is shown, stored or logged.
- AC-5 Given the signed link has expired, When the user presses View or Download again, Then a new link is requested.
- AC-6 Given the server answers 404 NOT_FOUND or 403 OUT_OF_SCOPE, Then 'This document isn't available.' is shown and nothing opens; out-of-scope and unknown look the same.
- AC-7 Given Close is pressed, Then the viewer closes and focus returns to the row that opened it.
- AC-8 Given a successful view and a successful download, Then the server audit log has one entry each with user, role, patient, document and timestamp (API test).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_VIEW_BUTTON | View | Row action |
| ADMIN_RECORDS_DOWNLOAD_BUTTON | Download | Row action and viewer |
| ADMIN_RECORDS_CLOSE_BUTTON | Close | Viewer |
| ADMIN_RECORDS_PAGE_LABEL | Page {n} of {m} | PDF pager |
| ADMIN_RECORDS_PREV_PAGE_ARIA | Previous page | PDF pager |
| ADMIN_RECORDS_NEXT_PAGE_ARIA | Next page | PDF pager |
| ADMIN_RECORDS_ZOOM_IN_ARIA | Zoom in | Image |
| ADMIN_RECORDS_ZOOM_OUT_ARIA | Zoom out | Image |
| ADMIN_RECORDS_PATIENT_NOTE_LABEL | Patient's note | Under preview |
| ADMIN_RECORDS_HEADER_META_LABEL | {category} · {uploader} · {date} | Viewer header |
| ADMIN_RECORDS_UNAVAILABLE_ERROR | This document isn't available. | 404/403 |
| ADMIN_RECORDS_OPEN_ERROR | We couldn't open this document. Please try again. | Network error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-113-01 | Component | P0 | Mock 2-page PDF and image | View each | Header, pager, zoom work | AC-1 |
| TC-ADM-113-02 | API | P0 | Patient upload new=true | View; then Download another new upload | First becomes Seen; second stays New; tile count drops by one | AC-2 |
| TC-ADM-113-03 | Component | P1 | Patient note with line breaks | View | Note shown as plain text with breaks | AC-3 |
| TC-ADM-113-04 | Component | P0 | Mock download | Press Download | Saved as file_name; no URL in DOM/storage/logs | AC-4 |
| TC-ADM-113-05 | Unit | P1 | Fake timers | Wait 301 s; press View | New URL requested | AC-5 |
| TC-ADM-113-06 | Authz | P0 | Other clinic's document id | Call view/download | 403 OUT_OF_SCOPE, same as unknown; message shown | AC-6 |
| TC-ADM-113-07 | A11y | P2 | Keyboard | Open viewer, press Escape/Close | Closes; focus back on row | AC-7 |
| TC-ADM-113-08 | API | P1 | Staging | View then download; read audit | Two audit entries | AC-8 |
| TC-ADM-113-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — View and Download open the document through `POST /api/records/<id>/open`: the route asks the ERP for a fresh signed link (`records.view`, which marks a patient upload as seen, or `records.download`, which does not), fetches the bytes on the server and streams them, so the browser never sees the storage URL; the file name and the document header travel in headers. The viewer shows the header (category · uploader · date), the preview (PDF in the browser's own viewer in a frame, images fit to width with zoom in and out), the patient's note with line breaks, Download and Close; opening refreshes the list so the row reads Seen and the New tile drops. Download saves under the ERP's `file_name`. 404 and out-of-scope show 'This document isn't available.', a network failure offers Try again with a new link. Not built: the 'Page n of m' pager with previous and next, because the ERP always returns `pages` null and the frame's own viewer pages the PDF. Not tried against the real ERP (opening marks uploads as seen and is audited).
