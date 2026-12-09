# Epic: D2 Diet Tracking

Module: Dietitian Portal


Goal: the dietitian's landing screen showing what each consult patient logged versus targets, with period-driven recalculation, a patient review panel, charts and a daily log. Calculations live in a pure library (DIE-008) so rules are tested once. Data comes from adapters (DIE-009).

Order: DIE-008 and DIE-003 first, then 004 -> 005 -> 006/007; DIE-009 plugs real data.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [DIE-003](DIE-003-period-selector-and-data-aggregation.md) | Period selector and data aggregation | P0 | TO DO | none (real data: DIE-009 / OD-1; timezone: OD-6) | DIE-002, DIE-008, FND-004 | 9 | 11 |
| [DIE-004](DIE-004-patient-summary-table.md) | Patient summary table | P0 | TO DO | OD-new-D1, OD-new-D3 (defaults implemented, confirmation pending) | DIE-003, DIE-008, FND-004 | 10 | 12 |
| [DIE-005](DIE-005-patient-review-panel.md) | Patient review panel | P0 | TO DO | none | DIE-004, DIE-008, DIE-013 (navigation target) | 8 | 9 |
| [DIE-006](DIE-006-trend-charts.md) | Trend charts | P1 | TO DO | none | DIE-005, DIE-008, FND-005 (chart components) | 9 | 10 |
| [DIE-007](DIE-007-daily-log-table.md) | Daily log table | P1 | TO DO | none | DIE-005, DIE-008 | 7 | 9 |
| [DIE-008](DIE-008-diet-tracking-calculations-library.md) | Diet tracking calculations library | P0 | TO DO | none (OD-new-D1 and OD-6 defaults documented) | none | 9 | 10 |
| [DIE-009](DIE-009-diet-tracking-erpnext-adapters.md) | Diet tracking ERPNext adapters | P0 | WAITING EXTERNAL | OD-1 (endpoint contract, error envelope), OD-new-D3 (photo/plan log source field | FND-001 | 8 | 7 |
<!-- TASK_TABLE:END -->
