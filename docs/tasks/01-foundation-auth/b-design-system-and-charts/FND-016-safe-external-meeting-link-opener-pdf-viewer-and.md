# FND-016 — Safe external meeting link opener, PDF viewer and file upload primitive

| Field | Value |
| ----- | ----- |
| Epic | B — Design system and charts |
| Portal | Dietitian, Endocrinologist (links, PDF, upload); Trainer (upload not needed) |
| Type | Feature |
| Priority | P1 |
| Initial status | TO DO (client primitives); PDF/upload endpoints wait on OD-1 |
| Blocked by | none for client; OD-1 for PDF/upload storage and access |
| Depends on | FND-004, FND-001 |
| FRD reference | Dietitian 6 (Meet/Zoom), Endocrinologist 4 and 6.6 (PDF viewer "Download/Close", name RX-YYYY-NNNN.pdf; one PDF/JPG/PNG attachment <= 10 MB); DEVELOPMENT_PLAN.md 5.A.3, 5.B.4, section 6 |

**Description** — Three reusable primitives. (1) `openMeetingLink(url)`: opens a staff-pasted Meet/Zoom link safely in a new tab. (2) `PdfViewer`: dialog viewer for generated documents with Download and Close and a file name `RX-YYYY-NNNN.pdf`. (3) `FileUploadField`: type/size validation and interrupted-upload handling (the prescription attachment accepts PDF/JPG/PNG up to 10 MB).

**Scope**
- In: URL allow-listing (https only; hosts `meet.google.com`, `*.zoom.us`, `zoom.us`, configurable via env list, exact host or subdomain match, no userinfo, no `javascript:`/`data:`/`http:`); `window.open(url, "_blank", "noopener,noreferrer")` or `<a target="_blank" rel="noopener noreferrer">`; invalid link -> inline message, no navigation; link-pending state support (caller decides copy); PDF viewer via same-origin proxy route that streams the document after authz (no direct ERPNext file URL in browser), Download button using the proper filename validated against `^RX-\d{4}-\d{4,}\.pdf$`, Close button, loading and failure states; upload: client check by extension and MIME and by magic bytes (PDF `%PDF-`, JPEG FFD8FF, PNG 89504E47), max 10 MB (10 * 1024 * 1024 bytes), exactly one file, progress, cancel, interrupted upload (network drop) -> failed state with Retry (no partial attachment saved), server re-validates.
- Out: generating the prescription PDF (END tasks), activity-log write on Join (DIE/END tasks), virus scanning policy (OD-1/storage).

**Acceptance criteria**
- AC-1 Given `https://meet.google.com/abc-defg-hij` or `https://us02web.zoom.us/j/123456789`, then the link opens in a new tab with `noopener noreferrer` and the opener page keeps its state.
- AC-2 Given `http://meet.google.com/x`, `https://evil.example.com/meet.google.com`, `https://meet.google.com.evil.example/x`, `javascript:alert(1)`, `data:text/html,x`, `https://user:pass@zoom.us/j/1`, an empty string or a 2,100+ character URL, then nothing opens and the caller receives `{ ok:false, reason }`; the UI shows the "can't be opened" message.
- AC-3 Given a generated prescription, when the viewer opens, then it shows the PDF, a Download button and a Close button; the downloaded file name is `RX-2026-0042.pdf` for RX id 2026/42 (pattern `RX-YYYY-NNNN.pdf`).
- AC-4 Given the PDF cannot be loaded (404, 5xx, corrupt), then the viewer shows "The PDF could not be loaded." with Try again and Close; Download is disabled; no broken iframe is shown.
- AC-5 Given the viewer proxy route, then a user outside the patient's scope receives the not-found response (FND-012) and the ERPNext file URL/token is never exposed to the browser.
- AC-6 Given file selection, then PDF, JPG/JPEG and PNG up to 10,485,760 bytes are accepted; a 10,485,761-byte file, a `.exe`, a `.pdf` whose bytes are not PDF, a double extension `x.pdf.exe`, and a second file are rejected with the matching message before any upload begins.
- AC-7 Given an upload in progress, when the network drops, then the state becomes "Upload interrupted" with Retry and Remove; no attachment reference is submitted with the form until the upload completes; a retry restarts from zero (or resumes if the contract supports it).
- AC-8 Given the user cancels an upload or removes the file, then the in-flight request is aborted and the field returns to empty.
- AC-9 Given keyboard and screen reader use, then the upload control is reachable and announces file name, size and errors; the PDF dialog follows FND-004 focus rules.
- AC-10 Given file names, then they are never rendered as HTML and path characters are stripped for display.

**Checklist**
- [ ] Dev · [ ] Labels · [ ] Authorization (proxy route scope check) · [ ] Audit (PDF opened/downloaded only if clinical audit requires; OD-1) · [ ] Notifications: n/a · [ ] API adapter (`files.upload`, `documents.getPdf`) · [ ] Accessibility · [ ] Responsive · [ ] Tests written · [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| COMMON_MEETING_LINK_INVALID | This meeting link can't be opened. (proposed) | Rejected URL |
| COMMON_MEETING_OPENS_ARIA | Opens in a new tab | Link SR text |
| COMMON_PDF_DOWNLOAD_BUTTON | Download | Viewer (FRD) |
| COMMON_PDF_VIEWER_ARIA | PDF viewer: {fileName} | Dialog title |
| COMMON_PDF_LOAD_ERROR | The PDF could not be loaded. (proposed) | Error |
| COMMON_UPLOAD_TYPE_ERROR | Only PDF, JPG or PNG files are allowed. (proposed from FRD types) | Validation |
| COMMON_UPLOAD_SIZE_ERROR | File must be {maxSize} MB or smaller. (limit from FRD: 10 MB) | Validation |
| COMMON_UPLOAD_SINGLE_ERROR | Attach one file only. (proposed) | Validation |
| COMMON_UPLOAD_INTERRUPTED | Upload interrupted. (proposed) | Failure |
| COMMON_UPLOAD_RETRY_BUTTON | Retry upload (proposed) | Failure |
| COMMON_UPLOAD_PROGRESS_ARIA | Uploading {fileName}, {percent}% | Progress |
| existing: COMMON_BUTTON_CLOSE, COMMON_BUTTON_TRY_AGAIN, COMMON_UPLOAD_CHOOSE_BUTTON, COMMON_UPLOAD_REMOVE_ARIA, ERR_* | | |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-016-01 | Unit | P0 | Allow-list Meet/Zoom | Validate `https://meet.google.com/abc-defg-hij`, `https://us02web.zoom.us/j/123456789` | Both `ok:true` | AC-1 |
| TC-FND-016-02 | Unit | P0 | Hostile URLs | Validate http Meet, `evil.example.com/meet.google.com`, `meet.google.com.evil.example`, `javascript:alert(1)`, `data:text/html,x`, `https://user:pass@zoom.us/j/1`, "", 2100-char URL | All `ok:false` with reason | AC-2 |
| TC-FND-016-03 | Component | P0 | Spy `window.open` | Click Join with valid link | Called with `_blank` and `noopener,noreferrer`; page state unchanged; invalid link: not called, message "This meeting link can't be opened." | AC-1, AC-2 |
| TC-FND-016-04 | Component | P0 | RX 2026/42 | Open viewer; click Download | Shows PDF; downloaded name `RX-2026-0042.pdf`; Close closes and restores focus | AC-3 |
| TC-FND-016-05 | Component | P1 | PDF endpoint 404 then 500 | Open viewer | "The PDF could not be loaded."; Download disabled; Try again retries | AC-4 |
| TC-FND-016-06 | Authz | P0 | Patient outside scope | GET viewer proxy | Not-found response; no ERPNext URL/token in body or headers | AC-5 |
| TC-FND-016-07 | Unit | P0 | Files: 10,485,760 B PDF; 10,485,761 B PDF; `a.exe`; fake `.pdf` text; `x.pdf.exe`; two files | Validate each | First accepted; others rejected with type/size/single messages; no request | AC-6 |
| TC-FND-016-08 | Component | P0 | Upload mock that drops at 40% | Start upload | "Upload interrupted." with Retry/Remove; form submit blocked until complete | AC-7 |
| TC-FND-016-09 | Component | P1 | Upload in progress | Click Remove | Request aborted; field empty | AC-8 |
| TC-FND-016-10 | A11y | P1 | SR | Select file, trigger error | File name/size/error announced; keyboard operable | AC-9 |
| TC-FND-016-11 | Unit | P2 | Name `<img src=x onerror=alert(1)>.pdf` | Render name | Escaped text; no element injected | AC-10 |
| TC-FND-016-LBL | Unit | P1 | Catalogue | Keys exist; components with keys show no English | Pass | All |
