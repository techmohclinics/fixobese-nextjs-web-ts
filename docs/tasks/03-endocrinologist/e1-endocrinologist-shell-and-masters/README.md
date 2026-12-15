# Epic: E1 Endocrinologist shell and masters

Module: Endocrinologist Portal

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [END-001](END-001-endocrinologist-portal-configuration.md) | Endocrinologist portal configuration | P0 | READY FOR REVIEW | none | FND-004 (shell), FND-007 (sign-in), FND-011 (session), FND-0 | 10 | 12 |
| [END-002](END-002-master-list-screen-framework.md) | Master list screen framework | P0 | READY FOR REVIEW | OD-3 (archive proposal is implemented), OD-new-1, OD-new-2 | FND-005 (list components), FND-013 (list/dialog behaviour),  | 13 | 15 |
| [END-003](END-003-dosage-forms-master.md) | Dosage Forms master | P1 | READY FOR REVIEW | END-002 | END-002, END-029 (adapter) | 6 | 8 |
| [END-004](END-004-prescription-duration-master.md) | Prescription Duration master | P1 | READY FOR REVIEW | END-002 | END-002, END-029 | 7 | 9 |
| [END-005](END-005-prescription-dosage-master.md) | Prescription Dosage master | P0 | READY FOR REVIEW | END-002; read access to the Medicine slots master (Super-admin owned, external) | END-002, END-029 | 10 | 13 |
| [END-006](END-006-medications-master.md) | Medications master | P0 | READY FOR REVIEW | END-003, END-004, END-005 (dropdown sources) | END-002, END-029 | 11 | 13 |
| [END-007](END-007-lab-tests-master.md) | Lab Tests master | P1 | READY FOR REVIEW | END-002 | END-002, END-029 | 7 | 9 |
<!-- TASK_TABLE:END -->
