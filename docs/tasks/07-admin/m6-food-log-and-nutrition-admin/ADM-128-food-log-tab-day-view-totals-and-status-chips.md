# ADM-128 — Food log tab: day view, totals and status chips

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are not in the guide; no endpoint name yet) |
| Depends on | SHR-002, SHR-011, DIE-008, FND-005, FND-013 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 9.3, 10, 10.1, 14 |

**ERP guide v2 (2026-12-15)** — `portal.food_log.day` and `portal.food_log.logged_days` exist (capability `food_log.view`); the Food log tab's day view can be built.

**Description** — Food log tab in patient details (Patients > patient > Food log; no sidebar entry) for holders of `food_log.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian). It mirrors the app's Today screen read-only. This task is the day header: a week strip (Mon to Sun) and date picker (default today) with a dot on days that have logs; totals 'Calories eaten / target', kcal left and %, and Protein, Carbs, Fat and Fibre 'eaten / target'; status chips per target: In progress (today), Met (90 to 110 % of target), Under (below 90 %), Over (above 110 %) for past days; a link 'Diet plan · set by <dietitian> on <date>' (panel in ADM-131). Rules (14): Kcal left = target - eaten (0 when over); % = eaten / target x 100 rounded; calories shown as 'Cal' on items and 'kcal' on totals (Open question 20: units to be confirmed by the BA, FRD section 16). The status bands here are the portal rule and are the same as the Dietitian portal's rules in DIE-008 (not the patient-app colour bands). Targets come from the dietitian's macro targets (read-only). No endpoint exists in the ERP guide: built against a typed adapter and stub.

**Scope** — In: tab, week strip, date picker, totals, status chips, empty/error, capability gating. Out: meal sections (ADM-129), week summary (ADM-130), diet plan (ADM-131), custom foods (ADM-132).

**Acceptance criteria**
- AC-1 Given a holder of `food_log.view`, When the Food log tab opens, Then it opens on today with a week strip (Mon to Sun), a date picker, a dot on days that have food logged and greyed-out future days that cannot be selected.
- AC-2 Given a day with 1,240 kcal eaten of a 1,800 kcal target, Then the totals show '1,240 / 1,800 kcal', kcal left 560 and 69 %; Protein, Carbs, Fat and Fibre each show 'eaten / target'.
- AC-3 Given eaten above target, Then kcal left shows 0 and the percentage still shows the real value (for example 112 %).
- AC-4 Given a past day, Then each target shows a chip: Met for 90 to 110 % inclusive, Under below 90 %, Over above 110 %; given today, Then every chip reads 'In progress'.
- AC-5 Given the patient has no targets set, Then totals show the eaten values with 'No target set' and no chip or percentage is drawn.
- AC-6 Given the Diet plan link, Then it shows 'Diet plan · set by <dietitian> on <date>' when a plan is published and opens ADM-131; otherwise 'No diet plan yet'.
- AC-7 Given a user without `food_log.view` or an out-of-scope patient, Then the tab is not shown / the server answers 403 and the page shows the generic not-found state.
- AC-8 Given the data cannot be loaded, Then an inline retry state is shown, not zeros.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_FOODLOG_TAB | Food log | Tab label (patient details tab set) |
| ADMIN_FOODLOG_DATE_ARIA | Select date | Date picker |
| ADMIN_FOODLOG_CALORIES_LABEL | Calories | Totals title |
| ADMIN_FOODLOG_CALORIES_VALUE | {eaten} / {target} kcal | Totals |
| ADMIN_FOODLOG_KCAL_LEFT_LABEL | {left} kcal left | Totals |
| ADMIN_FOODLOG_PERCENT_LABEL | {percent}% | Totals |
| ADMIN_FOODLOG_MACRO_VALUE | {eaten} / {target} g | Macro tile |
| ADMIN_FOODLOG_PROTEIN_LABEL | Protein | Macro tile |
| ADMIN_FOODLOG_CARBS_LABEL | Carbs | Macro tile |
| ADMIN_FOODLOG_FAT_LABEL | Fat | Macro tile |
| ADMIN_FOODLOG_FIBRE_LABEL | Fibre | Macro tile |
| ADMIN_FOODLOG_STATUS_IN_PROGRESS_CHIP | In progress | Chip |
| ADMIN_FOODLOG_STATUS_MET_CHIP | Met | Chip |
| ADMIN_FOODLOG_STATUS_UNDER_CHIP | Under | Chip |
| ADMIN_FOODLOG_STATUS_OVER_CHIP | Over | Chip |
| ADMIN_FOODLOG_NO_TARGET_LABEL | No target set | Totals |
| ADMIN_FOODLOG_PLAN_LINK | Diet plan · set by {dietitian} on {date} | Link |
| ADMIN_FOODLOG_NO_PLAN_LABEL | No diet plan yet | Link replacement |
| ADMIN_FOODLOG_LOAD_ERROR | The food log can't be loaded right now. | Inline error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-128-01 | Component | P1 | Stub with logs on 3 days | Open tab | Today selected; dots on 3 days; future greyed and not selectable | AC-1 |
| TC-ADM-128-02 | Unit | P0 | 1240/1800 | Compute totals | 69 %, left 560 | AC-2 |
| TC-ADM-128-03 | Unit | P0 | Eaten 2016 / target 1800 | Compute | Left 0; 112 % | AC-3 |
| TC-ADM-128-04 | Unit | P0 | Percent boundaries on a past day | 89.9, 90, 110, 110.1 % | Under, Met, Met, Over; today In progress | AC-4 |
| TC-ADM-128-05 | Component | P1 | No targets | Open tab | 'No target set'; no chip | AC-5 |
| TC-ADM-128-06 | Component | P1 | Plan published vs none | Open tab | Link text; or 'No diet plan yet' | AC-6 |
| TC-ADM-128-07 | Authz | P0 | User without food_log.view; other clinic | Open tab; call API | Tab hidden; 403; not-found | AC-7 |
| TC-ADM-128-08 | Component | P1 | Stub 500 | Open tab | Retry state, no zeros | AC-8 |
| TC-ADM-128-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Food log tab on Patient details for holders of `food_log.view` (appended to the role's tabs in the page). Route `GET /api/patients/<id>/food-log?date=` calls `food_log.day` and `food_log.logged_days` for that week (out of scope = 404, bad date = 400). The tab has a Mon-Sun week strip with previous/next week, a date picker (future days disabled, dot on days with food), totals (eaten / target kcal, kcal left, percent) and Protein/Carbs/Fat/Fibre tiles with the ERP's chips (In progress, Met, Under, Over), 'No target set' with no chip or percent when there are no targets, and a retry state on failure. The ERP works out all numbers; the portal only shows them. 'Today' is the browser's date (only used to grey out future days). Not done: the 'Diet plan · set by' link, which needs the diet plan (ADM-131). Not checked in a browser.

**Update (2026-12-16)** — The 'Diet plan · set by …' link (AC-6) is now done with ADM-131: it is the entry of the diet plan block, and 'No diet plan yet' shows when none is published.
