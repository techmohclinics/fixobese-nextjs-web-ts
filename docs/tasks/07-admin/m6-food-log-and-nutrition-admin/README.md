# Epic: Food log and nutrition (Admin)

Module: Admin / Support Portal

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [ADM-128](ADM-128-food-log-tab-day-view-totals-and-status-chips.md) | Food log tab: day view, totals and status chips | P1 | READY FOR REVIEW | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are no | SHR-002, SHR-011, DIE-008, FND-005, FND-013 | 8 | 9 |
| [ADM-129](ADM-129-food-log-tab-meal-sections-and-logged-items.md) | Food log tab: meal sections and logged items | P1 | READY FOR REVIEW | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are no | ADM-128, ADM-133, FND-013 | 8 | 9 |
| [ADM-130](ADM-130-food-log-tab-week-summary.md) | Food log tab: week summary | P2 | READY FOR REVIEW | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are no | ADM-128, ADM-129, DIE-008 | 7 | 8 |
| [ADM-131](ADM-131-food-log-tab-diet-plan-and-targets-panel-read-only.md) | Food log tab: diet plan and targets panel (read-only) | P1 | READY FOR REVIEW | ERP nutrition tasks C15 to C22 and the Bon Happetee integration (DIE-025); no en | ADM-128, DIE-015, DIE-016, DIE-024, DIE-025 | 7 | 8 |
| [ADM-132](ADM-132-patient-custom-foods-list-and-unrealistic-value-flag.md) | Patient custom foods list and unrealistic-value flag | P2 | READY FOR REVIEW | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are no | ADM-128, FND-013, FND-015 | 6 | 7 |
| [ADM-133](ADM-133-food-log-calculation-rules-library-admin-view.md) | Food log calculation rules library (admin view) | P0 | READY FOR REVIEW | none (pure logic) | none (reuses and extends the DIE-008 library if present) | 6 | 7 |
| [ADM-134](ADM-134-food-log-tab-authorization-and-read-only-test-suite.md) | Food log tab authorization and read-only test suite | P0 | READY FOR REVIEW | none for the tests that can run on stubs; live API tests wait for the ERP nutrit | ADM-128, ADM-129, ADM-131, ADM-132, SHR-012, FND-012 | 5 | 6 |
| [ADM-135](ADM-135-diet-templates-master-for-admin-and-super-admin.md) | Diet templates master for Admin and Super-admin | P2 | READY FOR REVIEW | none (portal.masters.diet_templates, save_diet_template, delete_diet_template do | DIE-026, DIE-027, FND-006, FND-012 | 5 | 6 |
| [ADM-139](ADM-139-food-notifications-no-log-alert-and-audit-expectations.md) | Food notifications, no-log alert and audit expectations | P3 | WAITING EXTERNAL | ERP: notification event for 'patient has not logged food for 3 days' and nutriti | FND-014, FND-015, ADM-132, ADM-137, ADM-138 | 5 | 6 |
<!-- TASK_TABLE:END -->
