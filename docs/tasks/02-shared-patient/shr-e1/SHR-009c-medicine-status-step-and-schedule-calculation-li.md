# SHR-009c — Medicine status, step and schedule calculation library (with unit tests)

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (pure library; consumed by SHR-008, SHR-009, SHR-009b and END Prescribe & Titrate "Current:" line) |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (rule confirmation OD-new-SHR-6 is non-blocking; defaults below are pinned by tests) |
| Depends on | SHR-013 (date helpers, clinic timezone) |
| FRD reference | Patient Medicines FRD (m5) §2, §4, §5; Endo §4.4, §4.11, §6.3, §6.5, §6.7, §9.4, §9.5 |

**Description.** One tested implementation of every medicine rule so the Prescriptions card, Summary, Schedule and Dose history can never disagree: step end dates, step length text, medicine status derivation (Ongoing / Finished / Stopped), current-step and future-step detection, ending-soon, slot assignment of dose times, weekly-medicine filtering, schedule for a date, next-dose text and change labels. Pure TypeScript, deterministic (the clock is injected), no React, no I/O.

**Scope**
- In: `computeStepEnd`, `stepLength`, `deriveMedicineStatus`, `stepState`, `isEndingSoon`, `slotForTime`, `buildScheduleForDate`, `nextDose`, `changeLabelKey`, `formatStepRange`, slot-heading builder, typed inputs (steps, stop events, dosage times, slots master, medication settings), 100% branch coverage target.
- Out: fetching, prescribing validation (END), PDF, patient-app colours.

**Rules pinned by this task** (source in brackets; items marked [D] are defaults pending OD-new-SHR-6)

1. Step end (inclusive last day) = start + duration - 1 day. Hour-based duration counts as one day (end = start). Months are calendar months: `addMonths(start, n)` with end-of-month clamping, then minus 1 day. [m5 §5 'Months are calendar months'; examples '01 – 28 Jul 2026 · 4 weeks', '26 Aug – 22 Sep 2026'; Endo §6.3] [D for inclusive and clamping]
2. Step length text: duration period Month -> 'N months'; otherwise whole weeks -> 'N weeks'; otherwise 'N days'. Hour -> '1 day'. [m5 §5] Singular forms '1 week', '1 day', '1 month' [D].
3. Status: **Stopped** when a Stop line exists whose stop date <= today. **Ongoing** when not stopped and the latest step's end >= today (a step starting in the future counts as ongoing). **Finished** otherwise. A Stop line with a future stop date leaves the medicine Ongoing until that date [D]. [m5 §5; Endo §4.4, §6.5]
4. Latest step = step with the greatest start date (Stop pseudo-lines excluded).
5. Step state vs today: `current` when start <= today <= end; `future` when start > today ('Starts DD MMM'); else `past`. Only the `current` step of an Ongoing medicine is highlighted; a Finished or Stopped medicine highlights none [D; Endo §6.7 says 'latest step is current'].
6. Ending soon: Ongoing medicine whose latest step end date is within `endingSoonDays` of today inclusive (`today <= end <= today + N`), shown with that end date. N comes from Medication settings (OD-new-SHR-5). [Endo §4.11]
7. Slot of a dose: each dose time (HH:MM from the Prescription dosage master) falls into the slot whose window contains it; windows can wrap midnight ('Night 20:00 – 04:59'). A medicine with three times shows in three slots. A time that matches no slot goes to 'Other times' (proposed) and logs a data diagnostic. [m5 §3.4, §5]
8. Schedule for date D: include a step when `start <= D <= end` and the medicine is not stopped on/before D; weekly dosages only when weekday(D) equals the step's weekly day; Stop lines produce no dose. Future and past dates are both supported. [Endo §4.11, m5 §3.4]
9. Slot headings: '<Slot> · <When to take> <meal>' for After/Before/With food (meal from the slot: breakfast, lunch, dinner), '<Slot> · Empty stomach' / 'At bedtime' / 'Any time' otherwise; the Medicines tab appends the window '(05:00 – 11:59)'. Groups are (slot, when-to-take); order = slot order from the Medicine slots master, then fixed when-to-take order. [m5 §3.4; Endo §4.11]
10. Next dose: first slot today whose start time is after `now` and which has >= 1 dose -> 'After dinner · Metformin' (first name by first-prescribed order, '+N more' for others in the same slot). After the last slot: tomorrow's first slot, shown as 'Tomorrow · After breakfast · Metformin' [D wording; m5 §2 'tomorrow after breakfast']. No ongoing medicine -> null (UI shows '—'). [m5 §2; Endo §4.11]
11. Change label by change type: Start -> 'Starting dose'; Step-up -> 'Dose increased'; Step-down -> 'Dose decreased'; Maintain -> 'Same dose'. [Endo §6.3]
12. Step range text: same month '01 – 28 Jul 2026'; different months same year '26 Aug – 22 Sep 2026'; different years '28 Dec 2026 – 24 Jan 2027'; one day '14 Nov 2026'. (The Prescriptions card uses the literal 'DD MMM – DD MMM YYYY' via its own formatter, SHR-008.)

**Acceptance criteria**
- AC-1 Given start 2026-07-01 and 4 Week, Then end = 2026-07-28 and length '4 weeks'; given 2026-08-26 and 4 Week, Then end = 2026-09-22.
- AC-2 Given start 2026-11-12 and 3 Day, Then end = 2026-11-14 and length '3 days'; given 14 Day, Then length '2 weeks'; given 10 Day, Then '10 days'; given 1 Hour or 24 Hour, Then end = start and length '1 day'.
- AC-3 Given Month durations, Then 2026-12-15 + 3 Month -> end 2027-03-14 ('3 months'); 2026-01-31 + 1 Month -> end 2026-02-27; 2028-01-31 + 1 Month (leap year) -> end 2028-02-28; 2026-03-01 + 12 Month -> 2027-02-28.
- AC-4 Given today 2026-12-08, Then latest step end 2026-12-08 -> Ongoing; 2026-12-07 -> Finished; a Stop dated 2026-12-01 -> Stopped; a Stop dated 2026-12-20 -> Ongoing; a lone step starting 2026-12-20 -> Ongoing.
- AC-5 Given steps A 2026-10-01..2026-10-28, B 2026-10-29..2026-11-25, C 2026-11-26..2026-12-23 and today 2026-12-08, Then C is `current` (highlighted), A and B `past`; given today 2026-11-10 and C starting 2026-11-26, Then B is current and C `future` ('Starts 26 Nov').
- AC-6 Given endingSoonDays = 7, Then a latest-step end of today+7 is ending soon, today+8 is not, today-1 is not (it is Finished), and a Stopped medicine is never ending soon.
- AC-7 Given slots Morning 05:00–11:59, Afternoon 12:00–16:59, Evening 17:00–19:59, Night 20:00–04:59 (fixture), Then 05:00 and 11:59 -> Morning, 12:00 -> Afternoon, 20:00 and 02:00 and 04:59 -> Night; a master with a gap (no slot for 18:00) puts the dose under 'Other times'.
- AC-8 Given Metformin 500 mg Twice daily (09:00, 21:00) with when 'After food', Then the schedule for a covered date has Morning 'After breakfast' and Night 'After dinner'; given a weekly Semaglutide step with weekly day Wednesday, Then it appears only on Wednesdays within the step range and not on other days or after the step end.
- AC-9 Given the date after a Stop date, Then no dose of that medicine appears; given a date before the first step, Then none appears.
- AC-10 Given now 2026-12-08 14:30 and doses Metformin 21:00 (Night), Then next dose = 'After dinner · Metformin'; with three medicines in Night -> 'After dinner · Metformin +2 more'; given now 22:00, Then tomorrow's first slot is returned ('Tomorrow · After breakfast · Metformin'); given no ongoing medicine, Then null.
- AC-11 Given the four change types, Then labels map exactly to 'Starting dose', 'Dose increased', 'Dose decreased', 'Same dose'.
- AC-12 Given the clinic timezone Asia/Kolkata and now = 2026-12-07T19:00:00Z (08 Dec 00:30 local), Then 'today' is 2026-12-08 for every function; the browser timezone has no effect.
- AC-13 Given invalid input (end before start, unknown period, negative number, duplicate step for same start), Then the function throws a typed `MedicineRuleError` that the UI maps to a generic error; no silent defaults.
- AC-14 Given Dose history inputs, Then `filterByStatus` returns All = every medicine; Ongoing = Ongoing only; Finished = Finished excluding Stopped; Stopped = Stopped only (portal Stopped chip; plan §13.1 #5).

**Checklist**
- [x] Dev  [x] Labels (keys returned by functions, text rendered by components)  [x] Authorization (N/A: pure)  [x] Audit (N/A)  [x] Notifications (N/A)  [x] API adapter (N/A; typed inputs match SHR-011 DTOs: to re-check when SHR-011 lands)  [x] Accessibility (N/A)  [x] Responsive (N/A)  [x] Tests written (table-driven, property test; branch coverage 87%, see notes)  [ ] Docs (rules table above kept in module README; shared with the backend owner as a cross-check fixture set: not yet shared)

**UI labels** (defined here; used by SHR-008, SHR-009, SHR-009b)

| Key | English value | Where used |
| --- | ------------- | ---------- |
| MEDICINE_STATUS_ONGOING_BADGE | Ongoing | Status badge (blue) |
| MEDICINE_STATUS_FINISHED_BADGE | Finished | Status badge (grey) |
| MEDICINE_STATUS_STOPPED_BADGE | Stopped | Status badge (red) |
| MEDICINE_CHANGE_START_LABEL | Starting dose | Change label |
| MEDICINE_CHANGE_STEP_UP_LABEL | Dose increased | Change label |
| MEDICINE_CHANGE_STEP_DOWN_LABEL | Dose decreased | Change label |
| MEDICINE_CHANGE_MAINTAIN_LABEL | Same dose | Change label |
| MEDICINE_STEP_LENGTH_WEEKS_LABEL | {n} weeks | Step length |
| MEDICINE_STEP_LENGTH_WEEK_ONE_LABEL (proposed) | 1 week | Step length |
| MEDICINE_STEP_LENGTH_DAYS_LABEL | {n} days | Step length |
| MEDICINE_STEP_LENGTH_DAY_ONE_LABEL (proposed) | 1 day | Step length |
| MEDICINE_STEP_LENGTH_MONTHS_LABEL | {n} months | Step length |
| MEDICINE_STEP_LENGTH_MONTH_ONE_LABEL (proposed) | 1 month | Step length |
| MEDICINE_STEP_RANGE_LABEL | {range} · {length} | Step row |
| MEDICINE_STEP_STARTS_LABEL | Starts {date} | Future step |
| MEDICINE_WHEN_AFTER_MEAL_LABEL | After {meal} | Slot heading |
| MEDICINE_WHEN_BEFORE_MEAL_LABEL | Before {meal} | Slot heading |
| MEDICINE_WHEN_WITH_MEAL_LABEL | With {meal} | Slot heading |
| MEDICINE_WHEN_AFTER_FOOD_LABEL | After food | When to take |
| MEDICINE_WHEN_BEFORE_FOOD_LABEL | Before food | When to take |
| MEDICINE_WHEN_WITH_FOOD_LABEL | With food | When to take |
| MEDICINE_WHEN_EMPTY_STOMACH_LABEL | Empty stomach | When to take |
| MEDICINE_WHEN_BEDTIME_LABEL | At bedtime | When to take |
| MEDICINE_WHEN_ANY_TIME_LABEL | Any time | When to take |
| MEDICINE_WEEKLY_DAY_LABEL | every {weekday} | Weekly day |
| MEDICINE_SLOT_HEADING_LABEL | {slot} · {when} | Slot heading |
| MEDICINE_SLOT_HEADING_WINDOW_LABEL | {heading} ({from} – {to}) | Schedule group heading |
| MEDICINE_SLOT_OTHER_LABEL (proposed) | Other times | Dose outside any slot |
| MEDICINE_NEXT_DOSE_LABEL | {slotHeading} · {medicine} | Next dose |
| MEDICINE_NEXT_DOSE_MORE_LABEL | {slotHeading} · {medicine} +{n} more | Next dose |
| MEDICINE_NEXT_DOSE_TOMORROW_LABEL (proposed) | Tomorrow · {slotHeading} · {medicine} | Next dose tomorrow |
| MEDICINE_ERROR_RULE (proposed) | Medicine data couldn't be read. | Mapped from MedicineRuleError |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-009c-01 | Unit | P0 | none | `computeStepEnd`/`stepLength` for 2026-07-01 4 Week; 2026-08-26 4 Week | 2026-07-28 / '4 weeks'; 2026-09-22 | AC-1 |
| TC-SHR-009c-02 | Unit | P0 | none | 2026-11-12 3 Day; 14 Day; 10 Day; 1 Hour; 24 Hour; 7 Day | 11-14 '3 days'; '2 weeks'; '10 days'; end=start '1 day'; '1 day'; '1 week' | AC-2 |
| TC-SHR-009c-03 | Unit | P0 | none | Month cases: 2026-12-15 +3; 2026-01-31 +1; 2028-01-31 +1; 2026-03-01 +12; 2026-12-31 +2 | 2027-03-14; 2026-02-27; 2028-02-28; 2027-02-28; 2027-02-27 | AC-3 |
| TC-SHR-009c-04 | Unit | P0 | today 2026-12-08 | Status for the 5 scenarios | Ongoing, Finished, Stopped, Ongoing, Ongoing | AC-4 |
| TC-SHR-009c-05 | Unit | P0 | steps A,B,C | `stepState` today 2026-12-08 and 2026-11-10 | C current; A,B past / B current, C future 'Starts 26 Nov' | AC-5 |
| TC-SHR-009c-06 | Unit | P0 | N=7 | `isEndingSoon` end = 12-15, 12-16, 12-07; stopped | true, false, false (Finished), false | AC-6 |
| TC-SHR-009c-07 | Unit | P0 | Fixture slots | `slotForTime` 05:00, 11:59, 12:00, 20:00, 02:00, 04:59, 18:00 with gap | Morning, Morning, Afternoon, Night, Night, Night, 'Other times' | AC-7 |
| TC-SHR-009c-08 | Unit | P0 | Metformin BID after food; Semaglutide weekly Wed (step 2026-12-02..2026-12-29) | Schedule for Wed 2026-12-09, Thu 2026-12-10, Wed 2026-12-30 | 09 Dec: Metformin Morning+Night, Semaglutide; 10 Dec: Metformin only; 30 Dec: neither Semaglutide (ended) | AC-8 |
| TC-SHR-009c-09 | Unit | P0 | Stop on 2026-12-10 | Schedule 2026-12-09, 2026-12-10, 2026-12-11; and a date before first step | Present, absent, absent; before first step empty | AC-9 |
| TC-SHR-009c-10 | Unit | P0 | Doses at 09:00/21:00; three medicines in Night | `nextDose` at 14:30, 22:00, 03:00; no ongoing | 'After dinner · Metformin' (+2 more variant); 'Tomorrow · After breakfast · Metformin'; 03:00 -> 'After breakfast · Metformin' (Morning start 05:00 > 03:00); null | AC-10 |
| TC-SHR-009c-11 | Unit | P1 | none | `changeLabelKey` x4 | Exact four labels | AC-11 |
| TC-SHR-009c-12 | Unit | P0 | Runner TZ America/Los_Angeles; clinic Asia/Kolkata | Now = 2026-12-07T19:00:00Z | today = 2026-12-08 in all functions | AC-12 |
| TC-SHR-009c-13 | Unit | P1 | none | End<start; period 'Year'; number -1; two steps same start | Each throws `MedicineRuleError`; none returns a default | AC-13 |
| TC-SHR-009c-14 | Unit | P1 | 4 medicines (Ongoing, Finished, Stopped, Ongoing) | `filterByStatus` x4 | All=4; Ongoing=2; Finished=1 (not the Stopped one); Stopped=1 | AC-14 |
| TC-SHR-009c-15 | Unit | P2 | random generated steps (property test, 1000 cases) | end>=start; weekly doses only on the weekly weekday; schedule never includes a dose outside [start,end] | Properties hold | AC-1, AC-8 |
| TC-SHR-009c-LBL | Unit | P1 | none | Label check | Keys exist in uiLabels.ts/ui-labels-en.json; no hard-coded strings in the library | all |

Status transition notes: clinical sign-off required (dose/status rules; share the fixture table in TC-SHR-009c-01..10 with the clinical owner and ERPNext team so patient app, backend and portal agree).

## Implementation notes (2026-12-10)

Module `src/lib/medicine/` (`types.ts`, `dates.ts`, `rules.ts`, `schedule.ts`, `index.ts`), pure TypeScript with the clock injected. Tests TC-SHR-009c-01..16 and -LBL in `src/lib/medicine/__tests__/medicine-rules.test.ts` (also run with `TZ=America/Los_Angeles`). Added `clinicDateIso` and `clinicTimeHm` to `src/lib/patient/datetime.ts` for "today" and "now" in the clinic zone.

- Dates are `YYYY-MM-DD` strings and times `HH:MM`; a weekly dosage uses `weeklyDay` 0 (Sunday) to 6. Inputs are `Medicine` (steps, optional `stopDate`, `order` = first-prescribed order), `MedicineStep`, `Slot`; these are the shapes SHR-011 must map the ERP data to.
- All 12 rules are implemented as pinned, including the [D] defaults (inclusive end date, calendar-month clamping, singular wording, a future Stop date keeps the medicine Ongoing, only the current step of an Ongoing medicine is highlighted).
- Added beyond the task: `stepRangeText` (range plus length), `stepStartsText`, `groupHeading` (with optional window), `whenText`, `weeklyDayText`, `STATUS_LABEL_KEY`, and the `onUnslotted` callback that reports a dose outside every slot (the caller logs the diagnostic).
- Extra labels: `MEDICINE_MEAL_*` (breakfast, lunch, dinner) and `COMMON_WEEKDAY_*` so no English is hard-coded.
- Branch coverage is 87% (lines 94%): the uncovered branches are defensive validation paths (invalid time or weekday inside slots, empty steps). The task's 100% target is not met yet.
- Open: the rules are defaults until OD-new-SHR-6 is confirmed; share the fixtures in TC-01..10 with the clinical owner and the ERP team, who must sign off dose and status rules.
