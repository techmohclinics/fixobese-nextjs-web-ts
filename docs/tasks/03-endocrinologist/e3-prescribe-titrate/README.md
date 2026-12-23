# Epic: E3 Prescribe & Titrate

Module: Endocrinologist Portal


Goal: let the Endocrinologist issue prescriptions and titrate or stop medicines safely: a master-driven form, change-type logic, date calculation, strict validations with exact messages, an atomic and immutable issue transaction with sequential RX numbers, the PDF, patient notifications and a trusted dose history.
Order: END-023 (pure dose logic, no UI) first -> END-013 shell -> END-014 rows -> END-015 change type -> END-016 dates -> END-017 validations -> END-018 note/attachment -> END-022 history -> END-019 issue -> END-020 PDF -> END-021 notifications.

Shared conventions for E3 (apply to every task here):
- Clinic-timezone "today" (OD-6) for every date rule; all stored timestamps UTC ISO.
- Date convention (needs clinical sign-off, OD-new-15): a step covers `start` through `end` inclusive, with `end = start + duration - 1 day`, which matches every FRD/mobile example ('01 – 28 Jul 2026 · 4 weeks', '26 Aug – 22 Sep 2026'). FRD 6.3 literally says "end date = start date + Duration"; the examples are the tie-breaker until the BA confirms.
- "Ongoing" = the medicine's latest step ends today or later and the medicine was not stopped; "Finished" = latest step ended or medicine stopped; "Stopped" = a Stop line was issued (m5 section 5; FRD 4.4).
- The system never suggests a dose. Pre-selections only label the doctor's choice (FRD 6.7).
- Status transition notes (all E3 tasks): clinical sign-off required before UAT. A clinician (not only BA) must run the UAT scripts for START, STEP-UP, STEP-DOWN, MAINTAIN and STOP and approve the sample PDF.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [END-013](END-013-prescribe-screen-shell-and-patient-selection.md) | Prescribe screen shell and patient selection | P0 | READY FOR REVIEW | none | END-001, END-009, FND-013, FND-017 | 9 | 11 |
| [END-014](END-014-drug-prescription-table-rows-and-master-driven-d.md) | Drug prescription table rows and master-driven dropdowns | P0 | READY FOR REVIEW | END-003, END-004, END-005, END-006 (master data); SHR-011 (dose-history read) | END-013, END-023 | 11 | 13 |
| [END-015](END-015-change-type-logic.md) | Change type logic | P0 | READY FOR REVIEW | Clinical sign-off on strength comparison and unit handling | END-014, END-023 | 9 | 11 |
| [END-016](END-016-start-date-and-end-date-calculation.md) | Start date and end-date calculation | P0 | READY FOR REVIEW | OD-6 (clinic timezone), OD-new-15 (end-date convention sign-off) | END-013, END-023 | 8 | 12 |
| [END-017](END-017-prescription-validations-and-exact-error-message.md) | Prescription validations and exact error messages | P0 | READY FOR REVIEW | Clinical sign-off on proposed wording for messages the FRD does not quote | END-014, END-015, END-016, END-023 | 12 | 14 |
| [END-018](END-018-note-and-attachment.md) | Note and attachment | P1 | READY FOR REVIEW | OD-1 (upload/storage contract) for the real upload; stub allowed | END-013, FND-016 (file upload and safe links) | 10 | 11 |
| [END-019](END-019-issue-prescription-transaction.md) | Issue prescription transaction | P0 | READY FOR REVIEW | OD-1 (ERPNext issue/numbering/atomicity contract), clinical sign-off | END-017, END-018, END-023, END-029 | 17 | 18 |
| [END-020](END-020-prescription-pdf-generation-and-viewer.md) | Prescription PDF generation and viewer | P0 | READY FOR REVIEW | OD-1 (PDF generation owner, storage, Healthcare Practitioner master access) | END-019, FND-016 (PDF viewer) | 14 | 15 |
| [END-021](END-021-patient-notifications-on-issue-step-and-stop.md) | Patient notifications on issue, step and stop | P1 | WAITING EXTERNAL | OD-9 (owner and timing of scheduled pushes), OD-11 (patient push contract), OD-1 | END-019, END-020 | 11 | 12 |
| [END-022](END-022-current-prescriptions-and-dose-history-below-the.md) | Current prescriptions and dose history below the form | P1 | READY FOR REVIEW | none | SHR-008 (prescriptions card), SHR-009 (medicines tab/dose hi | 8 | 9 |
| [END-023](END-023-dose-step-and-status-calculation-correctness-sui.md) | Dose-step and status calculation correctness suite | P0 | READY FOR REVIEW | Clinical sign-off on the date convention (OD-new-15) and edge decisions OD-new-1 | none | 9 | 19 |
<!-- TASK_TABLE:END -->
