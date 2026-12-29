# DIE-020 — Days and meal sections

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | DIE-019, DIE-025 (meal slots read) |
| FRD reference | Dietitian.txt 8.3; m3.txt 1 (meal slots), 13 |

**ERP guide v2 (2026-12-15)** — `portal.diet_plans.plan` and `save_draft` carry the days and meals.

**Description** — The plan body structure: "Same every day" toggle (default on, one day used for Mon–Sun) or Mon–Sun tabs, and one section per Meal slot from the Super-admin Meal slots master in master order, each with an editable per-patient slot time and the "<planned> of <meal target> Cal" summary.

**Acceptance criteria**
- AC-1 Given a new plan, Then "Same every day" is on, one day editor is shown and applies to Mon–Sun.
- AC-2 Given the toggle is turned off, Then weekday tabs Mon, Tue, Wed, Thu, Fri, Sat, Sun appear; each day starts as a copy of the single day's content (no data loss), and edits are per day. Given it is turned on again while days differ, Then a confirmation "Use Monday's plan for every day? Other days will be replaced." appears; Confirm replaces, Cancel keeps days separate.
- AC-3 Given the Meal slots master (Super-admin), Then sections are shown in master order: Early morning, Breakfast, Mid morning, Lunch, Evening, Dinner, Bedtime; names, order, default times and share of daily calories come from the master (no hard-coded list). A slot added or reordered in the master appears accordingly after reload.
- AC-4 Given each section, Then it shows the slot time (default from the master, editable for this patient only; mandatory valid time) and "<planned> of <meal target> Cal" where meal target = daily calories x slot share, rounded to the nearest whole Cal (half up). Example: daily 1750, Breakfast share 15% -> 262.5 -> "263"; daily 1800, share 25% -> "450". Planned is the sum of the section's item calories rounded to whole Cal.
- AC-5 Given no saved targets, Then meal targets show "—" and the summary reads "<planned> Cal".
- AC-6 Given a per-patient slot time edit, Then the Meal slots master is not modified; the patient app shows the plan with that time.
- AC-7 Given an empty slot, Then it shows "No items yet." with the Add food button (DIE-021).
- AC-8 Given unsaved edits, Then switching tabs keeps edits; leaving the builder shows a discard prompt.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: patient scope and consult gate
- [ ] Audit: with save/publish (DIE-024)
- [ ] Notifications: N/A
- [ ] API adapter: meal slots read (DIE-025)
- [ ] Accessibility: tabs pattern, section headings, time field labelled
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PLAN_SAME_EVERY_DAY_LABEL | Same every day | Toggle |
| DIET_PLAN_SAME_EVERY_DAY_HELPER | One day is planned and used for Mon–Sun. | Helper |
| DIET_PLAN_DAY_MON_TAB | Mon | Tab |
| DIET_PLAN_DAY_TUE_TAB | Tue | Tab |
| DIET_PLAN_DAY_WED_TAB | Wed | Tab |
| DIET_PLAN_DAY_THU_TAB | Thu | Tab |
| DIET_PLAN_DAY_FRI_TAB | Fri | Tab |
| DIET_PLAN_DAY_SAT_TAB | Sat | Tab |
| DIET_PLAN_DAY_SUN_TAB | Sun | Tab |
| DIET_PLAN_DAYS_ARIA | Days of the week | Tablist aria |
| DIET_PLAN_MERGE_DAYS_TITLE | Use Monday's plan for every day? | Confirm title |
| DIET_PLAN_MERGE_DAYS_BODY | Other days will be replaced. | Confirm body |
| DIET_PLAN_MERGE_DAYS_BUTTON | Use for every day | Confirm button |
| DIET_PLAN_SLOT_TIME_LABEL | Time for {meal} | Time field aria/label |
| DIET_PLAN_SLOT_TIME_ERROR | Enter a valid time. | Validation |
| DIET_PLAN_MEAL_TARGET_VALUE | {planned} of {target} Cal | Section summary |
| DIET_PLAN_MEAL_PLANNED_ONLY_VALUE | {planned} Cal | Summary without target |
| DIET_PLAN_MEAL_EMPTY | No items yet. | Empty slot |
| DIET_PLAN_MEAL_SLOTS_LOAD_ERROR | Meal slots could not be loaded. | Error |
| DIET_PLAN_DISCARD_TITLE | Discard unsaved changes? | Confirm title |
| DIET_PLAN_DISCARD_BODY | Your changes to this diet plan have not been saved. | Confirm body |
| existing: DIET_TARGETS_DISCARD_BUTTON (DIE-013), COMMON_BUTTON_CANCEL | — | |

Meal names (Early morning, Breakfast, ...) come from the master data, not label keys.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-020-01 | Component | P0 | New plan | Render | Toggle on; one day editor | AC-1 |
| TC-DIE-020-02 | E2E | P0 | Day has 3 items | Toggle off; edit Tue; toggle on | Seven tabs, each with the 3 items; edit Tue persists; on re-enable the Monday confirmation appears; Cancel keeps; Confirm replaces Tue | AC-2 |
| TC-DIE-020-03 | Component | P0 | Master order as listed | Render | Seven sections in the order Early morning...Bedtime; master reorder reflected | AC-3 |
| TC-DIE-020-04 | Unit | P0 | Daily 1750 share 15%; 1800 share 25%; 1799 share 10% | Meal target | 263; 450; 180 (179.9) | AC-4 |
| TC-DIE-020-05 | Component | P1 | No targets | Render | "{n} Cal" only | AC-5 |
| TC-DIE-020-06 | API | P1 | Change Breakfast time to 07:30 for FXO-0042 | Save draft; fetch master | Plan 07:30; master default unchanged | AC-6 |
| TC-DIE-020-07 | Component | P2 | Empty slot | Render | "No items yet." and Add food | AC-7 |
| TC-DIE-020-08 | E2E | P1 | Edits on Wed | Switch tabs; leave page | Edits kept; discard prompt on leave | AC-8 |
| TC-DIE-020-09 | A11y | P2 | — | Keyboard tabs | Arrow keys switch day tabs; time fields labelled | AC-2 |
| TC-DIE-020-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24, step 1 of the diet plan work)
- Read-only body built: one section per meal slot in the ERP's order with its time and `planned of target Cal`, foods with their macros, No items yet. for an empty slot, the day total, and the over/under warning when a day is more than 10% from today's calorie target (exactly 10% gives none); one plan for every day, or Mon to Sun tabs. Not built yet: the Same every day toggle, editing slot times and the discard prompt (step 2). Tests TC-DIE-020-01 to 03. Not checked in a browser or against the real ERP.

## Progress (2026-12-24, step 2: the builder)
- Builder body built: Same every day toggle (off gives a copy for Mon to Sun; on again with different days asks "Use Monday's plan for every day?"), a section per meal slot with an editable time, planned of target Cal, No items yet, day total and the over/under warning, leave prompt (Cancel or Back with unsaved changes, and the browser's own prompt). With no plan yet the meal slots come from the patient's food log, which may leave out a slot hidden from Today (question 49 to the ERP). Tests TC-DIE-020-10 to 13, 20 to 23. Not checked in a browser or against the real ERP.

## Update (2026-12-29)
- A patient with no plan now gets the builder's meal rows from the ERP's own call `portal.diet_plans.meal_slots` (answer 49; `GET /api/diet-plan-slots`), not from the day's food log. Each row starts at the slot's `default_time`, and its target is its `calorie_share` percent of the patient's daily calorie target (none when the patient has no macro targets). The slots come in the ERP's display order. Tests TC-DIE-020-22, 24, 25, 26. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
