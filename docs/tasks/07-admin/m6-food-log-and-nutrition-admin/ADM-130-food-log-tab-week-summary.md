# ADM-130 — Food log tab: week summary

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are not in the guide; no endpoint name yet) |
| Depends on | ADM-128, ADM-129, DIE-008 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 10.3 |

**ERP guide v2 (2026-12-15)** — `portal.food_log.week` returns the week summary.

**Description** — Week summary above or beside the day view: Days logged ('5 of 7 days'), Average calories and macros per logged day versus target, Meals over target (count of meals above their meal target) and Logged from the plan (planned meals logged from the diet plan / planned meals, for example '18 of 28 planned meals'). Calculated in the browser by the ADM-133 library from the week's stored entries, or taken from the server if the ERP delivers it. Week = Monday to Sunday containing the selected date. Open question 21: is 'planned meals' counted per slot-day with at least one planned item, and is a meal 'logged from the plan' when at least one planned item was logged?

**Scope** — In: four summary values, week selection, empty week, loading/error. Out: day view (ADM-128), custom foods (ADM-132).

**Acceptance criteria**
- AC-1 Given a week with food logged on 5 days, Then 'Days logged' shows '5 of 7 days'.
- AC-2 Given logged days with different totals, Then the average is the sum divided by the number of LOGGED days (not 7), shown against the daily target for calories, Protein, Carbs, Fat and Fibre.
- AC-3 Given meals whose eaten calories exceed their meal target, Then 'Meals over target' shows that count (a meal exactly at target is not over).
- AC-4 Given 18 planned meals logged from the plan of 28 planned meals, Then 'Logged from the plan' shows '18 of 28 planned meals'; given no published plan, Then it shows 'No diet plan yet'.
- AC-5 Given a week with no logs, Then 'Days logged' shows '0 of 7 days', averages show '-' (no division by zero) and no error appears.
- AC-6 Given the selected date changes to another week, Then the summary reloads for that week.
- AC-7 Given the user lacks `food_log.view` or the patient is out of scope, Then the server answers 403 and nothing is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_FOODLOG_WEEK_TITLE | Week summary | Section title |
| ADMIN_FOODLOG_WEEK_DAYS_LABEL | Days logged | Label |
| ADMIN_FOODLOG_WEEK_DAYS_VALUE | {logged} of 7 days | Value |
| ADMIN_FOODLOG_WEEK_AVERAGE_LABEL | Average per logged day | Label |
| ADMIN_FOODLOG_WEEK_AVERAGE_VALUE | {value} vs {target} | Value |
| ADMIN_FOODLOG_WEEK_OVER_LABEL | Meals over target | Label |
| ADMIN_FOODLOG_WEEK_PLAN_LABEL | Logged from the plan | Label |
| ADMIN_FOODLOG_WEEK_PLAN_VALUE | {logged} of {planned} planned meals | Value |
| ADMIN_FOODLOG_WEEK_NONE | - | No-data value |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-130-01 | Unit | P1 | Week with 5 logged days | Compute | '5 of 7 days' | AC-1 |
| TC-ADM-130-02 | Unit | P0 | Days with 1000, 2000 and 0 logged | Average | 1500 (two logged days) | AC-2 |
| TC-ADM-130-03 | Unit | P1 | Meal at target and above | Count over | Only strictly above counted | AC-3 |
| TC-ADM-130-04 | Unit | P1 | 18 of 28; no plan | Format | '18 of 28 planned meals'; 'No diet plan yet' | AC-4 |
| TC-ADM-130-05 | Unit | P0 | Empty week | Compute | '0 of 7 days'; '-'; no NaN | AC-5 |
| TC-ADM-130-06 | Component | P2 | Change date to next week | Pick date | Summary reloads | AC-6 |
| TC-ADM-130-07 | Authz | P0 | User without food_log.view | Call week endpoint | 403 | AC-7 |
| TC-ADM-130-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Week summary card above the day totals on the Food log tab, from `food_log.week` through `GET /api/patients/<id>/food-log/week?date=` (out of scope = 404, bad date = 400). The ERP works out the numbers (the task allowed this), so the portal only shows them: 'N of 7 days', calories and each macro averaged per logged day against the average target ('1,500 kcal vs 1,800 kcal'; just the average when there is no target), meals over target, and the ERP's 'N of M planned meals' text (or 'No diet plan yet' when it sends none). An empty week shows '0 of 7 days' and '-'. It reloads only when the shown week changes, and has its own error with Try again so a failure does not hide the day. Not checked in a browser.
