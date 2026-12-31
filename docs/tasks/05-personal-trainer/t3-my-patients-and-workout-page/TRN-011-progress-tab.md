# TRN-011 — Progress tab

| Field | Value |
| ----- | ----- |
| Epic | T3 My Patients and workout page |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-007, TRN-027, FND-005 (charts) |
| FRD reference | Gym_Trainer.txt 4.5 |

**Description** — Week grid, plan completion and weight progress line.

**Scope** — In: grid, completion per week and overall (trainer exercises only), weight line chart per exercise with tracking "Sets × reps + weight". Out: personal exercise statistics.

**Acceptance criteria**
- AC-1 Grid rows are the week's exercises; columns Monday to Sunday; a tick for done, a dash for not done, "Rest" for rest days; a future day shows blank; a week selector moves between weeks.
- AC-2 Completion is shown per week and overall as a percentage with "{done} of {total} exercises", computed per TRN-027 (done ÷ total trainer exercises x 100, rounded; personal excluded; rest days excluded).
- AC-3 For each "Sets × reps + weight" exercise a line chart shows the highest weight done in each session (date on x axis, kg on y axis), one point per session day; the highest weight is the maximum weight among ticked sets.
- AC-4 Exercises with other tracking types have no weight chart; a weight exercise with no session shows "No sessions yet."
- AC-5 Chart has a text/table alternative and tooltips with date and kg; weight shows one decimal.
- AC-6 A patient with no plan shows "No progress to show yet."
- AC-7 Phone/tablet: the grid scrolls horizontally inside its own container with a sticky exercise column; the chart resizes.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization (scope)
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter (`getProgress`)
- [ ] Accessibility (chart table alternative)
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_PROGRESS_GRID_TITLE | Week grid | section |
| TRAINER_PROGRESS_REST | Rest | cell |
| TRAINER_PROGRESS_DONE_ARIA | Done | tick alt |
| TRAINER_PROGRESS_NOT_DONE_ARIA | Not done | dash alt |
| TRAINER_PROGRESS_DAY_COLUMN | {day} | column |
| TRAINER_PROGRESS_EXERCISE_COLUMN | Exercise | column |
| TRAINER_PROGRESS_COMPLETION_TITLE | Plan completion | section |
| TRAINER_PROGRESS_WEEK_COMPLETION | Week {week}: {percent}% ({done} of {total} exercises) | row |
| TRAINER_PROGRESS_OVERALL_COMPLETION | Overall: {percent}% ({done} of {total} exercises) | row |
| TRAINER_PROGRESS_WEIGHT_TITLE | Weight progress | section |
| TRAINER_PROGRESS_WEIGHT_Y_AXIS | Highest weight (kg) | axis |
| TRAINER_PROGRESS_WEIGHT_TOOLTIP | {date}: {weight} kg | tooltip |
| TRAINER_PROGRESS_WEIGHT_EMPTY | No sessions yet. | empty |
| TRAINER_PROGRESS_EMPTY | No progress to show yet. | empty |
| TRAINER_PROGRESS_WEEK_SELECT_LABEL | Week | selector |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-011-01 | Component | P0 | Mon done, Tue not done, Wed rest, Thu future | Render | Tick, dash, "Rest", blank | AC-1 |
| TC-TRN-011-02 | Unit | P0 | Week 1: 8 of 10 done; week 2: 5 of 10 | Completion | W1 80%, W2 50%, overall 65% | AC-2 |
| TC-TRN-011-03 | Unit | P1 | 1 of 3 done; 2 of 3 done | Round | 33; 67 | AC-2 |
| TC-TRN-011-04 | Unit | P1 | Session A sets 40 kg and 42.5 kg; session B sets 40 and 45 | Series | Points 42.5 (A), 45 (B) | AC-3 |
| TC-TRN-011-05 | Component | P1 | Duration exercise | Render | No chart | AC-4 |
| TC-TRN-011-06 | Component | P2 | Weight exercise, no sessions | Render | "No sessions yet." | AC-4 |
| TC-TRN-011-07 | A11y | P2 | Screen reader | Inspect chart | Data table alternative lists dates and kg | AC-5 |
| TC-TRN-011-08 | Component | P1 | No plan | Render | "No progress to show yet." | AC-6 |
| TC-TRN-011-09 | E2E | P1 | 375 / 768 | Open | Inner scroll, sticky first column, no page overflow | AC-7 |
| TC-TRN-011-10 | Authz | P0 | Unassigned patient | GET progress | 404 | AC-1 |
| TC-TRN-011-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: Progress tab on the patient page: week grid (exercises by Monday to Sunday: done, not done, not yet, rest, not planned) with Previous/Next week and a sticky exercise column, plan completion overall and per week ('{done} of {total} exercises', counted by the ERP for trainer exercises only), a heaviest-weight line chart per weight exercise with a table alternative and 'No sessions yet.', earlier plans with their percent and a View button that shows that plan's progress, 'No progress to show yet.' for nothing. Not built: a separate mobile layout beyond the scrolling grid. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
