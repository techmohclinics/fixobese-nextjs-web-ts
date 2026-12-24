# DIE-008 — Diet tracking calculations library

| Field | Value |
| ----- | ----- |
| Epic | D2 Diet Tracking |
| Portal | Dietitian |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | none |
| FRD reference | Dietitian.txt 3.1-3.5, 7.4; m3.txt 13; DEVELOPMENT_PLAN 13.3 |

**Description** — Pure, framework-free TypeScript module `src/lib/diet-tracking/` used by the page, charts, patient details and tests. It contains no UI strings. These are the portal rules and must not reuse the patient-app colour bands (Completed 90-110% etc.).

**Functions (contract)**
- `periodWindow(today, tz, days)` -> ordered list of N dates ending yesterday.
- `effectiveTarget(targets[], date)` -> latest target with `effectiveFrom <= date`, else `null`.
- `dayStatus(calories|null, target|null)` -> `NO_LOG | ON_TARGET | OVER | UNKNOWN_TARGET` plus `inBand` flag.
- `summarise(days[])` -> daysLogged, avgCalories (logged days only), onTargetCount, overCount, photoLogs, avg protein/carbs/fat/fibre, loggingShare.
- `loggingStatus(daysLogged, N)` -> COMMITTED (>=0.8), PARTLY (>=0.5), NOT_LOGGING.
- `fromPlanRatio(planned, loggedFromPlan)` -> `{x, y} | null`.
- `macroCalories(p, c, f)` = 4p + 4c + 9f (used by DIE-014).

**Acceptance criteria**
- AC-1 Day status: calories > target x 1.10 -> OVER; calories within [target x 0.90, target x 1.10] -> ON_TARGET with `inBand=true`; below target x 0.90 -> ON_TARGET for the daily-log label (FRD 3.5) with `inBand=false` (On Target count uses `inBand`, OD-new-D1). No entries -> NO_LOG.
- AC-2 A day with entries whose total is 0 kcal still counts as logged.
- AC-3 Average over logged days only; rounding at display time only, half up (1520.5 -> 1521).
- AC-4 Logging status uses the unrounded share: 12/15 = 0.8 COMMITTED; 11/15 PARTLY; 15/30 = 0.5 PARTLY; 14/30 NOT_LOGGING; N=7: 6/7 COMMITTED, 5/7 PARTLY, 4/7 PARTLY, 3/7 NOT_LOGGING.
- AC-5 `fromPlanRatio(28, 18)` -> 18 / 28; no published plan -> null (shown "—"); 0 planned meals -> null.
- AC-6 `effectiveTarget` with saves 1 Dec (1800) and 4 Dec (1500): 3 Dec -> 1800; 4 Dec -> 1500; 30 Nov -> null. Two saves with the same effective date: the later `savedAt` wins.
- AC-7 `periodWindow` handles clinic timezone ahead/behind UTC, month and year rollover, leap day 29 Feb 2028, and uses calendar-day arithmetic (never subtracts 24h from timestamps).
- AC-8 Photo logs count only entries whose log method is photo (not plan, search, saved meal, custom) - confirm OD-new-D3.
- AC-9 100% branch coverage on the module.

**Checklist**
- [ ] Dev
- [ ] Labels: N/A, no UI text (screens own keys)
- [ ] Authorization: N/A, pure functions
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: N/A
- [ ] Accessibility: N/A
- [ ] Responsive: N/A
- [ ] Tests written (primary deliverable)
- [ ] Docs: rule table in module README

**UI labels** — none (library only).

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-008-01 | Unit | P0 | Target 1500 | dayStatus for 1650, 1651, 1350, 1349, null, 0-kcal entry | ON_TARGET inBand; OVER; ON_TARGET inBand; ON_TARGET not inBand; NO_LOG; ON_TARGET not inBand | AC-1,2 |
| TC-DIE-008-02 | Unit | P0 | Days [1500, null, 1700, 1400] target 1500 | summarise | daysLogged 3, avg 1533.33 (shows 1533), onTarget 2, over 1 | AC-3 |
| TC-DIE-008-03 | Unit | P0 | 1520.5 and 1520.49 | round | 1521; 1520 | AC-3 |
| TC-DIE-008-04 | Unit | P0 | Values in AC-4 | loggingStatus | As listed incl. 15/30 PARTLY, 14/30 NOT_LOGGING | AC-4 |
| TC-DIE-008-05 | Unit | P1 | (28,18), (0,0), no plan | fromPlanRatio | {18,28}; null; null | AC-5 |
| TC-DIE-008-06 | Unit | P0 | Saves as AC-6 | effectiveTarget | 1800, 1500, null; same-day tie -> later savedAt | AC-6 |
| TC-DIE-008-07 | Unit | P0 | today 2027-01-05 Asia/Kolkata; 2028-03-01; UTC instant 2026-12-08T20:00Z with tz Asia/Kolkata | periodWindow 15/7/30 | Contiguous, includes 29 Feb 2028, ends yesterday in clinic tz | AC-7 |
| TC-DIE-008-08 | Unit | P1 | Entries with methods photo, search, plan, custom | Count photos | Only photo counted | AC-8 |
| TC-DIE-008-09 | Unit | P1 | Coverage run | CI | 100% branches | AC-9 |
| TC-DIE-008-10 | Unit | P2 | macroCalories(90, 180, 50) | Calc | 360 + 720 + 450 = 1530 | AC-1 |

## Completed (2026-12-24)
- Not needed in the portal: the ERP now returns every count, average, target and verdict (`diet_tracking.summary` and `review`, guide v5). The portal only maps and displays them. Day-status wording (OD-new-D1) is therefore the ERP's: on target is 90% to 110% of that day's target, over is more than 10% above. Not checked in a browser or against the real ERP.
