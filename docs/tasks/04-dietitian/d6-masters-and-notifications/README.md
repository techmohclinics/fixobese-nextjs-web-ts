# Epic: D6 Masters and notifications

Module: Dietitian Portal


Goal: the shared Diet templates master used by Apply template, the dietitian's in-portal notifications, the permission matrix and the end-to-end journeys that prove the portal as a whole.

Order: DIE-026 and DIE-027 early (needed by DIE-015), DIE-028 once triggers exist (OD-1), DIE-029 and DIE-030 last.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [DIE-026](DIE-026-diet-templates-master-list.md) | Diet templates master list | P1 | IN PROGRESS | none (data: OD-1 adapter; mock allowed) | FND-013 (list/dialog), DIE-001 | 8 | 9 |
| [DIE-027](DIE-027-add-edit-template-dialog.md) | Add/edit template dialog | P1 | IN PROGRESS | DIE-026 | DIE-026, DIE-014 (shared validation schema), FND-013, FND-01 | 9 | 11 |
| [DIE-028](DIE-028-dietitian-notifications.md) | Dietitian notifications | P1 | WAITING EXTERNAL | OD-1, OD-new-D9 (15-day review anchor), FND-014 | FND-014 (notification panel), DIE-002, DIE-009, SHR-003 | 11 | 12 |
| [DIE-029](DIE-029-dietitian-permission-matrix-and-negative-tests.md) | Dietitian permission matrix and negative tests | P0 | IN PROGRESS | none (DIE-028 not built; ERP side items need the real ERP) | DIE-001..DIE-028, FND-012, HRD authz suite | 7 | 8 |
| [DIE-030](DIE-030-dietitian-end-to-end-journey-suite.md) | Dietitian end-to-end journey suite | P1 | BACKLOG | DIE-001..DIE-029, test environment with ERPNext and mock Bon Happetee | all DIE tasks | 9 | 10 |
<!-- TASK_TABLE:END -->
