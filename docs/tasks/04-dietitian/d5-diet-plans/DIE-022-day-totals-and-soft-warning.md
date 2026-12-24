# DIE-022 — Day totals and soft warning

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | DIE-021, DIE-008 |
| FRD reference | Dietitian.txt 8.5, 8.4 (published day needs an item) |

**Description** — Day totals panel (planned calories, protein, carbs, fat, fibre against the daily targets), the non-blocking calorie warning and the "each published day has at least one item" rule used by publish.

**Acceptance criteria**
- AC-1 Given a day, Then totals show planned Calories, Protein, Carbs, Fat and Fibre against the saved daily targets, for example "Calories 1,760 / 1,800 kcal", "Protein 88 / 90 g".
- AC-2 Given planned calories differ from the calorie target by more than 10%, Then a soft warning is shown: "This day is 181 kcal over the target." or "This day is 181 kcal under the target." (n = absolute difference, whole kcal); it never blocks save or publish. Boundary with target 1800: 1980 no warning; 1981 "181 kcal over"; 1620 no warning; 1619 "181 kcal under".
- AC-3 Given no targets, Then totals show planned values only and no warning.
- AC-4 Given an empty day, Then totals are 0 and the warning shows "This day is 1800 kcal under the target." (empty day is under); publish rules from AC-5 still apply.
- AC-5 Given publish readiness, Then each day in the plan must have at least one item (with "Same every day" on: the single day; with it off: all seven days). The message "Every day needs at least one food item before publishing." is shown and days missing items are marked in the tabs (open question OD-new-D8: confirm whether all seven days must be filled in per-day mode - default yes).
- AC-6 Given totals, Then they update live as items change and equal the sum of saved item values (no recalculation from the API).
- AC-7 Given per-day mode, Then each tab shows its own totals and warning.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: N/A beyond screen scope
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: N/A (client-side sum; publish rule also enforced server-side in DIE-024)
- [ ] Accessibility: warning role=status, tab markers have text
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PLAN_TOTALS_TITLE | Day totals | Card title |
| DIET_PLAN_TOTALS_VALUE | {planned} / {target} {unit} | Row value |
| DIET_PLAN_TOTALS_PLANNED_ONLY_VALUE | {planned} {unit} | Row value without target |
| DIET_PLAN_WARNING_OVER | This day is {kcal} kcal over the target. | Soft warning |
| DIET_PLAN_WARNING_UNDER | This day is {kcal} kcal under the target. | Soft warning |
| DIET_PLAN_DAY_EMPTY_ERROR | Every day needs at least one food item before publishing. | Publish rule |
| DIET_PLAN_DAY_EMPTY_BADGE | No items | Tab marker |
| existing: DIET_TARGETS_UNIT_KCAL, DIET_TARGETS_UNIT_G, DIET_TARGETS_*_LABEL | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-022-01 | Component | P0 | Targets 1800/90/220/60/28; items sum 1760/88/... | Render | Totals "1,760 / 1,800 kcal", "88 / 90 g" ... | AC-1 |
| TC-DIE-022-02 | Unit | P0 | Target 1800 | Planned 1980, 1981, 1620, 1619 | None; "181 kcal over"; none; "181 kcal under" | AC-2 |
| TC-DIE-022-03 | E2E | P0 | Warning showing | Save draft and publish | Both succeed (warning non-blocking) | AC-2 |
| TC-DIE-022-04 | Component | P1 | No targets | Render | Planned only, no warning | AC-3 |
| TC-DIE-022-05 | Component | P1 | Empty day | Render | Zeros; "under" warning | AC-4 |
| TC-DIE-022-06 | E2E | P0 | Per-day mode, Sat empty | Publish | Blocked with message; Sat marked "No items" | AC-5 |
| TC-DIE-022-07 | Unit | P1 | Items 2 x 130.4 and 1 x 99.6 | Sum | Equals sum of saved values | AC-6 |
| TC-DIE-022-08 | Component | P2 | Per-day mode | Switch tab | Own totals per day | AC-7 |
| TC-DIE-022-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24, step 2: the builder)
- Totals built with DIE-020: each meal's planned Cal against its target, the day's calories and macros, and the 10% warning, all updating as foods change. The ERP works the same totals out again on save. Not checked in a browser or against the real ERP.
