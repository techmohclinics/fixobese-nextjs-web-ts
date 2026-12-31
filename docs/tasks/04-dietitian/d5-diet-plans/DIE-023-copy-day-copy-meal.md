# DIE-023 — Copy day / copy meal

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Feature |
| Priority | P2 |
| Initial status | BLOCKED (DIE-021) |
| Blocked by | DIE-021 |
| Depends on | DIE-021, DIE-022 |
| FRD reference | Dietitian.txt 8.6 |

**ERP guide v2 (2026-12-15)** — `portal.diet_plans.copy_day` and `copy_meal` exist (max 15 items a meal).

**Description** — "Copy day to…" (per-day mode only) and "Copy meal to…" (to other meals or days) with explicit targets and overwrite rules.

**Acceptance criteria**
- AC-1 Given "Same every day" is off, Then "Copy day to…" opens a dialog with the other six days as checkboxes (source day excluded); confirming copies all meals and items of the source day to ticked days, replacing their content.
- AC-2 Given "Same every day" is on, Then "Copy day to…" is hidden (single day).
- AC-3 Given "Copy meal to…", Then the dialog lists other meals (same day) and, in per-day mode, meals of other days grouped by day; confirming copies the meal's items to ticked targets.
- AC-4 Given target meals already contain items, Then the dialog states how many items will be replaced ("This will replace {count} existing items.") and requires confirmation; Replace is default (no append mode in the FRD - flagged).
- AC-5 Given copying would exceed 15 items in any meal, Then it cannot exceed (source already has at most 15, so replace keeps within limit); validated anyway.
- AC-6 Given nothing ticked, Then Copy is disabled.
- AC-7 Given copying, Then item values (quantity, measure, nutrition, note, order) are copied; slot time is not changed on the target.
- AC-8 Given the copy is applied, Then it is unsaved until Save draft and the totals/warnings update (DIE-022); Undo is not provided (leave page discards).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: N/A beyond screen scope
- [ ] Audit: via save
- [ ] Notifications: N/A
- [ ] API adapter: N/A (client operation; server validates on save)
- [ ] Accessibility: checkbox groups labelled, dialog focus trap
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PLAN_COPY_DAY_BUTTON | Copy day to… | Button |
| DIET_PLAN_COPY_MEAL_BUTTON | Copy meal to… | Button |
| DIET_PLAN_COPY_DAY_TITLE | Copy {day} to | Dialog title |
| DIET_PLAN_COPY_MEAL_TITLE | Copy {meal} to | Dialog title |
| DIET_PLAN_COPY_REPLACE_WARNING | This will replace {count} existing items. | Warning |
| DIET_PLAN_COPY_CONFIRM_BUTTON | Copy | Button |
| DIET_PLAN_COPY_NONE_SELECTED_HINT | Tick at least one target. | Helper |
| existing: COMMON_BUTTON_CANCEL, COMMON_BUTTON_CLOSE | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-023-01 | E2E | P0 | Per-day mode; Mon has 5 meals with items | Copy Mon to Tue, Wed | Tue and Wed equal Mon; others unchanged | AC-1 |
| TC-DIE-023-02 | Component | P1 | Same every day on | Render | No Copy day button | AC-2 |
| TC-DIE-023-03 | E2E | P0 | Lunch has 3 items | Copy Lunch to Dinner and Tuesday Lunch | Items copied; order and notes preserved | AC-3,7 |
| TC-DIE-023-04 | Component | P1 | Dinner has 2 items | Copy meal to Dinner | Warning "This will replace 2 existing items." then confirm | AC-4 |
| TC-DIE-023-05 | Unit | P1 | Source 15 items | Copy | Target 15; never above | AC-5 |
| TC-DIE-023-06 | Component | P2 | Nothing ticked | Inspect | Copy disabled | AC-6 |
| TC-DIE-023-07 | E2E | P1 | Slot times differ | Copy day | Target slot times unchanged | AC-7 |
| TC-DIE-023-08 | E2E | P1 | Copy then reload without save | Reload | Plan unchanged; after Save draft persists | AC-8 |
| TC-DIE-023-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24, step 3: copy and publish)
- Copy day to… and Copy meal to… built on the saved draft (the ERP copies the saved draft, so they are offered when the draft is shown, not while editing). Copy day replaces the ticked days and is offered only when Same every day is off; Copy meal adds the meal's foods after the foods already in each ticked meal (15 at most). Each copy is one ERP call with its own Idempotency-Key. Tests TC-DIE-023-20, 21, 30, 31. Not checked in a browser or against the real ERP.
