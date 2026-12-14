# SHR-008 — Prescriptions card (view only)

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (view-only for Dietitian and Personal trainer; Endocrinologist adds actions via slot) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-002, SHR-009c, SHR-011, FND-016 (PDF viewer) |
| FRD reference | Endo §4.4, §6.6; Dietitian §5.2; Gym Trainer §4.1 (Health notes) |

**Progress (2026-12-14)** — Built against the ERP: `PrescriptionsCard` (own data load, so errors stay inside the card) from `portal.medicines.card` through `GET /api/patients/<id>/prescriptions`; PDF chips (`RX-….pdf`, newest first, only prescriptions that have a PDF) open the shared `PdfViewer` through `GET /api/prescriptions/<id>/pdf`, which asks `portal.prescriptions.pdf` for a fresh signed link (audited by the ERP) and streams the bytes from this origin, so no storage URL reaches the browser; medicine rows with dose, issue date, prescriber, status tag (Ongoing/Finished/Stopped from the ERP), step dates, "Current" on the latest issued; "View only — so you know" (`viewOnly`, set for the Dietitian page); `prescriptionActions` slot and `titleKey` for the trainer. Tests TC-SHR-008-01, 03, 06 to 11. Open: status comes from the ERP, not SHR-009c; step dates are the ERP's text; the ERP says the signed link downloads as an attachment and may name the file by storage key, so the viewer works from the bytes and the save name is the card's `file_name`; Endocrinologist slot not passed yet (END); the "Current" vs status question (OD-new-SHR-10) stays with the BA; not checked in a browser.

**Description.** Card on Overview showing issued prescription PDF chips and the current medicines. Same data for everyone; actions depend on role. Dietitian and Personal trainer see 'View only — so you know'; Endocrinologist gets 'Prescribe' and 'See dose history' through the `prescriptionActions` slot. Personal trainer reuses the card as 'Health notes' on the TRN workout page (heading supplied by TRN).

**Scope**
- In: PDF chips opening the shared viewer (FND-016, file name `RX-YYYY-NNNN.pdf`, Download and Close), medicine rows with status derived by SHR-009c, 'Current' badge on the latest entry, step dates, view-only note, action slot, empty state, heading prop for the trainer variant.
- Out: Prescribe & Titrate (END), PDF generation (END/backend), dose history UI (SHR-009b), viewer internals (FND-016).

**Acceptance criteria**
- AC-1 Given issued prescriptions RX-2026-0042 and RX-2026-0031, Then one chip per prescription is shown labelled 'RX-2026-0042.pdf' and 'RX-2026-0031.pdf' (newest first).
- AC-2 Given a chip is clicked, Then the shared PDF viewer (FND-016) opens on top of the screen with the file name, patient and date, Download (saved as 'RX-YYYY-NNNN.pdf') and Close; closing returns focus to the chip.
- AC-3 Given Current medicines, Then one row per medicine shows: medicine name, strength and frequency (e.g. 'Semaglutide · 1.0 mg · Once weekly'), issue date 'DD MMM', prescriber, and a status tag: Ongoing (blue), Finished (grey) or Stopped (red), derived by SHR-009c from the dose history.
- AC-4 Given a medicine's latest step spans 22 Sep to 19 Oct 2026, Then the step dates below the medicine read '22 Sep – 19 Oct 2026' ('DD MMM – DD MMM YYYY').
- AC-5 Given the latest entry (most recently issued line), Then it carries a 'Current' badge (Dietitian FRD 5.2); other rows do not. (Open question: relation between 'Current' and status tags, see below.)
- AC-6 Given a Dietitian or Personal trainer context, Then the card shows 'View only — so you know' and contains no Prescribe, edit, issue or stop control.
- AC-7 Given an Endocrinologist context, Then the `prescriptionActions` slot renders 'Prescribe' and a 'See dose history' link (END-owned); 'See dose history' switches to the Medicines tab (`?tab=medicines`); the card itself never calls a prescribe API.
- AC-8 Given no prescriptions, Then the card shows 'No prescriptions yet.' (proposed) and still shows the role-specific note/actions.
- AC-9 Given the PDF is unavailable (404/500), Then the viewer shows the generic error with Try again and no stale file is shown; chips are not disabled.
- AC-10 Given an out-of-scope patient, Then the PDF URL is not guessable or reusable: the server authorizes every PDF request (SHR-012); the UI never builds a public file URL.
- AC-11 Given the trainer variant, Then the heading comes from the TRN-provided label (e.g. 'Health notes') and the card is identical otherwise.

**Open question (OD-new-SHR-10).** Endo FRD defines status tags Ongoing/Finished/Stopped per medicine; Dietitian FRD defines a 'Current' badge on the latest entry. Both are implemented (status tag on every row; 'Current' badge on the newest row). Confirm with the BA that they are not meant to be alternatives.

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (server-checked PDF access; read-only)  [ ] Audit (N/A for view)  [ ] Notifications (N/A)  [ ] API adapter (`getPrescriptions`, `getPrescriptionPdf`)  [ ] Accessibility (chips as buttons with 'Open RX-... PDF' name, viewer focus trap in FND-016)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_RX_TITLE | Prescriptions | Card title |
| PATIENT_RX_PDF_CHIP | {rxId}.pdf | PDF chip ('RX-YYYY-NNNN.pdf') |
| PATIENT_RX_PDF_CHIP_ARIA | Open prescription {rxId} | Chip aria-label |
| PATIENT_RX_CURRENT_MEDICINES_TITLE | Current medicines | Sub-heading |
| PATIENT_RX_ROW_LABEL | {medicine} · {strength} · {frequency} | Row |
| PATIENT_RX_ISSUED_LABEL | Issued {date} | Issue date (DD MMM) |
| PATIENT_RX_PRESCRIBER_LABEL | {prescriber} | Prescriber |
| PATIENT_RX_STEP_DATES_LABEL | {start} – {end} | Step dates ('DD MMM – DD MMM YYYY') |
| PATIENT_RX_CURRENT_BADGE | Current | Badge |
| PATIENT_RX_VIEW_ONLY_NOTE | View only — so you know | Dietitian, trainer |
| PATIENT_RX_EMPTY (proposed) | No prescriptions yet. | Empty |
| existing: MEDICINE_STATUS_ONGOING_BADGE, MEDICINE_STATUS_FINISHED_BADGE, MEDICINE_STATUS_STOPPED_BADGE (SHR-009c) | | Status tags |
| existing: COMMON_BUTTON_TRY_AGAIN / ERR_* | | |
| (Prescribe, See dose history) | END-owned labels passed through the slot | Endocrinologist |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-008-01 | Component | P0 | RX-2026-0042 (01 Dec), RX-2026-0031 (10 Nov) | Render | Chips 'RX-2026-0042.pdf', 'RX-2026-0031.pdf' in that order | AC-1 |
| TC-SHR-008-02 | E2E | P0 | Viewer available (FND-016) | Click chip, Download, Close | Viewer opens with name/patient/date; download file named 'RX-2026-0042.pdf'; focus returns to chip | AC-2 |
| TC-SHR-008-03 | Component | P0 | Semaglutide 1.0 mg once weekly ongoing; Metformin finished; Ondansetron stopped | Render | Blue 'Ongoing', grey 'Finished', red 'Stopped' tags; strength + frequency text; issue date 'DD MMM'; prescriber | AC-3 |
| TC-SHR-008-04 | Component | P1 | Step 22 Sep – 19 Oct 2026; cross-year 28 Dec 2026 – 24 Jan 2027 | Render | '22 Sep – 19 Oct 2026'; '28 Dec 2026 – 24 Jan 2027' (year on both ends when years differ) | AC-4 |
| TC-SHR-008-05 | Component | P1 | 3 rows | Render | Only newest row has 'Current' | AC-5 |
| TC-SHR-008-06 | Component | P0 | Dietitian and Trainer contexts | Render | 'View only — so you know'; no Prescribe/edit/issue/stop controls in DOM | AC-6 |
| TC-SHR-008-07 | Component | P0 | Endo context with slot | Render; click 'See dose history' | Slot buttons present; tab switches to Medicines | AC-7 |
| TC-SHR-008-08 | Component | P2 | No prescriptions | Render | 'No prescriptions yet.' | AC-8 |
| TC-SHR-008-09 | Component | P1 | PDF API 500 | Click chip | Viewer shows generic error + Try again | AC-9 |
| TC-SHR-008-10 | Authz | P0 | RX id belonging to an out-of-scope patient; valid session of Dietitian | GET PDF endpoint directly | 404 identical to not-found; no file bytes | AC-10 |
| TC-SHR-008-11 | Component | P2 | Trainer variant with heading 'Health notes' | Render | Heading from prop; rest identical | AC-11 |
| TC-SHR-008-12 | A11y | P1 | Rendered | Keyboard | Chip focusable, Enter opens, viewer traps focus, Escape closes | AC-2 |
| TC-SHR-008-LBL | Unit | P1 | none | Label check | Keys exist; no hard-coded text | all |

Status transition notes: clinical sign-off required before DONE (medicine status tags, step dates and PDF chips are clinical records); QA data must include ongoing, finished, stopped and future-start medicines.
