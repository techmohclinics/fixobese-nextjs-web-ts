# ADM-131 — Food log tab: diet plan and targets panel (read-only)

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP nutrition tasks C15 to C22 and the Bon Happetee integration (DIE-025); no endpoint name yet |
| Depends on | ADM-128, DIE-015, DIE-016, DIE-024, DIE-025 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 11, 11.1, 11.2 |

**ERP guide v2 (2026-12-15)** — `portal.diet_plans.card`, `portal.diet_plans.plan` and `portal.nutrition.macro_targets` (all `food_log.view`) give the plan status and targets read-only.

**Description** — Opened from the 'Diet plan · set by <dietitian> on <date>' link: a read-only panel of the plan built by the dietitian (DIE-018..DIE-024 own the building). Shows Set by (dietitian and date), Status (Published with date and dietitian, or 'No diet plan yet'; earlier published versions listed with their dates), and Meals: one section per meal slot and weekday with the time (for example 8:00 AM) and the planned items, for example 'Poha with peanuts · 1 plate · 280 Cal'. Also the Daily targets (Calories kcal, Protein, Carbs, Fat, Fibre g) and Meal targets (daily calories x the slot's share, rounded; dietitian overrides shown with an 'Overridden' tag). Admin cannot edit anything here (capability `food_log.view` only; `macro_target.edit` and `diet_plan.edit` are the dietitian's). Food names, portions and nutrition come from the nutrition API.

**Scope** — In: panel, version list, weekday/meal sections, targets, read-only enforcement. Out: building and publishing the plan (DIE tasks).

**Acceptance criteria**
- AC-1 Given a published plan, Then the panel shows 'Set by <dietitian> · <date>', Status 'Published' with date and dietitian, and the weekday selector with the seven meals as sections each with its time.
- AC-2 Given a planned item, Then it reads '<food> · <quantity> <measure> · <cal> Cal' (for example 'Poha with peanuts · 1 plate · 280 Cal').
- AC-3 Given earlier published versions, Then they are listed newest first with their dates and can be selected to view (read-only).
- AC-4 Given no published plan, Then 'No diet plan yet' is shown.
- AC-5 Given daily targets of 1,800 kcal and a slot share of 18 %, Then the meal target shows 324 Cal (rounded to the nearest whole Cal); an overridden meal target shows the override with an 'Overridden' tag.
- AC-6 Given the panel, Then there are no edit, publish or target-setting controls for Admin and the server refuses writes from an admin token (403).
- AC-7 Given the user lacks `food_log.view` or the patient is out of scope, Then the server answers 403 and the generic not-found state is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_DIETPLAN_TITLE | Diet plan | Panel title |
| ADMIN_DIETPLAN_SET_BY_LABEL | Set by {dietitian} · {date} | Header |
| ADMIN_DIETPLAN_STATUS_PUBLISHED_BADGE | Published | Badge |
| ADMIN_DIETPLAN_VERSIONS_LABEL | Earlier versions | List heading |
| ADMIN_DIETPLAN_ITEM_LABEL | {food} · {quantity} {measure} · {cal} Cal | Item row |
| ADMIN_DIETPLAN_MEAL_TIME_LABEL | {meal} · {time} | Section heading |
| ADMIN_DIETPLAN_TARGETS_TITLE | Daily targets | Section |
| ADMIN_DIETPLAN_MEAL_TARGET_LABEL | {meal}: {cal} Cal | Meal target |
| ADMIN_DIETPLAN_OVERRIDDEN_BADGE | Overridden | Badge |
| ADMIN_DIETPLAN_READ_ONLY_NOTE | View only. The dietitian sets targets and plans. | Note (proposed) |
| existing: ADMIN_FOODLOG_NO_PLAN_LABEL | No diet plan yet | Empty |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-131-01 | Component | P1 | Stub published plan | Open panel | Header, status, 7 meals with times | AC-1 |
| TC-ADM-131-02 | Unit | P1 | Item | Render | Text matches the pattern | AC-2 |
| TC-ADM-131-03 | Component | P2 | Two versions | Open panel; select older | Listed newest first; older read-only | AC-3 |
| TC-ADM-131-04 | Component | P1 | No plan | Open panel | 'No diet plan yet' | AC-4 |
| TC-ADM-131-05 | Unit | P0 | 1800 and 18 %; override 300 | Compute meal targets | 324; 300 with Overridden | AC-5 |
| TC-ADM-131-06 | Authz | P0 | Admin token | Call plan/target save | 403; no controls rendered | AC-6 |
| TC-ADM-131-07 | Authz | P0 | No food_log.view; other clinic | Open panel | 403; not-found | AC-7 |
| TC-ADM-131-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Diet plan block on the Food log tab, from `diet_plans.plan` through `GET /api/patients/<id>/diet-plan` (read only: the route has no write handler; out of scope = 404). With a published plan it shows the link line 'Diet plan · set by <dietitian> on <date>' (this is also the link of ADM-128 AC-6); opening it shows Set by, Status (Published · version N), start date, Daily targets, the published versions (newest first, the live one marked), a weekday selector (or 'Every day' when the plan is the same every day) and one section per meal with its time (8:00 AM), the ERP's meal target and the items ('Poha with peanuts · 1 plate · 280 Cal'). Without one it says 'No diet plan yet'. Differences from the task: the ERP gives the meals of the newest published version only (`versions` lists older ones without meals), so earlier versions are listed but cannot be opened; the meal target comes from the ERP (day calories x slot share), and there is no 'Overridden' flag in the data, so the tag is not shown; a draft is the dietitian's work and is not shown. Not checked in a browser.
