# Epic: SHR-E1

Module: Shared Patient Surfaces

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [SHR-001](SHR-001-scoped-patient-list-component-my-patients.md) | Scoped patient list component (My Patients) | P0 | READY FOR REVIEW | none (uses SHR-011 fixture adapter until OD-1 resolved) | SHR-013, SHR-011, FND UI primitives (table, chip, pager, sea | 17 | 17 |
| [SHR-002](SHR-002-patient-details-page-shell-header-and-tab-framew.md) | Patient Details page shell, header and tab framework | P0 | READY FOR REVIEW | none | SHR-013, SHR-011 (patient header read model), FND UI primiti | 14 | 15 |
| [SHR-003](SHR-003-care-team-and-upcoming-visits.md) | Care team and Upcoming visits | P1 | READY FOR REVIEW | none | SHR-002, SHR-013, SHR-011 | 10 | 11 |
| [SHR-004](SHR-004-oasis-onboarding-assessment-card.md) | OASIS onboarding assessment card | P0 | READY FOR REVIEW | none (OD-new-SHR-9: 'Provisional' label and re-take cadence, non-blocking) | SHR-002, SHR-013, SHR-011, FND UI primitives (chart wrapper) | 14 | 17 |
| [SHR-005](SHR-005-lab-and-body-composition-values-table.md) | Lab and body-composition values table | P1 | READY FOR REVIEW | none | SHR-002, SHR-011, FND UI primitives (table, sparkline/chart  | 12 | 14 |
| [SHR-006](SHR-006-adherence-30-days-and-wellbeing-last-3.md) | Adherence (30 days) and Wellbeing (last 3) | P1 | READY FOR REVIEW | OD-5 (medication adherence stays hidden until the client confirms) | SHR-002, SHR-011, SHR-013 | 10 | 10 |
| [SHR-007](SHR-007-records-list-and-comments-activity.md) | Records list and Comments & Activity | P1 | READY FOR REVIEW | OD-new-SHR-3 (trainer comments; comment length), OD-new-SHR-4 (open file from Re | SHR-002, SHR-011, SHR-013 | 14 | 17 |
| [SHR-008](SHR-008-prescriptions-card-view-only.md) | Prescriptions card (view only) | P0 | READY FOR REVIEW | none | SHR-002, SHR-009c, SHR-011, FND-016 (PDF viewer) | 11 | 13 |
| [SHR-009](SHR-009-medicines-tab-summary-and-schedule.md) | Medicines tab: Summary and Schedule | P0 | READY FOR REVIEW | OD-new-SHR-5 (Medication settings read: Ending soon period, Medicine slots) | SHR-002, SHR-009c, SHR-011, FND-016, FND UI primitives (date | 13 | 17 |
| [SHR-009b](SHR-009b-medicines-tab-dose-history.md) | Medicines tab: Dose history | P0 | READY FOR REVIEW | none | SHR-009, SHR-009c, SHR-011, FND-016 | 13 | 16 |
| [SHR-009c](SHR-009c-medicine-status-step-and-schedule-calculation-li.md) | Medicine status, step and schedule calculation library (with unit tests) | P0 | READY FOR REVIEW | none (rule confirmation OD-new-SHR-6 is non-blocking; defaults below are pinned  | SHR-013 (date helpers, clinic timezone) | 14 | 16 |
| [SHR-010](SHR-010-consultations-list-and-actions-endocrinologist-a.md) | Consultations list and actions (Endocrinologist and Dietitian) | P0 | READY FOR REVIEW | OD-6 (clinic timezone, needed for 'today' and relative times); OD-1 for real end | SHR-013, SHR-011, SHR-002 (Open target for Endo), FND-016 (s | 18 | 21 |
| [SHR-011](SHR-011-shared-patient-data-adapters-and-read-models-erp.md) | Shared patient data adapters and read models (ERPNext) | P0 | READY FOR REVIEW | OD-1 (ERPNext endpoint contracts and error envelope). Also OD-7 (identity owners | FND-001, FND-004 (API client, error mapping labels) | 15 | 17 |
| [SHR-012](SHR-012-shared-surface-authorization-and-scope-isolation.md) | Shared-surface authorization and scope isolation tests | P0 | READY FOR REVIEW | OD-1 for the final sandbox run (fixture-based suite can start earlier) | SHR-001..SHR-011 | 18 | 20 |
| [SHR-013](SHR-013-shared-patient-domain-helpers-and-formatters.md) | Shared patient domain helpers and formatters | P0 | READY FOR REVIEW | none | none (pure code) | 10 | 11 |
<!-- TASK_TABLE:END -->
