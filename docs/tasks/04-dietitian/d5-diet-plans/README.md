# Epic: D5 Diet plans

Module: Dietitian Portal


Goal: build, publish and version each consult patient's meal plan using Bon Happetee foods, with per-meal targets, totals and warnings, publishing to the patient app only after targets are saved.

Order: DIE-025 (adapter contract, WAITING EXTERNAL) in parallel with stubbed UI -> DIE-018 -> DIE-019 -> DIE-020 -> DIE-021 -> DIE-022 -> DIE-023 -> DIE-024. Bon Happetee is the same source as the patient app (m3: foods, quantity, measures); there is no clinic food master.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [DIE-018](DIE-018-diet-plans-list.md) | Diet plans list | P1 | BLOCKED | DIE-025 | DIE-002, DIE-013 (route), FND-013 (list component) | 9 | 10 |
| [DIE-019](DIE-019-plan-header.md) | Plan header | P1 | BLOCKED | DIE-016, DIE-025 | DIE-018, DIE-016, DIE-002 | 7 | 9 |
| [DIE-020](DIE-020-days-and-meal-sections.md) | Days and meal sections | P1 | BLOCKED | DIE-019, OD-new-D4 | DIE-019, DIE-025 (meal slots read) | 8 | 10 |
| [DIE-021](DIE-021-add-food-item.md) | Add food item | P0 | BLOCKED | DIE-020, DIE-025 | DIE-020, DIE-025 | 12 | 15 |
| [DIE-022](DIE-022-day-totals-and-soft-warning.md) | Day totals and soft warning | P1 | BLOCKED | DIE-021 | DIE-021, DIE-008 | 7 | 9 |
| [DIE-023](DIE-023-copy-day-copy-meal.md) | Copy day / copy meal | P2 | BLOCKED | DIE-021 | DIE-021, DIE-022 | 8 | 9 |
| [DIE-024](DIE-024-save-draft-publish-and-versions.md) | Save draft, Publish and versions | P0 | BLOCKED | DIE-022, DIE-016, DIE-025, FND-014 | DIE-022, DIE-016, DIE-025, FND-014, FND-015, FND-017 | 12 | 15 |
| [DIE-025](DIE-025-diet-plan-erpnext-and-bon-happetee-adapters.md) | Diet plan ERPNext and Bon Happetee adapters | P0 | WAITING EXTERNAL | OD-1 (ERPNext contract), Bon Happetee API access/contract, OD-new-D4 (meal slot  | FND-001 | 8 | 8 |
<!-- TASK_TABLE:END -->
