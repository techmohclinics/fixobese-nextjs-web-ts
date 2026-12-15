# END-020 — Prescription PDF generation and viewer

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (PDF generation owner, storage, Healthcare Practitioner master access) |
| Depends on | END-019, FND-016 (PDF viewer) |
| FRD reference | Endocrinologist.txt 6.6, 4.4 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — The PDF is produced by the server on issue; `issue` returns the file id and the PDF is opened through `portal.prescriptions.pdf` (needs `prescription.view`), not `files.get_url`. Signed links last 300 s: request a fresh one each time and never store them. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Built: the PDF viewer (SHR-008 `PdfViewer`) opens after an issue (View PDF) and from the RX chips on the same screen; it streams through `/api/prescriptions/<id>/pdf` after a fresh signed link (300 s, never stored), shows an error with Try again, Download and Close. **Not the portal's to build:** the PDF content (header, patient and prescriber blocks, medicines table, note, signature, footer, fonts for Gujarati and Hindi) is produced by the ERP in the issue transaction; check a sample PDF against the task's AC-1 to AC-11 and AC-13 with the ERP team and the clinic before sign-off. The viewer does not show patient and date in its header (file name only). Not checked in a browser or against the real ERP.

**Description** — The prescription PDF generated automatically on issue (no template designer) and the viewer used from the issue flow and from RX chips ('RX-YYYY-NNNN.pdf'). This task defines the content contract so the PDF can be verified by extracting its text, and wires the viewer with Download PDF and Close.

**Scope** — In: PDF content spec, viewer, download name, failure states. Out: who renders the PDF (OD-1), template editing (none), patient app viewing.

**Status transition notes** — Clinical sign-off on a sample PDF before UAT.

**Acceptance criteria**
- AC-1 Given an issued prescription, Then the PDF has, in order: Clinic Header; Title Row; Patient Block; Prescriber Block; Medicines Table; Start Date & Timing line; Note from the Doctor (only if entered); Attachment file name (only if any); Signature Block; Footer.
- AC-2 Given the Clinic Header, Then it shows the FIXOBESE logo and name with 'Obesity & Metabolic Care', and the clinic name, address, phone and working hours.
- AC-3 Given the Title Row, Then it shows 'Prescription', the ID 'RX-2026-0012' and the date '08 Dec 2026' (DD MMM YYYY).
- AC-4 Given the Patient Block, Then it shows patient name, patient ID (FXO-NNNN) and age / sex.
- AC-5 Given the prescriber is an Endocrinologist, Then the Prescriber Block shows 'Prescribed by' with the doctor's name and qualifications & registration number from the Healthcare Practitioner master; for Admin / Super-admin issue it shows 'Issued by' with the clinic name and clinic number; if the registration data is missing the server blocks the issue with a clear error (proposed: 'Your registration details are missing. Contact your super-admin.'; OD-new-23).
- AC-6 Given the Medicines Table, Then columns are #, Medicine, Form, Strength, Dosage (with the times from the dosage master, for example 'BID (09:00, 21:00)'), Duration, When to take, Change, Instructions; Stop lines appear with Change 'Stop'; long tables continue on following pages with the header repeated.
- AC-7 Given the Start Date & Timing line, Then it reads 'Start date: DD MMM YYYY · When to take: <medicine>: After food · every Wednesday …' following the FRD pattern, listing each medicine's When to take and, for weekly medicines, the weekly day (exact joiner format to be confirmed on the sample PDF, OD-new-24).
- AC-8 Given a note was entered, Then 'Note from the doctor' (for Admin issue 'Note from the clinic') shows the full note up to 1,000 characters with wrapping; no note means no section.
- AC-9 Given an attachment, Then only its file name is printed; contents are not embedded or read.
- AC-10 Given the Signature Block, Then it shows 'Next review: As advised at your next clinic visit', the prescriber name (or clinic name) and 'Digitally signed · DD MMM YYYY'.
- AC-11 Given the Footer, Then it reads 'Generated electronically by FIXOBESE · valid without a physical signature · Do not change the dose without consulting your doctor · Emergencies: visit your nearest hospital emergency room · <clinic phone>'.
- AC-12 Given the viewer (opened after issue and from the RX chip), Then it overlays the current screen with the file name, patient and date, 'Download PDF' and 'Close'; Download saves the file named 'RX-2026-0012.pdf'; Close (and Esc) closes it and restores focus.
- AC-13 Given the PDF is immutable once generated, Then a retry/regeneration produces identical content for the same prescription; patient names with non-Latin characters (for example Gujarati/Hindi) render without missing glyphs (font embedding; OD-new-24b).
- AC-14 Given the viewer cannot load the PDF (expired link, 404, scoped out), Then it shows an error with Retry and never exposes a raw storage URL; the document link is short-lived and scoped to staff with access.

**Checklist** — [ ] Dev  [ ] Labels (PDF static texts come from the same catalogue if rendered by the portal/BFF; if rendered by ERPNext, the text is mirrored in the contract)  [ ] Authorization (viewer access check)  [ ] Audit (view/download of PDFs where required)  [ ] Notifications (n/a)  [ ] API adapter  [ ] Accessibility (modal focus trap, labelled buttons)  [ ] Responsive  [ ] Tests written (PDF text extraction)  [ ] Docs (sample PDF in repo fixtures)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_RX_PDF_BRAND_TAGLINE | Obesity & Metabolic Care | PDF header |
| ENDO_RX_PDF_TITLE | Prescription | PDF title row |
| ENDO_RX_PDF_PRESCRIBED_BY | Prescribed by | Prescriber block |
| ENDO_RX_PDF_ISSUED_BY | Issued by | Admin prescriber block |
| ENDO_RX_PDF_COLUMN_NO | # | Table column |
| ENDO_RX_PDF_COLUMN_MEDICINE | Medicine | Table column |
| ENDO_RX_PDF_COLUMN_FORM | Form | Table column |
| ENDO_RX_PDF_COLUMN_STRENGTH | Strength | Table column |
| ENDO_RX_PDF_COLUMN_DOSAGE | Dosage | Table column |
| ENDO_RX_PDF_COLUMN_DURATION | Duration | Table column |
| ENDO_RX_PDF_COLUMN_WHEN | When to take | Table column |
| ENDO_RX_PDF_COLUMN_CHANGE | Change | Table column |
| ENDO_RX_PDF_COLUMN_INSTRUCTIONS | Instructions | Table column |
| ENDO_RX_PDF_START_LINE | Start date: {date} · When to take: {timing} | Timing line |
| ENDO_RX_PDF_NOTE_DOCTOR | Note from the doctor | Note heading |
| ENDO_RX_PDF_NOTE_CLINIC | Note from the clinic | Admin note heading |
| ENDO_RX_PDF_ATTACHMENT | Attachment: {file} | Attachment line (proposed wording) |
| ENDO_RX_PDF_NEXT_REVIEW | Next review: As advised at your next clinic visit | Signature block |
| ENDO_RX_PDF_SIGNED | Digitally signed · {date} | Signature block |
| ENDO_RX_PDF_FOOTER | Generated electronically by FIXOBESE · valid without a physical signature · Do not change the dose without consulting your doctor · Emergencies: visit your nearest hospital emergency room · {phone} | Footer |
| ENDO_RX_VIEWER_TITLE | {file} | Viewer title (file name) |
| ENDO_RX_VIEWER_META | {patient} · {date} | Viewer subtitle |
| ENDO_RX_VIEWER_DOWNLOAD_BUTTON | Download PDF | Viewer |
| ENDO_RX_VIEWER_CLOSE_BUTTON | Close | Viewer (existing COMMON_BUTTON_CLOSE may be reused) |
| ENDO_RX_VIEWER_LOAD_ERROR | The prescription couldn't be opened. Try again. | Viewer error (proposed) |
| ENDO_RX_REGISTRATION_MISSING_ERROR | Your registration details are missing. Contact your super-admin. | Issue error (proposed) |
| ENDO_RX_CHIP_LABEL | {rx}.pdf | RX chip text ('RX-2026-0012.pdf'; shared with SHR-008) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-020-01 | API | P0 | Issued RX with note + attachment | Extract PDF text | Blocks present in AC-1 order | AC-1 |
| TC-END-020-02 | API | P1 | Clinic 'Clinic A · Surat' | Extract header | Logo, FIXOBESE, 'Obesity & Metabolic Care', address, phone, hours | AC-2 |
| TC-END-020-03 | API | P0 | RX-2026-0012 on 8 Dec 2026 | Extract title row | 'Prescription', 'RX-2026-0012', '08 Dec 2026' | AC-3 |
| TC-END-020-04 | API | P1 | Patient FXO-0012, 42 yrs F | Extract | Name, FXO-0012, '42 / F' per format | AC-4 |
| TC-END-020-05 | API | P0 | Endocrinologist vs Admin issue; practitioner without registration no. | Extract / issue | 'Prescribed by Dr … <qualifications> <reg no.>' vs 'Issued by <clinic> <clinic no.>'; missing reg blocks issue | AC-5 |
| TC-END-020-06 | API | P0 | 12 lines incl. Stop; BID dosage | Extract | 9 columns; 'BID (09:00, 21:00)'; table continues on page 2 with repeated header | AC-6 |
| TC-END-020-07 | API | P1 | Weekly Semaglutide Wednesday + Metformin After food | Extract timing line | Contains 'Start date:' date, both medicines' When to take, 'every Wednesday' | AC-7 |
| TC-END-020-08 | API | P1 | No note / 1,000-char note / Admin issue | Extract | No heading / full wrapped note / 'Note from the clinic' | AC-8 |
| TC-END-020-09 | API | P2 | Attachment 'labs.pdf' | Extract | Only name; no embedded text | AC-9 |
| TC-END-020-10 | API | P1 | Any RX | Extract signature | 'Next review: …', name, 'Digitally signed · 08 Dec 2026' | AC-10 |
| TC-END-020-11 | API | P0 | Any RX | Compare footer to FRD string | Exact match with clinic phone | AC-11 |
| TC-END-020-12 | E2E | P0 | Issued RX | Open chip, Download, Close, Esc | Viewer shows file/patient/date; file 'RX-2026-0012.pdf'; focus restored | AC-12 |
| TC-END-020-13 | API | P1 | Patient 'આનંદ પટેલ'; regenerate PDF | Extract/compare | Glyphs present; regenerated bytes/text identical | AC-13 |
| TC-END-020-14 | Authz | P0 | Expired link; other-clinic RX id | Open | Error with Retry; no raw URL; 403/404 for other clinic | AC-14 |
| TC-END-020-LBL | Component | P1 | Labels | Label check | Pass | all |
