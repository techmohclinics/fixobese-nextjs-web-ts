# Epic: D3 Patients and consultations

Module: Dietitian Portal


Goal: compose the shared patient list, patient details and consultation surfaces (SHR-001..010) for the Dietitian role: correct scope, read-only behaviour, role-specific subtitles and the dietitian-only links into Macro targets and Diet plans. These tasks add configuration, role flags and tests, not new shared components.

Order: DIE-010 (after SHR-001) -> DIE-011 (after SHR-002..009 and plan status from DIE-025 contract) -> DIE-012 (after SHR-010 and DIE-013).

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [DIE-010](DIE-010-my-patients-for-dietitian.md) | My Patients for Dietitian | P1 | BLOCKED | SHR-001 | SHR-001, DIE-002 (clinic names), DIE-001 | 7 | 8 |
| [DIE-011](DIE-011-patient-details-for-dietitian.md) | Patient Details for Dietitian | P1 | BLOCKED | SHR-002..SHR-009 | SHR-002, SHR-003, SHR-004, SHR-005, SHR-006, SHR-007, SHR-00 | 7 | 10 |
| [DIE-012](DIE-012-consultations-for-dietitian.md) | Consultations for Dietitian | P1 | BLOCKED | SHR-010, OD-1 (follow-up series trigger contract) | SHR-010, DIE-013 | 9 | 12 |
<!-- TASK_TABLE:END -->
