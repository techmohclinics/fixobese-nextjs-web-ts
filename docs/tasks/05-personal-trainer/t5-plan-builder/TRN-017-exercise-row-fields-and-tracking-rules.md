# TRN-017 — Exercise row fields and tracking rules

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-016 |
| FRD reference | Gym_Trainer.txt 5.3; m1.txt 3.3 |

**Description** — Each exercise row on a day: name and body part, tracking-dependent fields, note, reorder and delete. This task owns the validation functions (reused by TRN-013 and the library).

**Tracking rules**

| Tracking | Sets | Reps | Weight (kg) | Duration |
| -------- | ---- | ---- | ----------- | -------- |
| Sets × reps | mandatory 1–10 | mandatory 1–200 | not shown | not shown |
| Sets × reps + weight | mandatory 1–10 | mandatory 1–200 | shown, 0–300, one decimal | not shown |
| Reps only | not shown | mandatory 1–200 | not shown | not shown |
| Duration | not shown | not shown | not shown | mandatory, 1 minute to 5 hours |

**Scope** — In: row UI, validation functions, prefill from library default, note, drag reorder, keyboard reorder, delete with undo toast. Out: copying (TRN-018).

**Acceptance criteria**
- AC-1 Fields appear per the table; hidden fields are not stored.
- AC-2 Sets integer 1–10: 0 and 11 rejected with "Enter sets from 1 to 10."
- AC-3 Reps integer 1–200: 0 and 201 rejected with "Enter reps from 1 to 200."
- AC-4 Weight 0–300 with at most one decimal; 300.1, -0.5 and 12.25 rejected with "Enter a weight from 0 to 300 kg, one decimal place at most."; 0 and 300 and 12.5 accepted; comma decimal input is normalised.
- AC-5 Duration entered as Hours and Minutes; total 1 minute to 5 hours (0 h 0 min rejected; 5 h 0 min accepted; 5 h 1 min rejected; minutes 0–59 only); message "Enter a duration from 1 minute to 5 hours."
- AC-6 Note for the patient is optional, maximum 300 characters with counter; saved text is shown in the app as "Note from your trainer"; 301st character blocked.
- AC-7 New rows are pre-filled from the library default target and remain editable.
- AC-8 Rows are reordered by drag and drop; a keyboard alternative (Move up / Move down buttons, also Alt+Arrow) gives the same result and announces the new position; order is what the patient sees.
- AC-9 Delete icon removes the row; a toast "Exercise removed" with Undo for 5 seconds; deleting never changes past markings.
- AC-10 Changing an exercise's tracking is not possible in the row (comes from the library); if the library default later changes, existing plan rows keep their values.
- AC-11 Phone/tablet: fields stack; numeric keyboards; drag handle >= 44 px with the button alternative visible on touch.

**Checklist**
- [ ] Dev (pure validators in `trainer-plan-rules.ts`)
- [ ] Labels
- [ ] Authorization (plan scope)
- [ ] Audit: with TRN-019/020
- [ ] Notifications: N/A
- [ ] API adapter: server revalidates every rule
- [ ] Accessibility: drag with keyboard alternative, live region announcements
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_ROW_SETS_LABEL | Sets | field |
| TRAINER_ROW_REPS_LABEL | Reps | field |
| TRAINER_ROW_WEIGHT_LABEL | Weight (kg) | field |
| TRAINER_ROW_DURATION_LABEL | Duration | field group |
| TRAINER_ROW_HOURS_LABEL | Hours | field |
| TRAINER_ROW_MINUTES_LABEL | Minutes | field |
| TRAINER_ROW_NOTE_LABEL | Note for the patient | field |
| TRAINER_ROW_NOTE_PLACEHOLDER | Tempo 2-1-2 · rest 60 seconds between sets | placeholder |
| TRAINER_ROW_NOTE_HELPER | Shown in the app as "Note from your trainer". Optional. | helper |
| TRAINER_ROW_NOTE_COUNTER | {count}/300 | counter |
| TRAINER_ROW_SETS_ERROR | Enter sets from 1 to 10. | error |
| TRAINER_ROW_REPS_ERROR | Enter reps from 1 to 200. | error |
| TRAINER_ROW_WEIGHT_ERROR | Enter a weight from 0 to 300 kg, one decimal place at most. | error |
| TRAINER_ROW_DURATION_ERROR | Enter a duration from 1 minute to 5 hours. | error |
| TRAINER_ROW_MINUTES_ERROR | Minutes must be from 0 to 59. | error |
| TRAINER_ROW_NOTE_ERROR | Note can be at most 300 characters. | error |
| TRAINER_ROW_DELETE_ARIA | Remove {exercise} | icon aria |
| TRAINER_ROW_DELETE_TOAST | Exercise removed | toast |
| TRAINER_ROW_UNDO_BUTTON | Undo | toast action |
| TRAINER_ROW_DRAG_ARIA | Reorder {exercise} | handle aria |
| TRAINER_ROW_MOVE_UP | Move up | button |
| TRAINER_ROW_MOVE_DOWN | Move down | button |
| TRAINER_ROW_MOVED_ANNOUNCE | {exercise} moved to position {position} of {total} | live region |
| existing: TRAINER_TRACKING_*, TRAINER_TARGET_* (TRN-012) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-017-01 | Component | P0 | One exercise per tracking | Render rows | Fields exactly as table (e.g. Reps only shows only Reps) | AC-1 |
| TC-TRN-017-02 | Unit | P0 | Sets 0,1,10,11,2.5 | Validate | 1 and 10 pass; others fail with "Enter sets from 1 to 10." | AC-2 |
| TC-TRN-017-03 | Unit | P0 | Reps 0,1,200,201 | Validate | 1, 200 pass; 0, 201 fail | AC-3 |
| TC-TRN-017-04 | Unit | P0 | Weight 0, 300, 300.1, -0.5, 12.25, "12,5" | Validate | 0, 300, 12.5 pass; 300.1, -0.5, 12.25 fail | AC-4 |
| TC-TRN-017-05 | Unit | P0 | 0h0m, 0h1m, 5h0m, 5h1m, 1h60m | Validate | 0h1m and 5h0m pass; others fail | AC-5 |
| TC-TRN-017-06 | Unit | P1 | Note 300 / 301 chars | Validate | 300 ok; 301 blocked | AC-6 |
| TC-TRN-017-07 | Component | P1 | Library default 3 x 12 @ 10 kg | Add exercise | Fields prefilled; editable | AC-7 |
| TC-TRN-017-08 | E2E | P0 | 3 rows A,B,C | Drag C to top | Order C,A,B persisted after save and in Preview | AC-8 |
| TC-TRN-017-09 | A11y | P0 | Keyboard only | Focus B, Alt+ArrowUp or Move up | Order B,A,C; live message "B moved to position 1 of 3" | AC-8 |
| TC-TRN-017-10 | Component | P1 | Row | Delete then Undo within 5 s | Row restored; after 5 s Undo gone | AC-9 |
| TC-TRN-017-11 | API | P0 | Client bypass: sets 11 in payload | Save | Server rejects with field error | AC-2 |
| TC-TRN-017-12 | API | P1 | Library default changed after adding | Open plan | Row keeps original values | AC-10 |
| TC-TRN-017-13 | E2E | P1 | 375 / 768 viewports | Edit row, reorder by buttons | Numeric keyboard; handle >= 44 px | AC-11 |
| TC-TRN-017-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: rows with the fields the exercise's tracking uses (sets 1–10, reps 1–200, weight 0–300 with one decimal, duration up to 5 hours, note up to 300 with counter), prefilled from the library, inline errors, move up/down buttons and Alt+Arrow with a spoken position, remove with a 5-second Undo. Deviation: no drag and drop (buttons and keyboard instead). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
