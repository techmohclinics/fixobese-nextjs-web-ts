# END-018 — Note and attachment

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (upload/storage contract) for the real upload; stub allowed |
| Depends on | END-013, FND-016 (file upload and safe links) |
| FRD reference | Endocrinologist.txt 6.4 |

**Progress (2026-12-15)** — Built: note (1,000 characters, counter), one attachment (PDF, JPG, PNG, up to 10 MB; wrong type and size refused before upload), the 3-step upload (ticket, PUT with the exact headers, ticket sent with the issue), remove, "Upload failed. Please try again.", Issue disabled while uploading. **Not built:** upload progress percentage, a retry button on failure (choose the file again), the content check beyond the extension (the ERP checks the stored file). Tests: `src/components/prescribe/__tests__/prescribe-screen.test.tsx`, `src/lib/prescribing/calc.test.ts`, `src/lib/prescribing/prescribing-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — 'Note for the Patient' (shown on the PDF under 'Note from the doctor' and in the patient app) and one optional attachment (PDF, JPG or PNG up to 10 MB) uploaded from the computer. The portal has no camera capture. The note survives attaching or removing a file.

**Scope** — In: note field with counter, file chooser, type/size/count validation, remove, progress, interrupted-upload handling. Out: storage and PDF embedding (END-019/020), OCR (Phase 2).

**Acceptance criteria**
- AC-1 Given the note field, Then it is optional multi-line text, maximum 1,000 characters with a counter; 1,000 accepted, 1,001 blocked with an inline error.
- AC-2 Given a note is typed, When a file is attached, replaced or removed, Then the note text is unchanged.
- AC-3 Given 'Choose file', Then the chooser accepts PDF, JPG, PNG only (extension and MIME; content sniffing server-side), the control has no `capture` attribute, and the helper reads 'The web portal has no camera capture — scan or photograph on another device, then upload the file.'
- AC-4 Given a file, Then the maximum is 10 MB: 10,485,760 bytes accepted, 10,485,761 rejected with 'This file is too large (max 10 MB).'; 0-byte, .exe, .pdf.exe and .heic files are rejected with 'Please choose a PDF, JPG or PNG file.' (proposed wording from the Records module pattern).
- AC-5 Given one attachment per prescription, When the user chooses a second file, Then it replaces the first after confirmation-free swap and the old file is discarded; only one name is shown.
- AC-6 Given a file is selected, Then its name is shown with a remove (✕) control; remove clears it and the control returns to 'Choose file'; the displayed name is sanitised (no path, escaped) and the file contents are never read by the portal.
- AC-7 Given an upload is in progress, Then progress is shown and Issue is disabled until it completes; given the network drops or the upload is interrupted, Then 'Upload failed. Please try again.' appears with a Retry, the note and rows are kept and the attachment is not referenced by Issue.
- AC-8 Given the session expires during upload, Then FND-011 handling applies (data discarded) and no orphaned reference is submitted.
- AC-9 Given the file is stored, Then it is shown as uploaded: no OCR or reading of values; its name appears on the PDF (END-020) and in the patient's Records (END-019).
- AC-10 Given the attachment endpoint rejects the file (virus scan, type mismatch), Then the same error message is shown and the file is cleared.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (upload scoped to the patient/clinic)  [ ] Audit (attachment name and size only; never content)  [ ] Notifications (n/a; document push in END-021)  [ ] API adapter (upload)  [ ] Accessibility (file control, live progress, error association)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_NOTE_LABEL | Note for the Patient | Field |
| ENDO_PRESCRIBE_NOTE_PLACEHOLDER | Add a note the patient will see | Placeholder (proposed) |
| ENDO_PRESCRIBE_NOTE_COUNTER | {count} / 1000 | Counter |
| ENDO_PRESCRIBE_NOTE_MAX_ERROR | The note can be at most 1,000 characters. | Error (proposed) |
| ENDO_PRESCRIBE_ATTACHMENT_LABEL | Attachment | Field |
| ENDO_PRESCRIBE_ATTACHMENT_BUTTON | Choose file | Button |
| ENDO_PRESCRIBE_ATTACHMENT_HELPER | The web portal has no camera capture — scan or photograph on another device, then upload the file. | Helper |
| ENDO_PRESCRIBE_ATTACHMENT_REMOVE_ARIA | Remove {file} | ✕ aria |
| ENDO_PRESCRIBE_ATTACHMENT_UPLOADING | Uploading {file}… {percent}% | Progress (proposed) |
| ENDO_PRESCRIBE_ATTACHMENT_TOO_LARGE_ERROR | This file is too large (max 10 MB). | Error (proposed) |
| ENDO_PRESCRIBE_ATTACHMENT_TYPE_ERROR | Please choose a PDF, JPG or PNG file. | Error (proposed) |
| ENDO_PRESCRIBE_ATTACHMENT_UPLOAD_FAILED_ERROR | Upload failed. Please try again. | Error (proposed) |
| ENDO_PRESCRIBE_ATTACHMENT_RETRY_BUTTON | Retry upload | Button (proposed) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-018-01 | Unit | P0 | Note | 1,000 / 1,001 chars | Accept / error; counter 1000 / 1000 | AC-1 |
| TC-END-018-02 | Component | P0 | Note 'Take with water' | Attach, replace, remove file | Note text identical at each step | AC-2 |
| TC-END-018-03 | Component | P1 | Chooser | Inspect input | accept=pdf,jpg,png; no capture attribute; helper exact | AC-3 |
| TC-END-018-04 | Unit | P0 | Files 10,485,760 B / 10,485,761 B / 0 B / report.exe / scan.pdf.exe / photo.heic / lab.PNG | Validate | ok / too large / type error x4 / ok (case-insensitive ext) | AC-4 |
| TC-END-018-05 | Component | P1 | File A attached | Choose file B | Only B shown; A discarded | AC-5 |
| TC-END-018-06 | Component | P1 | File 'a<b>.pdf' | Select then ✕ | Name rendered escaped; remove resets control; no content read | AC-6 |
| TC-END-018-07 | Component | P0 | Upload stub drops at 60% | Choose file | 'Upload failed. Please try again.' Retry; note/rows kept; Issue disabled until success or removal | AC-7 |
| TC-END-018-08 | E2E | P1 | Fake clock +30 min mid upload | Wait | Signed out; no reference sent | AC-8 |
| TC-END-018-09 | API | P1 | Valid PDF | Issue | Attachment name in Records and PDF; no extracted text | AC-9 |
| TC-END-018-10 | API | P1 | Server rejects (type mismatch .pdf that is exe) | Upload | Error shown; file cleared | AC-10 |
| TC-END-018-LBL | Component | P1 | Labels | Label check | Pass | all |
