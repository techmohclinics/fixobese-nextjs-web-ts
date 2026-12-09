# Epic: D4 Macro targets

Module: Dietitian Portal


Goal: let the dietitian set effective-dated daily calorie and macro targets per consult patient, optionally from a template, with soft nutritional warnings, and see the patient's recent intake. Targets drive the patient app rings and Diet Tracking.

Order: DIE-013 -> DIE-014 -> DIE-026/027 (template master) -> DIE-015 -> DIE-016 -> DIE-017. Ranges need dietitian sign-off (OD-4).

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [DIE-013](DIE-013-macro-targets-screen-and-patient-selection.md) | Macro targets screen and patient selection | P0 | TO DO | none | DIE-002, DIE-001 | 8 | 8 |
| [DIE-014](DIE-014-target-fields-and-validation.md) | Target fields and validation | P0 | TO DO | OD-4 for final range confirmation (proposed defaults implemented as config const | DIE-013, DIE-008, FND-004, FND-017 | 8 | 10 |
| [DIE-015](DIE-015-apply-template.md) | Apply template | P1 | BLOCKED | DIE-014, DIE-026 | DIE-014, DIE-026 | 8 | 10 |
| [DIE-016](DIE-016-save-targets.md) | Save targets | P0 | BLOCKED | DIE-014, OD-1 | DIE-014, DIE-009, DIE-002, FND-015, FND-017 | 11 | 13 |
| [DIE-017](DIE-017-last-7-days-vs-target-bar-chart-and-recent-log.md) | Last 7 days vs target bar chart and Recent log | P1 | BLOCKED | DIE-009 (real data) | DIE-013, DIE-008, DIE-009, FND-005 | 8 | 10 |
<!-- TASK_TABLE:END -->
