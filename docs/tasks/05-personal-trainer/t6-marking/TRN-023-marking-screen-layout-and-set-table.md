# TRN-023 — Marking screen layout and set table

| Field | Value |
| ----- | ----- |
| Epic | T6 Marking |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-002, TRN-027, TRN-030 |
| FRD reference | Gym_Trainer.txt 6, 6.1; m1.txt 4 |

**Description** — The responsive marking screen `/patients/{id}/mark?date=` opened from Today, My patients or the workout page. Lists today's trainer exercises first, then the patient's personal exercises. Each exercise expands to a set table.

**Scope** — In: layout for phone, tablet and laptop, exercise list, expand/collapse, set table fields and validation, "Extra" label, Add set, Done tick with green highlight, unsaved-change guard. Out: saving (TRN-024), undo (TRN-025), other dates (TRN-026).

**Acceptance criteria**
- AC-1 The screen opens for the selected patient and today's date; title shows patient name, date and progress "{done} / {total}"; trainer exercises appear first in plan order, then personal exercises under a "Personal exercises (set by patient)" heading.
- AC-2 Each exercise header shows name, body part, target and status (Not marked / Marked by You / Marked by Patient); tapping expands one exercise (others may stay open on laptop; on phone only one open).
- AC-3 Set table columns: Set (number; sets beyond the target labelled "Extra"), Reps (prefilled with target, editable, whole number 0–200), Weight (kg) (prefilled with target, editable, 0–300 with at most one decimal; shown only for weight exercises), Duration (prefilled with target; shown only for duration exercises; hours and minutes, minutes 0–59), Done tick box.
- AC-4 A ticked row is highlighted green; unticking removes the highlight.
- AC-5 "+ Add set" adds a row copying the previous set's values and labels it Extra when beyond target; maximum 10 sets, after which the button is disabled with "You can add at most 10 sets."; extra rows can be removed with an x.
- AC-6 Reps-only exercises show no Weight column; Duration exercises show one row with Duration only (no Add set).
- AC-7 Invalid values (reps 201, weight 300.1, weight 12.25, negative, blank) show inline errors and block save; the error for reps is "Enter reps from 0 to 200." and for weight "Enter a weight from 0 to 300 kg, one decimal place at most."
- AC-8 Personal exercises show "Set by patient" and use the patient's own targets; marking them does not affect the day progress.
- AC-9 Rest day or no trainer exercises: "No trainer exercises are planned for this day." with personal exercises still listed.
- AC-10 Layout: laptop two-column (list + sticky summary), tablet (768 px) single column with touch rows >= 48 px, phone (375 px) single column with sticky bottom action bar; inputs use numeric keyboards (`inputmode="decimal"` for weight, `numeric` for reps); no horizontal scroll; works in portrait and landscape.
- AC-11 Leaving with unsaved ticks asks for confirmation.
- AC-12 Opening for an out-of-scope patient or a future date shows the not-found / "Future dates can't be marked." state.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: scope on load
- [ ] Audit: N/A until save (TRN-024)
- [ ] Notifications: N/A
- [ ] API adapter: `getMarkingDay(patientId, date)`
- [ ] Accessibility: tick boxes with labels "Set 2 done", error association, focus management
- [ ] Responsive: phone, tablet, laptop verified
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_MARK_TITLE | Mark exercises | heading |
| TRAINER_MARK_SUBTITLE | {patient} · {date} | heading |
| TRAINER_MARK_PROGRESS | {done} / {total} | summary |
| TRAINER_MARK_TRAINER_SECTION | Trainer exercises | section |
| TRAINER_MARK_PERSONAL_SECTION | Personal exercises (set by patient) | section |
| TRAINER_MARK_STATUS_NOT_MARKED | Not marked | exercise status |
| TRAINER_MARK_STATUS_BY_YOU | Marked by you | exercise status |
| TRAINER_MARK_STATUS_BY_PATIENT | Marked by patient | exercise status |
| TRAINER_MARK_TARGET_LABEL | Target | label |
| TRAINER_MARK_COLUMN_SET | Set | column |
| TRAINER_MARK_COLUMN_REPS | Reps | column |
| TRAINER_MARK_COLUMN_WEIGHT | Weight (kg) | column |
| TRAINER_MARK_COLUMN_DURATION | Duration | column |
| TRAINER_MARK_COLUMN_DONE | Done | column |
| TRAINER_MARK_EXTRA_TAG | Extra | set label |
| TRAINER_MARK_ADD_SET_BUTTON | + Add set | button |
| TRAINER_MARK_MAX_SETS_HINT | You can add at most 10 sets. | hint |
| TRAINER_MARK_REMOVE_SET_ARIA | Remove set {n} | aria |
| TRAINER_MARK_DONE_ARIA | Set {n} done | checkbox aria |
| TRAINER_MARK_REPS_ERROR | Enter reps from 0 to 200. | error |
| TRAINER_MARK_WEIGHT_ERROR | Enter a weight from 0 to 300 kg, one decimal place at most. | error |
| TRAINER_MARK_DURATION_ERROR | Enter a duration from 0 to 5 hours with minutes from 0 to 59. | error |
| TRAINER_MARK_NOTE_FROM_TRAINER | Note from your trainer | label |
| TRAINER_MARK_NO_EXERCISES | No trainer exercises are planned for this day. | empty |
| TRAINER_MARK_FUTURE_ERROR | Future dates can't be marked. | error |
| TRAINER_MARK_LEAVE_CONFIRM | You have unsaved ticks. Leave without saving? | confirm |
| TRAINER_MARK_LOAD_ERROR | We couldn't load this day's exercises. | error |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-023-01 | E2E | P0 | Today 4 trainer + 2 personal exercises | Open from Today | Trainer 4 first in plan order, then personal 2 with label | AC-1 |
| TC-TRN-023-02 | Component | P1 | Phone 375 | Expand exercise A then B | A collapses; B open | AC-2 |
| TC-TRN-023-03 | Component | P0 | Squat 3x10 @ 20 kg | Expand | 3 rows prefilled reps 10 and weight 20 | AC-3 |
| TC-TRN-023-04 | Unit | P0 | Reps 0, 200, 201, -1, 7.5 | Validate | 0 and 200 pass; others fail "Enter reps from 0 to 200." | AC-3, AC-7 |
| TC-TRN-023-05 | Unit | P0 | Weight 0, 300, 300.1, 12.25, 12.5 | Validate | 0, 300, 12.5 pass; 300.1, 12.25 fail | AC-3, AC-7 |
| TC-TRN-023-06 | Component | P1 | Row tick | Tick set 2 | Row green; untick removes | AC-4 |
| TC-TRN-023-07 | Component | P0 | Squat 3 sets | Add set twice | Sets 4 and 5 labelled Extra, copy set 3 values | AC-5 |
| TC-TRN-023-08 | Unit | P0 | 9 sets / 10 sets | Add set | 10th allowed; 11th blocked with hint | AC-5 |
| TC-TRN-023-09 | Component | P1 | Reps-only, Duration exercises | Render | No Weight column; Duration single row, no Add set | AC-6 |
| TC-TRN-023-10 | Component | P1 | Personal exercise | Tick done, save later | Not counted in progress "x / y" | AC-8 |
| TC-TRN-023-11 | E2E | P1 | Rest day | Open | "No trainer exercises are planned for this day." | AC-9 |
| TC-TRN-023-12 | E2E | P0 | Viewport 375x667 portrait and 667x375 landscape | Mark a full exercise | No horizontal scroll; sticky bottom bar; numeric keyboard attributes | AC-10 |
| TC-TRN-023-13 | E2E | P0 | Viewport 768x1024 and 1024x768 | Mark a full exercise | Rows >= 48 px; single column; works with touch (pointer coarse emulation) | AC-10 |
| TC-TRN-023-14 | E2E | P1 | Laptop 1440x900 | Open | Two-column layout | AC-10 |
| TC-TRN-023-15 | E2E | P1 | Ticks made | Press back | Confirmation | AC-11 |
| TC-TRN-023-16 | Authz | P0 | Unassigned patient; future date | Open URLs | Not-found state; "Future dates can't be marked." | AC-12 |
| TC-TRN-023-17 | A11y | P1 | Screen reader, keyboard | Tab through set row | Tick labelled "Set 2 done"; errors linked | AC-3 |
| TC-TRN-023-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: the marking screen at `/patients/{id}/mark?date=` (Mark exercises on Today and on the patient page open it). Trainer exercises first, then the patient's own under "Personal exercises (set by patient)"; each row shows name, body part, target, status (Not marked / Not done / Marked by You / Marked by Patient) and expands one at a time; the set table is prefilled with the target and starts unticked; reps (numeric keyboard), weight (decimal keyboard, only for weight exercises), duration in hours and minutes (duration exercises); Done tick with a green row; "+ Add set" copies the last row, labels sets beyond the target "Extra", stops at 10 with the reason, and an extra row has a remove button; inline errors for reps and weight and duration with the card's wording; leaving with unsaved changes asks first (and the browser asks on close); a future date, an unknown patient and a failed load have their own states; a day with no trainer exercises says so and still lists personal ones; summary card with the date picker, "{done} / {total} trainer exercises" and the day's focus. Tests TC-TRN-023-01, 03, 05, 07, 09, 12 and TC-TRN-023-20, 21.
- Not built: the sticky bottom action bar on a phone (each exercise has its own buttons; the summary sits below the list on a phone) and one-open-at-a-time is used on every size; the two-column layout is at laptop width only. Not checked at 375 and 768 px, in a browser, or against the real ERP.
