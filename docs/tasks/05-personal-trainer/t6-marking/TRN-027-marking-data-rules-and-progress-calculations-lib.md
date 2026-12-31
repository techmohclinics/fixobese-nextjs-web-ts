# TRN-027 — Marking data rules and progress calculations library

| Field | Value |
| ----- | ----- |
| Epic | T6 Marking |
| Portal | Personal trainer |
| Type | Task (pure library) |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | none |
| FRD reference | m1.txt 2.3, 7; Gym_Trainer.txt 2.2, 3, 4.2, 4.5, 6.1; DEVELOPMENT_PLAN 8, 13.3 |

**Description** — One TypeScript module (`src/lib/trainer/marking-rules.ts`) with pure functions and exhaustive unit tests, used by Today, My patients, workout page, Progress and marking so every screen agrees: exercise done, day progress, ring colour, plan status, week number, last-7-day adherence, plan completion, missed status, marking replacement and who-marked rules, clinic-date helpers.

**Scope** — In: functions listed below with a fixed clock injection. Out: UI, API.

**Functions and rules**
1. `isExerciseDone(marking)`: true when saved with at least one set ticked.
2. `dayProgress(exercises)`: done ÷ total trainer exercises × 100, rounded to nearest whole number (half up: 12.5 -> 13); personal exercises excluded; total 0 -> `null`.
3. `ringColour(percent)`: 0 grey, 1–99 yellow, 100 blue.
4. `activeMarking(markings)`: one marking per exercise per date; trainer's replaces patient's; patient version retained in history.
5. `exerciseStatus(date, today, marking)`: Done / Pending (today, unmarked) / Not done (past, unmarked); future not applicable.
6. `planStatus(plan, today, warningDays)`: Active, Ending soon (end date within warning period, inclusive), Finished (end date before today), No plan; Draft handled separately.
7. `weekOfPlan(plan, today)` -> "x of y".
8. `last7Days(planDays, markings, today)`: per-day state (done, partial, not done, rest) and percentage excluding rest days.
9. `planCompletion(plan, markings)`: per week and overall.
10. `isWithinBackdateWindow(date, today, n)`, `canUndo(marking, now, tz)`.
11. `clinicToday(now, tz)`.

**Acceptance criteria**
- AC-1 `dayProgress`: 0/4=0, 1/3=33, 2/3=67, 1/8=13 (12.5 rounds up), 3/8=38 (37.5), 4/4=100; 0 total -> null; personal exercises never counted.
- AC-2 `ringColour`: 0 -> grey; 1 -> yellow; 99 -> yellow; 100 -> blue.
- AC-3 One marking per exercise per date; replacing keeps history; applying patient-then-trainer and trainer-then-patient (patient cannot overwrite a trainer marking) yields trainer active.
- AC-4 `exerciseStatus` returns Pending only on today; Not done on past; never "missed" on today.
- AC-5 `planStatus` boundaries: end date = today -> Active (or Ending soon if within period); end date = yesterday -> Finished; end date = today + warning period -> Ending soon; today + period + 1 -> Active; plan period ending yesterday handled (DEVELOPMENT_PLAN 8).
- AC-6 `last7Days` excludes rest days from the denominator; 7 rest days -> null.
- AC-7 All functions are pure, accept injected clock and timezone, and have 100% branch coverage.
- AC-8 No user-visible text is produced by the library (keys only).

**Checklist**
- [ ] Dev
- [ ] Labels: N/A (no text; returns enums)
- [ ] Authorization: N/A
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: N/A
- [ ] Accessibility: N/A
- [ ] Responsive: N/A
- [ ] Tests written (unit-test-heavy, below)
- [ ] Docs: rules table in the module header

**UI labels** — none (library returns enums and numbers).

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-027-01 | Unit | P0 | Done counts 0..8 of totals 3, 4, 8 | `dayProgress` | 0/4=0; 1/3=33; 2/3=67; 1/8=13; 3/8=38; 4/4=100 | AC-1 |
| TC-TRN-027-02 | Unit | P0 | Total 0 | `dayProgress` | null | AC-1 |
| TC-TRN-027-03 | Unit | P0 | 3 trainer exercises (1 done), 2 personal done | `dayProgress` | 33 | AC-1 |
| TC-TRN-027-04 | Unit | P0 | Percents 0, 1, 50, 99, 100 | `ringColour` | grey, yellow, yellow, yellow, blue | AC-2 |
| TC-TRN-027-05 | Unit | P0 | Marking with 0 ticked sets / 1 ticked set | `isExerciseDone` | false / true | AC-1 |
| TC-TRN-027-06 | Unit | P0 | Patient entry then trainer entry same date | `activeMarking` | Trainer active; patient in history | AC-3 |
| TC-TRN-027-07 | Unit | P0 | Trainer entry then patient attempts | `activeMarking` | Trainer remains active | AC-3 |
| TC-TRN-027-08 | Unit | P0 | Unmarked today / yesterday | `exerciseStatus` | Pending / Not done | AC-4 |
| TC-TRN-027-09 | Unit | P0 | Plan 6 Oct–2 Nov; today 2 Nov, 3 Nov; period 7 | `planStatus` | Ending soon at 2 Nov (also at 26 Oct); Finished at 3 Nov; Active at 25 Oct | AC-5 |
| TC-TRN-027-10 | Unit | P1 | No plan; draft only | `planStatus` | No plan; draft flag separate | AC-5 |
| TC-TRN-027-11 | Unit | P1 | Week 1 start 6 Oct; 6 Oct, 12 Oct, 13 Oct, 2 Nov | `weekOfPlan` | 1 of 4, 1 of 4, 2 of 4, 4 of 4 | AC-5 |
| TC-TRN-027-12 | Unit | P0 | 5 planned days 6/10 done + 2 rest days; 7 rest days | `last7Days` | 60% with rest placeholders; null | AC-6 |
| TC-TRN-027-13 | Unit | P1 | Two-week plan 8/10 and 5/10 | `planCompletion` | 80, 50, overall 65 | AC-1 |
| TC-TRN-027-14 | Unit | P0 | N=2 today 8 Dec: 8, 7, 6, 5 Dec | `isWithinBackdateWindow` | T, T, T, F | AC-4 |
| TC-TRN-027-15 | Unit | P0 | Clinic Asia/Kolkata; 18:29:59Z and 18:30:00Z | `canUndo`, `clinicToday` | Same day / next day boundary correct | AC-7 |
| TC-TRN-027-16 | Unit | P1 | Static analysis | Search module for string literals shown to users | None | AC-8 |
| TC-TRN-027-17 | Unit | P1 | Coverage run | Run | 100% branches | AC-7 |

## Progress (2026-12-24)
- Built: `src/lib/trainer/marking-rules.ts` (pure, no clock, no text): `roundHalfUp`, `dayProgress` (personal and unscheduled rows left out; none gives null), `ringColour`, `exerciseStatus` (Pending today, Not done on a past day), `isWithinBackdateWindow`, `addDays`, the set checks (`repsValid`, `weightValid`, `durationValid`, `checkSet`, `hasTick`) and the tracking helpers. The marking screen uses them for its live summary and checks. Tests TC-TRN-027-01, 02, 04, TC-TRN-026-01, TC-TRN-023-20, 21.
- Not built here, because the ERP works them out and the screens show what it sends: `planStatus`, `weekOfPlan`, `last7Days`, `planCompletion` and `canUndo`. If the portal ever has to compute them itself they belong in this file. 100% branch coverage was not measured.
