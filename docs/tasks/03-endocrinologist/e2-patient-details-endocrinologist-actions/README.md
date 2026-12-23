# Epic: E2 Patient details endocrinologist actions

Module: Endocrinologist Portal


Goal: compose the shared patient surfaces (SHR) for the Endocrinologist and add only the actions this role owns: prescribing entry points, body-fat/muscle readings, package assignment and the view-only Activity tab.
Order: END-008 and END-009 first (composition); END-010, END-011, END-012 are independent afterwards.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [END-008](END-008-my-patients-wiring-for-endocrinologist.md) | My Patients wiring for Endocrinologist | P0 | READY FOR REVIEW | none | SHR-001 (patient list), END-001, END-029 (scope endpoint) | 9 | 11 |
| [END-009](END-009-patient-details-endocrinologist-actions.md) | Patient details Endocrinologist actions | P0 | READY FOR REVIEW | none | SHR-002 (details shell), SHR-003..SHR-009, END-001 | 9 | 10 |
| [END-010](END-010-record-body-fat-muscle-reading.md) | Record body-fat / muscle reading | P1 | READY FOR REVIEW | OD-1 (readings endpoint); UI buildable against a stub | SHR-005 (labs/body composition card), END-009, END-029 | 10 | 12 |
| [END-011](END-011-activity-tab-view-only.md) | Activity tab (view-only) | P2 | READY FOR REVIEW | Progress data from the ERP (see the 2026-12-23 note); OD-8 | SHR-002, END-029; coordinate component reuse with the Person | 12 | 16 |
| [END-012](END-012-package-card-and-assign-package.md) | Package card and Assign Package | P2 | READY FOR REVIEW | OD-1 (package endpoints), OD-9 (package-ending reminder owner) | SHR-002, END-009, END-029 | 10 | 12 |
<!-- TASK_TABLE:END -->
