# END-014 — Drug prescription table rows and master-driven dropdowns

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | END-003, END-004, END-005, END-006 (master data); SHR-011 (dose-history read) |
| Depends on | END-013, END-023 |
| FRD reference | Endocrinologist.txt 6.2 |

**Progress (2026-12-15)** — Built: rows with Medication (active only, a used medicine shows "(already added)"), Dosage form, Strength (that medicine's own list, preselected when there is one), Dosage, Duration, When to take, Weekly day (for weekly dosages, from the start date until chosen), Instructions with a counter, Add and Remove (the last row cannot be removed), the Current line from the patient's ongoing medicine. Masters come from `GET /api/prescribe/masters` (ERP lists, inactive medications dropped). **Differences:** cards stack instead of a table; instruction limit is 200 in the form (the ERP input allows 500); dosage and duration lists are not searchable (native select); no retry per row (one load error with Try again). Tests: `src/components/prescribe/__tests__/prescribe-screen.test.tsx`, `src/lib/prescribing/calc.test.ts`, `src/lib/prescribing/prescribing-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — The child table titled 'Drug prescription'. Each row is one medicine with No., Medication, Dosage Form, Strength, Dosage, Duration, When to take (+ weekly day), Change (END-015), Instructions, and delete. A read-only 'Current:' line under each row shows the medicine's current dose step. All dropdowns are fed by the masters; only active records are offered.

**Scope** — In: row component, defaults from the medication, dependent dropdowns, weekly day, Instructions, Add Row/Delete Row, 'Current:' line, helper text. Out: change-type logic (END-015), dates (END-016), validation set (END-017).

**Acceptance criteria**
- AC-1 Given the table, Then it is titled 'Drug prescription' with columns No. (auto 1..n), Medication *, Dosage Form, Strength, Dosage *, Duration *, When to take *, Change *, Instructions and a delete ✕; the helper 'Lists come from Masters (Medications, Dosage forms, Prescription dosage, Prescription duration).' is shown; the form opens with one empty row.
- AC-2 Given Medication is chosen (for example Semaglutide), Then Dosage Form, Dosage, Duration and When to take are filled from that medication's defaults (Default dosage, Default duration, Default When to take, Dosage form) and remain editable; when a default is empty the field stays empty.
- AC-3 Given Strength, Then the dropdown lists only that medication's strengths (for example 0.25 mg, 0.5 mg, 1.0 mg); choosing a medication pre-selects its first strength, which the ERP names as the default (guide: `portal.masters.medications`, "the first is the default strength"; FRD 6.2 "fills ... Strength ... with that medication's defaults"), and the doctor can change it. Changed 2026-12-31: before this the portal pre-selected only when there was exactly one strength ( OD-new-13: FRD does not say whether Strength is mandatory — proposal: Change logic needs it, so Issue is blocked with 'Choose a strength for {medicine}.').
- AC-4 Given the dropdown sources, Then Medication lists only Active medications (inactive hidden), Dosage Form/Dosage/Duration list non-archived master records, each searchable; a medicine already used on another row is disabled with the hint 'Already added'.
- AC-5 Given When to take, Then options are After food, Before food, With food, Empty stomach, At bedtime, Any time (defaulting to the medication's Default When to take); it is mandatory.
- AC-6 Given a Dosage whose master has Weekly ticked, Then a second dropdown appears with 'Every Monday' ... 'Every Sunday' (mandatory); it defaults to the weekly day of the ongoing course of that medicine, otherwise the weekday of the Start date (END-016); changing Dosage to a non-weekly one hides and clears it; changing the Start date re-derives the default only while the user has not picked a day explicitly.
- AC-7 Given Instructions, Then it is optional free text, maximum 200 characters with a counter; 200 accepted, 201 blocked with an inline error.
- AC-8 Given '+ Add Row', Then a new empty row is appended and focused; given ✕, Then that row is removed and numbering updates; the last remaining row's ✕ is disabled (at least one row must remain).
- AC-9 Given a Medication with an ongoing course, Then under the row the read-only line reads 'Current: 1.0 mg · once a week · until 22 Oct 2026 — suggested change: Step-up' (suggestion from END-015, shown only when a Strength is chosen); given no ongoing course, Then 'No ongoing course of Semaglutide — this starts one.'
- AC-10 Given any master or dose-history request fails, Then the row shows a retry error and Issue stays disabled; no row is allowed to continue with partial data.
- AC-11 Given a medication is deactivated or a master record is archived while the page is open, Then the row keeps showing the selected value but is flagged invalid and the server rejects the issue (END-017).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (masters and dose history scoped)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (masters + current course)  [ ] Accessibility (row group labelling, error association, add/remove announcements)  [ ] Responsive (table collapses to stacked cards)  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_TABLE_TITLE | Drug prescription | Table title |
| ENDO_PRESCRIBE_TABLE_HELPER | Lists come from Masters (Medications, Dosage forms, Prescription dosage, Prescription duration). | Helper |
| ENDO_PRESCRIBE_COLUMN_NO | No. | Column |
| ENDO_PRESCRIBE_COLUMN_MEDICATION | Medication | Column |
| ENDO_PRESCRIBE_COLUMN_FORM | Dosage Form | Column |
| ENDO_PRESCRIBE_COLUMN_STRENGTH | Strength | Column |
| ENDO_PRESCRIBE_COLUMN_DOSAGE | Dosage | Column |
| ENDO_PRESCRIBE_COLUMN_DURATION | Duration | Column |
| ENDO_PRESCRIBE_COLUMN_WHEN | When to take | Column |
| ENDO_PRESCRIBE_COLUMN_CHANGE | Change | Column |
| ENDO_PRESCRIBE_COLUMN_INSTRUCTIONS | Instructions | Column |
| ENDO_PRESCRIBE_MEDICATION_PLACEHOLDER | Select medication | Placeholder (proposed) |
| ENDO_PRESCRIBE_STRENGTH_PLACEHOLDER | Select strength | Placeholder (proposed) |
| ENDO_PRESCRIBE_DOSAGE_PLACEHOLDER | Select dosage | Placeholder (proposed) |
| ENDO_PRESCRIBE_DURATION_PLACEHOLDER | Select duration | Placeholder (proposed) |
| ENDO_PRESCRIBE_WHEN_PLACEHOLDER | Select when to take | Placeholder (proposed) |
| ENDO_PRESCRIBE_INSTRUCTIONS_PLACEHOLDER | e.g. After meals, Same day each week | Placeholder |
| ENDO_PRESCRIBE_INSTRUCTIONS_COUNTER | {count} / 200 | Counter |
| ENDO_PRESCRIBE_INSTRUCTIONS_MAX_ERROR | Instructions can be at most 200 characters. | Error (proposed) |
| ENDO_PRESCRIBE_WEEKLY_DAY_LABEL | Weekly day | Second dropdown |
| ENDO_PRESCRIBE_WEEKDAY_MONDAY | Every Monday | Option |
| ENDO_PRESCRIBE_WEEKDAY_TUESDAY | Every Tuesday | Option |
| ENDO_PRESCRIBE_WEEKDAY_WEDNESDAY | Every Wednesday | Option |
| ENDO_PRESCRIBE_WEEKDAY_THURSDAY | Every Thursday | Option |
| ENDO_PRESCRIBE_WEEKDAY_FRIDAY | Every Friday | Option |
| ENDO_PRESCRIBE_WEEKDAY_SATURDAY | Every Saturday | Option |
| ENDO_PRESCRIBE_WEEKDAY_SUNDAY | Every Sunday | Option |
| ENDO_PRESCRIBE_ADD_ROW_BUTTON | Add Row | Button |
| ENDO_PRESCRIBE_REMOVE_ROW_ARIA | Remove row {number} | ✕ aria |
| ENDO_PRESCRIBE_MEDICATION_TAKEN_HINT | Already added | Disabled option hint (proposed) |
| ENDO_PRESCRIBE_CURRENT_LINE | Current: {dose} · {frequency} · until {date} | Current line |
| ENDO_PRESCRIBE_CURRENT_SUGGESTED | {current} — suggested change: {change} | Current line with suggestion |
| ENDO_PRESCRIBE_CURRENT_NONE | No ongoing course of {medicine} — this starts one. | Current line |
| ENDO_PRESCRIBE_STRENGTH_REQUIRED_ERROR | Choose a strength for {medicine}. | Error (proposed, OD-new-13) |
| ENDO_PRESCRIBE_WEEKLY_DAY_REQUIRED_ERROR | Choose the weekly day for {medicine}. | Error (proposed) |
| ENDO_PRESCRIBE_WHEN_REQUIRED_ERROR | Choose when to take {medicine}. | Error (proposed) |
| ENDO_PRESCRIBE_ROW_LOAD_ERROR | The lists for this row couldn't be loaded. Try again. | Row error (proposed) |
| existing | ENDO_MEDICATIONS_WHEN_* (When to take options), MEDICINE_* frequency formatter | Shared |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-014-01 | Component | P1 | Open form | Inspect | Title, 9 columns, helper, 1 row, asterisks on Medication, Dosage, Duration, When, Change | AC-1 |
| TC-END-014-02 | Component | P0 | Semaglutide: form Injection, dosage 'Once Weekly', duration '4 Week', When 'After food' | Choose Semaglutide | Four fields prefilled; editable; empty defaults stay empty | AC-2 |
| TC-END-014-03 | Component | P0 | Semaglutide strengths 0.25/0.5/1.0 mg; Vitamin D3 one strength | Choose each | Only own strengths listed; the first strength is preselected for both (Semaglutide 0.25 mg) | AC-3 |
| TC-END-014-04 | Component | P0 | Orlistat Inactive; row 1 Metformin | Open Medication on row 2 | Orlistat absent; Metformin disabled 'Already added' | AC-4 |
| TC-END-014-05 | Component | P1 | When dropdown | Open | Exactly 6 options; default follows medication | AC-5 |
| TC-END-014-06 | Component | P0 | Weekly dosage; ongoing weekly day Wednesday; Start date Fri 11 Dec 2026 | Choose weekly dosage | Weekly day 'Every Wednesday'; for no ongoing course default 'Every Friday'; switch to BID hides/clears | AC-6 |
| TC-END-014-07 | Unit | P1 | Instructions | 200 / 201 chars | Accept / error; counter 200 / 200 | AC-7 |
| TC-END-014-08 | Component | P0 | 1 row | Click ✕ ; Add Row twice, delete middle | ✕ disabled on single row; numbering 1,2 after delete; new row focused | AC-8 |
| TC-END-014-09 | Component | P0 | Ongoing Semaglutide 1.0 mg once a week until 22 Oct 2026; no Tirzepatide history | Choose Semaglutide then strength 2.0 mg (higher); choose Tirzepatide | 'Current: 1.0 mg · once a week · until 22 Oct 2026 — suggested change: Step-up' when higher strength; 'No ongoing course of Tirzepatide — this starts one.' otherwise | AC-9 |
| TC-END-014-10 | Component | P1 | Masters API 500 | Open row | Row error with retry; Issue disabled | AC-10 |
| TC-END-014-11 | API | P0 | Medication deactivated after selection | Issue | Server rejects; row flagged (see END-017) | AC-11 |
| TC-END-014-12 | A11y | P2 | Row | Keyboard through row | Labels/errors announced; delete has name | AC-8 |
| TC-END-014-LBL | Component | P1 | Labels | Label check | Pass | all |
