# END-016 — Start date and end-date calculation

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-6 (clinic timezone), OD-new-15 (end-date convention sign-off) |
| Depends on | END-013, END-023 |
| FRD reference | Endocrinologist.txt 6.3 |

**Progress (2026-12-15)** — Built: start date (default today in the clinic zone, min -7 days, max +60 days), required and range messages, per-line "Ends {date}" (start + duration - 1 day; weeks and days exact; months calendar; hours one day) and "This course has already ended." The task says 7 Feb 2027 for 8 Dec 2026; "60 days after today" is 6 Feb 2027, which is what the ERP and these tests use. Tests: `src/components/prescribe/__tests__/prescribe-screen.test.tsx`, `src/lib/prescribing/calc.test.ts`, `src/lib/prescribing/prescribing-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — The Start date input below the table (default today) and the per-line end-date calculation. Each line's end date derives from start date + Duration; months are calendar months; an hour-based duration counts as one day. The date range is today minus 7 days to today plus 60 days.

**Scope** — In: date input and picker, bounds, per-line end preview, helper text, error messages. Out: step persistence (END-019), pure math (shared with END-023).

**Acceptance criteria**
- AC-1 Given the form opens, Then Start date defaults to today in the clinic timezone and the helper reads "Each line's end date = start date + duration. The patient's Medicines and Dose history update when you issue."
- AC-2 Given today is 8 Dec 2026, Then the accepted range is 1 Dec 2026 through 7 Feb 2027 inclusive; 30 Nov 2026 and 8 Feb 2027 are rejected with 'Start date can be at most 7 days before or 60 days after today.'; both picker and typed input obey the range.
- AC-3 Given Start date is cleared, Then 'Choose a start date.' appears and Issue is blocked (mandatory).
- AC-4 Given each line with a Duration, Then a read-only 'Ends {date}' preview appears (proposed) using the convention: end = start + duration - 1 day inclusive; weeks and days are exact; months are calendar months (31 Jan + 1 Month gives exclusive 28 Feb 2026, last day 27 Feb 2026); an hour-based duration counts as one day, so the last day equals the start date.
- AC-5 Given the Start date changes, Then all previews recompute and the Weekly day default re-derives (unless the user chose one).
- AC-6 Given the clinic timezone differs from the browser timezone, Then 'today', the bounds and previews follow the clinic timezone, including across midnight and month/year ends.
- AC-7 Given a back-dated start (up to 7 days before today) with a short duration that already ended, Then the preview shows the past end date and a warning 'This course has already ended.' (proposed) but issuing is allowed (the step will be Finished).
- AC-8 Given the date value sent to the server, Then it is a date-only string (YYYY-MM-DD) with no time zone shift.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (n/a)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (clinic timezone from session)  [ ] Accessibility (date input label, errors)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_START_DATE_LABEL | Start Date | Field |
| ENDO_PRESCRIBE_START_DATE_HELPER | Each line's end date = start date + duration. The patient's Medicines and Dose history update when you issue. | Helper |
| ENDO_PRESCRIBE_START_DATE_REQUIRED_ERROR | Choose a start date. | Error (proposed) |
| ENDO_PRESCRIBE_START_DATE_RANGE_ERROR | Start date can be at most 7 days before or 60 days after today. | Error (proposed) |
| ENDO_PRESCRIBE_END_PREVIEW | Ends {date} | Per-line preview (proposed) |
| ENDO_PRESCRIBE_ALREADY_ENDED_WARNING | This course has already ended. | Warning (proposed) |
| ENDO_PRESCRIBE_START_DATE_ARIA | Open calendar | Picker button |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-016-01 | Component | P1 | Today 2026-12-08 | Open form | Start = 08 Dec 2026; helper text exact | AC-1 |
| TC-END-016-02 | Unit | P0 | Today 2026-12-08 | Validate 2026-11-30, 2026-12-01, 2027-02-07, 2027-02-08 | Error, ok, ok, error | AC-2 |
| TC-END-016-03 | Component | P0 | Start cleared | Issue | 'Choose a start date.' | AC-3 |
| TC-END-016-04 | Unit | P0 | Start 2026-07-01, '4 Week' | Compute | End 2026-07-28 | AC-4 |
| TC-END-016-05 | Unit | P0 | Start 2026-01-31, '1 Month' | Compute | End 2026-02-27 (convention) | AC-4 |
| TC-END-016-06 | Unit | P0 | Start 2026-12-15, '1 Month' | Compute | End 2027-01-14 | AC-4 |
| TC-END-016-07 | Unit | P1 | Start 2026-12-08, '1 Hour' and '12 Hour' | Compute | End 2026-12-08 (one day) | AC-4 |
| TC-END-016-08 | Component | P1 | Change start date | Edit | Previews and weekly default recompute; manual weekly day kept | AC-5 |
| TC-END-016-09 | Unit | P0 | Clinic Asia/Kolkata, browser UTC, 2026-12-31 20:00 UTC | Resolve today | 2027-01-01 (clinic) | AC-6 |
| TC-END-016-10 | Component | P2 | Start 2026-12-01 + '3 Day' | Preview | 'Ends 03 Dec 2026' and warning; Issue allowed | AC-7 |
| TC-END-016-11 | API | P1 | Issue with 2026-12-10 | Inspect payload | '2026-12-10' string, no time | AC-8 |
| TC-END-016-LBL | Component | P1 | Labels | Label check | Pass | all |
