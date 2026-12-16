# END-023 — Dose-step and status calculation correctness suite

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist (shared logic) |
| Type | Task (pure logic and unit tests) |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | Clinical sign-off on the date convention (OD-new-15) and edge decisions OD-new-17/19 before UAT; coding can start |
| Depends on | none |
| FRD reference | Endocrinologist.txt 6.3, 6.5, 4.4, 4.11; m5.txt 5; DEVELOPMENT_PLAN 8, 13.3 |

**Description** — A dependency-free TypeScript module (`doseEngine`) with unit tests used by the Prescribe form (previews, change suggestion), SHR-008/SHR-009 (status, labels, lengths), and as the oracle for contract tests against the server. It never calls an API and uses injected clinic-timezone "today".

**Scope** — In: `addDuration` / `endDate`, `stepLength`, `statusOf(medicineSteps, stops, today)`, `applyPrescriptionLine` (overlap, stop), `compareStrength`, `weeklyDayOf`, `stepLabel`, `slotHeading` inputs. Out: UI, persistence.

**Acceptance criteria**
- AC-1 Given a Start and a Duration, Then end = start + duration - 1 day inclusive; weeks and days exact; months calendar-based with end-of-month clamping; hour-based = one day (OD-new-15).
- AC-2 Given the FRD/mobile examples, Then 01 Jul 2026 + 4 weeks = 28 Jul 2026 and 26 Aug 2026 + 4 weeks = 22 Sep 2026.
- AC-3 Given a new line, Then an ongoing step that overlaps ends the day before the new start; a Stop ends the previous step the day before and marks the course Stopped on the start date.
- AC-4 Given status rules, Then Ongoing = latest step ends today or later and not stopped; Finished = latest step ended or stopped-and-superseded per m5; Stopped = a Stop event exists (shown red, 'Stopped on <date>'); a medicine whose only step starts in the future is Ongoing and that step is labelled 'Starts DD MMM'.
- AC-5 Given step length text, Then whole weeks show 'N weeks' (7 days -> '1 week'), other day counts 'N days', months 'N months' ('1 month').
- AC-6 Given labels, Then Start -> 'Starting dose', Step-up -> 'Dose increased', Step-down -> 'Dose decreased', Maintain -> 'Same dose'.
- AC-7 Given weekly day default, Then ongoing weekly day wins, otherwise the weekday of the start date (Wed 9 Dec 2026 -> 'Every Wednesday').
- AC-8 Given 10,000 randomised sequences of prescriptions per medicine, Then invariants hold: steps never overlap, at most one step covers any date, a Stopped medicine has no step covering or after the stop date, statuses are deterministic for a given `today`.
- AC-9 Given the module, Then it has no Date.now()/timezone dependence (clock injected), 100% branch coverage on date arithmetic, and is shared by the server-contract oracle tests.

**Checklist** — [ ] Dev (module)  [ ] Labels (step labels reuse MEDICINE_* keys; no strings in the module — returns codes)  [ ] Authorization (n/a)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (n/a)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs (rule table)

**UI labels** — none introduced (the module returns codes; labels are resolved by consumers: existing MEDICINE_* keys).

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-023-01 | Unit | P0 | Table of start + duration | 2026-07-01 + 4 Week; 2026-08-26 + 4 Week; 2026-12-08 + 1 Week; 2026-12-30 + 3 Day | 2026-07-28; 2026-09-22; 2026-12-14; 2027-01-01 | AC-1, AC-2 |
| TC-END-023-02 | Unit | P0 | Month rollover | 2026-12-15 + 1 Month; 2026-12-15 + 3 Month; 2026-11-30 + 1 Month | 2027-01-14; 2027-03-14; 2026-12-29 | AC-1 |
| TC-END-023-03 | Unit | P0 | Clamping and leap | 2026-01-31 + 1 Month; 2028-01-29 + 1 Month; 2027-01-29 + 1 Month; 2028-02-29 + 12 Month | 2026-02-27; 2028-02-28; 2027-02-27; 2029-02-27 | AC-1 |
| TC-END-023-04 | Unit | P0 | Leap day days | 2028-02-28 + 1 / 2 / 3 Day | 2028-02-28 / 2028-02-29 / 2028-03-01 | AC-1 |
| TC-END-023-05 | Unit | P0 | Hours | 2026-12-08 + 1 Hour, + 12 Hour, + 48 Hour | End 2026-12-08 for all (one day) | AC-1 |
| TC-END-023-06 | Unit | P0 | Existing 2026-10-01..2026-10-22 1.0 mg; new start 2026-10-15 | Apply Step-up | Old step ends 2026-10-14; new step 2026-10-15.. | AC-3 |
| TC-END-023-07 | Unit | P0 | Same, Stop start 2026-10-15 | Apply Stop | Old ends 2026-10-14; stoppedOn 2026-10-15; status Stopped; no new step | AC-3, AC-4 |
| TC-END-023-08 | Unit | P0 | Non-overlap: existing ends 2026-10-22, new start 2026-10-23 | Apply Maintain | Old step unchanged (22 Oct) | AC-3 |
| TC-END-023-09 | Unit | P0 | today 2026-12-08 | Latest step ends 2026-12-08 / 2026-12-07 | Ongoing / Finished | AC-4 |
| TC-END-023-10 | Unit | P0 | Stopped 2026-12-01 though last step end 2026-12-20 | Status | Stopped (not Ongoing) | AC-4 |
| TC-END-023-11 | Unit | P0 | Only step 2026-12-20..2027-01-16 | Status/label on 2026-12-08 | Ongoing; 'Starts 20 Dec' | AC-4 |
| TC-END-023-12 | Unit | P1 | Lengths | 28 days; 7 days; 3 days; 10 days; 1 Month; 3 Month | '4 weeks'; '1 week'; '3 days'; '10 days'; '1 month'; '3 months' | AC-5 |
| TC-END-023-13 | Unit | P1 | Change types | Map all five | Starting dose / Dose increased / Dose decreased / Same dose / (Stop -> stopped) | AC-6 |
| TC-END-023-14 | Unit | P1 | Weekly day | Start Wed 2026-12-09 no ongoing; ongoing Friday | 'Every Wednesday'; 'Every Friday' | AC-7 |
| TC-END-023-15 | Unit | P0 | Property test | 10,000 random sequences with seeded RNG | Invariants (no overlap, single covering step, no step after stop) hold | AC-8 |
| TC-END-023-16 | Unit | P1 | Clock injection | Run with TZ=UTC and TZ=Asia/Kolkata at 2026-12-31T20:00Z | Same results given clinic date | AC-9 |
| TC-END-023-17 | Unit | P0 | Back-dated start 2026-12-01 + 3 Day, today 2026-12-08 | Status | Finished immediately | AC-4 |
| TC-END-023-18 | Unit | P1 | Edge OD-new-19: Stop on day current step started | Apply | Documented pending behaviour (rejected until agreed) | AC-3 |
| TC-END-023-LBL | Unit | P2 | Module source | Lint rule for user-visible string literals | Module has no user-visible strings (returns codes); label check passes trivially | none (N/A, no labels) |

**Progress notes (2026-12-16)** — Most of the engine already existed in `src/lib/medicine` (step end, length, status, labels, schedule) and `src/lib/prescribing/calc.ts` (strength comparison, change suggestion). Added what was missing: `applyPrescriptionLine` (an overlapping step ends the day before; a Stop ends it the day before and marks the course Stopped; earlier steps untouched; a stopped course or a start on or before an existing step is refused) and `weeklyDayOf`, exported from `@/lib/medicine`, and `dose-engine.test.ts` with TC-END-023-01 to 18 including 10,000 seeded random sequences (no overlap, at most one step on any date, nothing after a stop) and the time-zone check. OD-new-19 (a Stop on the day the current step started) is refused until the clinic decides. The weekly text reads 'every Wednesday' (lower case, as used inside a sentence by the existing label), not 'Every Wednesday'. Clinical sign-off on OD-new-15, 17 and 19 is still needed before UAT.
