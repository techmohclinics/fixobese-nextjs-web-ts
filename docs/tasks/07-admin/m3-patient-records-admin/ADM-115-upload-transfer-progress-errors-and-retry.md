# ADM-115 — Upload transfer: progress, errors and retry

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (`files.init_upload`, signed PUT, `files.complete` documented) |
| Depends on | ADM-114, FND-016, FND-017, FND-001 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 3 (Upload button, validations) |

**Description** — The transfer behind the Upload button: `files.init_upload` (returns `upload_url`, `method` PUT, exact `headers`, `ticket`), then PUT of the raw bytes to `upload_url` with exactly the returned headers and NO Authorization header within 300 s, then `files.complete` with the `ticket` (within 3600 s) which creates the patient document with source 'clinic'. A progress bar shows upload progress. If it fails, the dialog shows 'Upload failed. Please try again.' and keeps the chosen file (FRD). Mapping per ERP: VALIDATION_ERROR 'Upload failed. Please try again.' (bad or old ticket, nothing uploaded, wrong type/size) means start again from init; 503 PROVIDER_UNAVAILABLE on complete is safe to retry with the same ticket (same ticket returns the same result, even in parallel); `fields.file_name`, `fields.doc_type`, `fields.size` map to the dialog fields. Never store or log signed URLs or tickets.

**Scope** — In: three-step flow, progress, cancel mid-upload, retry rules, error mapping, list refresh, success toast only after `complete`. Out: form fields (ADM-114), patient notification (server).

**Acceptance criteria**
- AC-1 Given a valid form, When Upload is pressed, Then init_upload, the PUT (no Authorization header, exact returned headers) and complete are called in that order, a progress bar shows progress, and the success toast 'Document added.' is shown only after `complete` returns.
- AC-2 Given complete succeeds, Then the dialog closes, the new document appears at the top of the list with Uploaded by the clinic user, and the 'Prescriptions' or 'Reports' tile count updates after refetch.
- AC-3 Given the PUT fails or the ticket is rejected, Then 'Upload failed. Please try again.' is shown, the dialog stays open with the chosen file and fields, and pressing Upload starts again from init_upload.
- AC-4 Given `files.complete` answers 503 PROVIDER_UNAVAILABLE, Then the retry calls complete again with the same ticket (no second PUT) and at most one document is created.
- AC-5 Given init_upload answers 422 with `fields.size` or `fields.file_name`, Then the message is shown on the File field and nothing is uploaded.
- AC-6 Given the user presses Upload twice quickly or reloads mid-upload, Then only one document results (button disabled while pending; same-ticket retry is idempotent).
- AC-7 Given the upload is cancelled mid-way, Then no document is created and no success state is shown.
- AC-8 Given any step, Then no signed URL or ticket appears in the UI, logs, analytics or error reports.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RECORDS_UPLOAD_PROGRESS_ARIA | Upload progress | Progress bar aria-label |
| ADMIN_RECORDS_UPLOAD_PROGRESS_LABEL | Uploading {percent}% | Progress text |
| ADMIN_RECORDS_UPLOAD_FAILED_ERROR | Upload failed. Please try again. | Dialog error |
| ADMIN_RECORDS_UPLOAD_ADDED_TOAST | Document added. | Toast |
| ADMIN_RECORDS_UPLOAD_CANCEL_UPLOAD_BUTTON | Cancel upload | Button while uploading |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-115-01 | API | P0 | Mock storage | Upload a PDF | Order init, PUT (no Authorization), complete; toast after complete; row at top | AC-1, AC-2 |
| TC-ADM-115-02 | API | P0 | PUT returns 403 | Upload; press Upload again | Error; file kept; restarts from init | AC-3 |
| TC-ADM-115-03 | API | P1 | complete returns 503 then 200 | Upload | Second complete with same ticket; no second PUT; one document | AC-4 |
| TC-ADM-115-04 | API | P1 | init returns 422 fields.size | Upload | Message on File field; nothing uploaded | AC-5 |
| TC-ADM-115-05 | Component | P0 | Slow mock | Double-click Upload | One flow, one document | AC-6 |
| TC-ADM-115-06 | Component | P1 | Slow mock | Press Cancel upload | No document; no toast | AC-7 |
| TC-ADM-115-07 | Unit | P0 | Spy on console, storage, analytics | Run the flow | No URL/ticket recorded | AC-8 |
| TC-ADM-115-08 | Authz | P0 | User without document.upload | Call init_upload | 403; UI shows no success | AC-1 |
| TC-ADM-115-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-17)** — Built 2026-12-17: init, PUT with exactly the returned headers and no Authorization, then complete, with a progress bar and Cancel upload. A failed complete is repeated with the same ticket and no second PUT. The link and ticket live in memory only. Routes: `api/records/upload/init` and `complete`. Tests in `records-upload-routes.test.ts` and `upload-dialog.test.tsx`; the real PUT (XMLHttpRequest, S3 CORS) is not run in tests.
