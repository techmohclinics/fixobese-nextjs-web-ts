# ADM-133 — Food log calculation rules library (admin view)

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (pure logic and unit tests) |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (pure logic) |
| Depends on | none (reuses and extends the DIE-008 library if present) |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 10.1, 10.3, 11.2, 14 |

**Description** — Dependency-free module `foodLogRules` returning numbers and codes (no UI text), shared by ADM-128..ADM-131 and by tests: `kcalLeft(target, eaten)` = max(0, target - eaten); `percent(eaten, target)` = round(eaten / target x 100), guarded for target 0; `statusChip(percent, isToday)` = IN_PROGRESS for today, else MET (90 to 110 inclusive), UNDER (< 90), OVER (> 110); `mealTarget(dailyCalories, sharePercent, override?)` rounded to the nearest whole Cal; `sumItems` (calories rounded to whole Cal, grams to one decimal); `weekSummary` (days logged, averages over LOGGED days, meals over target as strictly above, plan coverage ratio). The portal bands are the ones in the FRD and DIE-008; they are not the patient-app colour bands. Items keep the values saved at logging time (no recalculation).

**Scope** — In: pure functions, rounding rules, guards, unit tests. Out: UI, persistence, API.

**Acceptance criteria**
- AC-1 Given target 1800 and eaten 1240, Then kcalLeft is 560 and percent is 69; given eaten 2016, Then kcalLeft is 0 and percent is 112; given target 0 or null, Then percent returns null and statusChip returns NO_TARGET.
- AC-2 Given a past day, Then statusChip returns MET for 90, 100, 110, UNDER for 89.9, OVER for 110.1; given today, Then IN_PROGRESS regardless of the percentage.
- AC-3 Given dailyCalories 1800 and share 18, Then mealTarget is 324; given 1799 and 18, Then 324 (323.82 rounds to 324); with an override value, Then the override wins.
- AC-4 Given items with calories 280.4 and 100.5 and grams 150.25, Then sums use whole-Cal rounding per the FRD (Open question 23: round each item then sum, or sum then round; proposed: round each item as stored) and grams to one decimal.
- AC-5 Given a week with logs on days with 1000, 2000 and 0 logged entries, Then the average is over logged days only; given no logged days, Then averages are null.
- AC-6 Given the same input and different TZ environments, Then results are identical (pure, no clock).

**Checklist** — [ ] Dev  [ ] Labels (none, returns codes)  [ ] Authorization (n/a)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (n/a)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs (rule table)

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-133-01 | Unit | P0 | Table | 1800/1240; 1800/2016; target 0/null | 560/69; 0/112; null/NO_TARGET | AC-1 |
| TC-ADM-133-02 | Unit | P0 | Boundary table | 89.9, 90, 100, 110, 110.1; today | UNDER, MET, MET, MET, OVER; IN_PROGRESS | AC-2 |
| TC-ADM-133-03 | Unit | P0 | Targets | 1800x18; 1799x18; override 300 | 324; 324; 300 | AC-3 |
| TC-ADM-133-04 | Unit | P1 | Rounding sample | Sum items | Per the decided rule; grams 1 decimal | AC-4 |
| TC-ADM-133-05 | Unit | P0 | Weekly sets | Days 1000/2000/none; empty week | 1500; null | AC-5 |
| TC-ADM-133-06 | Unit | P1 | TZ=UTC and Asia/Kolkata | Run all | Identical | AC-6 |
| TC-ADM-133-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Built `src/lib/food-log-rules.ts` (pure, no clock or time zone, returns numbers and codes only): `kcalLeft`, `percent`, `statusChip` (Met 90 to 110 inclusive, Under below, Over above, today In progress, no target NO_TARGET; it takes the unrounded percentage so 89.9 stays Under), `mealTarget` (rounded share, override wins), `sumItems` and `weekSummary`. Decisions taken: Open question 23 as proposed (each item's calories rounded to a whole Cal, then summed; grams and macros to one decimal); a day counts as 'logged' only with at least one entry; averages are over logged days only (calories whole, macros one decimal; null with no logged day); meals over target are strictly above; plan coverage is days with a plan out of the days given (null for an empty week), which is my reading of 'plan coverage ratio' and should be confirmed. The screens built earlier show the ERP's own numbers, so nothing is wired to the library yet; it is the shared reference for ADM-128 to ADM-131 and their tests.
