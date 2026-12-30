# END-011 — Activity tab (view-only)

| Field | Value |
| ----- | ----- |
| Epic | E2 Patient details endocrinologist actions |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | Progress data from the ERP (see the 2026-12-23 note); OD-8 |
| Depends on | SHR-002, END-029; coordinate component reuse with the Personal trainer workout page (TRN tasks) |
| FRD reference | Endocrinologist.txt 4.12; Gym_Trainer.txt 4.2–4.5; m1.txt 2.5, 4.3, 7 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Only trainer assignment exists (`portal.activity.trainer`); workout plans and exercise logs are not built (ERP B19 to B28). Build the assignment part only. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Read-only Activity tab on Patient Details showing the patient's trainer exercise plan and logs: sub-views Today, Week, Plan (with Past plans), Personal Plan and Progress. The Endocrinologist cannot create or edit plans or mark exercises.

**Scope** — In: five sub-views, set-by-set log, charts, empty states, scope. Out: plan builder, marking (TRN tasks), exercise library.

**Acceptance criteria**
- AC-1 Given the Activity tab, Then sub-view tabs Today, Week, Plan, Personal Plan, Progress are shown; there is no Edit plan, Mark, Copy into plan or Add exercise control anywhere.
- AC-2 Given Today, Then a date picker (default today) and the trainer exercises for the date show body part, target, sets done, status (Done, Not done, Pending), marked by (Patient or trainer name) and time, followed by the patient's personal exercises labelled 'Set by patient'. Status rules: Done = saved with at least one set ticked; unmarked on a past date = Not done; unmarked today/future = Pending.
- AC-3 Given a row is clicked, Then the set-by-set log shows, per set, target and done reps / kg, sets beyond the target tagged 'Extra set', who marked it and when, and the trainer's note (hidden when none). A trainer mark replaces the patient's mark and the patient's earlier version remains visible in history.
- AC-4 Given Week, Then a 7-day grid has exercises as rows and Monday–Sunday as columns: ✓ done, – not done, 'Rest' for rest days, with the trainer-exercise completion per day (for example '2 / 4').
- AC-5 Given Plan, Then the current trainer plan shows by week W1–Wn and day with focus and exercises (read-only), plus a 'Past plans' table with dates, trainer and completion %.
- AC-6 Given Personal Plan, Then exercises the patient added are listed with days, target, note, added and last-changed dates and any removed by the patient (marked 'Removed {date}'); personal exercises never count toward trainer completion.
- AC-7 Given Progress, Then completion per plan week (trainer exercises only) and a line chart of the highest weight done per session for 'Sets × reps + weight' exercises are shown; the chart has a text alternative.
- AC-8 Given no plan, Then 'No exercise plan yet.'; given a finished plan, 'Workout plan has finished. It ran {start} – {end}.'; given a day with no exercises 'Nothing assigned for this day.'; rest day 'Rest day · nothing assigned'.
- AC-9 Given a future date, Then the picker allows viewing planned exercises as Pending (proposal OD-new-11) and never allows a write.
- AC-10 Given a replayed write (mark exercise, edit plan) from this role, Then the server rejects with 403 (denial audited where supported).
- AC-11 Given loading and failures, Then skeletons and the shared error state with retry are shown per sub-view; failure in one sub-view does not blank the others.
- AC-12 Given date boundaries, Then 'today' uses the clinic timezone (OD-6) and the week starts Monday.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit (n/a, read)  [ ] Notifications (n/a)  [ ] API adapter (activity read)  [ ] Accessibility (grid as table with headers; chart text alternative)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_ACTIVITY_TAB_TODAY | Today | Sub-tab |
| ENDO_ACTIVITY_TAB_WEEK | Week | Sub-tab |
| ENDO_ACTIVITY_TAB_PLAN | Plan | Sub-tab |
| ENDO_ACTIVITY_TAB_PERSONAL_PLAN | Personal Plan | Sub-tab |
| ENDO_ACTIVITY_TAB_PROGRESS | Progress | Sub-tab |
| ENDO_ACTIVITY_DATE_ARIA | Choose date | Date picker |
| ENDO_ACTIVITY_COLUMN_EXERCISE | Exercise | Column |
| ENDO_ACTIVITY_COLUMN_BODY_PART | Body part | Column |
| ENDO_ACTIVITY_COLUMN_TARGET | Target | Column |
| ENDO_ACTIVITY_COLUMN_SETS_DONE | Sets done | Column |
| ENDO_ACTIVITY_COLUMN_STATUS | Status | Column |
| ENDO_ACTIVITY_COLUMN_MARKED_BY | Marked by | Column |
| ENDO_ACTIVITY_COLUMN_TIME | Time | Column |
| ENDO_ACTIVITY_STATUS_DONE | Done | Badge |
| ENDO_ACTIVITY_STATUS_NOT_DONE | Not done | Badge |
| ENDO_ACTIVITY_STATUS_PENDING | Pending | Badge |
| ENDO_ACTIVITY_MARKED_BY_PATIENT | Patient | Cell |
| ENDO_ACTIVITY_SET_BY_PATIENT | Set by patient | Tag on personal exercises |
| ENDO_ACTIVITY_LOG_TITLE | Set-by-set log | Panel |
| ENDO_ACTIVITY_LOG_SET | Set {number} | Row |
| ENDO_ACTIVITY_LOG_TARGET | Target | Column |
| ENDO_ACTIVITY_LOG_DONE | Done | Column |
| ENDO_ACTIVITY_LOG_REPS_KG | {reps} reps · {kg} kg | Value |
| ENDO_ACTIVITY_LOG_EXTRA_SET | Extra set | Tag |
| ENDO_ACTIVITY_LOG_MARKED_BY_AT | Marked by {name} · {date} {time} | Line |
| ENDO_ACTIVITY_LOG_TRAINER_NOTE | Note from the trainer | Label |
| ENDO_ACTIVITY_LOG_PATIENT_VERSION | Patient's earlier entry | History row (proposed) |
| ENDO_ACTIVITY_WEEK_REST | Rest | Grid cell |
| ENDO_ACTIVITY_WEEK_DONE_ARIA | Done | ✓ aria |
| ENDO_ACTIVITY_WEEK_NOT_DONE_ARIA | Not done | – aria |
| ENDO_ACTIVITY_WEEK_COMPLETION | {done} / {total} | Day completion |
| ENDO_ACTIVITY_PLAN_WEEK_TAB | W{number} | Week tab |
| ENDO_ACTIVITY_PLAN_REST_DAY | Rest day · nothing assigned | Day row |
| ENDO_ACTIVITY_PAST_PLANS_TITLE | Past plans | Table title |
| ENDO_ACTIVITY_PAST_PLANS_COLUMN_DATES | Dates | Column |
| ENDO_ACTIVITY_PAST_PLANS_COLUMN_TRAINER | Trainer | Column |
| ENDO_ACTIVITY_PAST_PLANS_COLUMN_COMPLETION | Completion | Column |
| ENDO_ACTIVITY_PERSONAL_COLUMN_DAYS | Days | Column |
| ENDO_ACTIVITY_PERSONAL_COLUMN_NOTE | Note | Column |
| ENDO_ACTIVITY_PERSONAL_COLUMN_ADDED | Added | Column |
| ENDO_ACTIVITY_PERSONAL_COLUMN_CHANGED | Last changed | Column |
| ENDO_ACTIVITY_PERSONAL_REMOVED | Removed {date} | Tag |
| ENDO_ACTIVITY_PROGRESS_WEEK_TITLE | Completion per plan week | Title |
| ENDO_ACTIVITY_PROGRESS_WEIGHT_TITLE | Highest weight per session | Chart title |
| ENDO_ACTIVITY_PROGRESS_CHART_ARIA | Line chart of the highest weight done per session for {exercise} | Chart aria |
| ENDO_ACTIVITY_EMPTY_NO_PLAN | No exercise plan yet. | Empty (proposed) |
| ENDO_ACTIVITY_EMPTY_PLAN_FINISHED | Workout plan has finished. It ran {start} – {end}. | Empty (proposed) |
| ENDO_ACTIVITY_EMPTY_DAY | Nothing assigned for this day. | Empty |
| ENDO_ACTIVITY_VIEW_ONLY_NOTE | View only. Plans are created and edited by the personal trainer, or by Admin / Super-admin on the trainer's behalf. | Note |
| existing | COMMON_*, ERR_* | Shared |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-011-01 | Component | P1 | Activity tab | Inspect | 5 sub-tabs; zero write controls | AC-1 |
| TC-END-011-02 | Component | P0 | Plan day with 4 exercises, 2 marked, 1 personal | Open Today | Done x2, Pending x2 today; 'Set by patient' row after | AC-2 |
| TC-END-011-03 | Unit | P0 | Status fn | Unmarked past date / unmarked today / marked with 1 of 3 sets ticked | Not done / Pending / Done | AC-2 |
| TC-END-011-04 | Component | P1 | Row with 3 target sets + 1 extra | Click row | Log with Extra set tag, who/when, trainer note | AC-3 |
| TC-END-011-05 | Component | P1 | Patient then trainer marked | Open log | Trainer values shown; patient version in history | AC-3 |
| TC-END-011-06 | Component | P1 | Week with rest Sunday | Open Week | ✓, –, 'Rest', '2 / 4' per day | AC-4 |
| TC-END-011-07 | Component | P1 | 4-week plan and 1 past plan | Open Plan | W1–W4 with focus/exercises; Past plans table | AC-5 |
| TC-END-011-08 | Component | P2 | Patient removed an exercise | Open Personal Plan | 'Removed {date}' and dates shown | AC-6 |
| TC-END-011-09 | Component | P2 | Weight exercise with 6 sessions | Open Progress | Weekly completion + line chart + text alternative | AC-7 |
| TC-END-011-10 | Component | P1 | No plan / finished plan / empty day | Render | Respective empty messages | AC-8 |
| TC-END-011-11 | Component | P2 | Pick tomorrow | Open Today | Planned exercises as Pending; no write control | AC-9 |
| TC-END-011-12 | Authz | P0 | Endocrinologist | POST mark exercise, PUT plan | 403 | AC-10 |
| TC-END-011-13 | Component | P2 | Week endpoint 500 | Open Week | Error in Week only; Today still works | AC-11 |
| TC-END-011-14 | Unit | P1 | Timezone Asia/Kolkata 23:30 Saturday | Resolve today / week start | Date by clinic TZ; Monday start | AC-12 |
| TC-END-011-15 | A11y | P2 | Week grid | Screen reader | Table headers; ✓/– have text names | AC-4 |
| TC-END-011-LBL | Component | P1 | Labels | Label check | Pass | all |

## Progress notes (2026-12-21)

Checked against what the Admin tasks already built. The Activity tab is mounted for every role with `workout_plan.view` (the Endocrinologist has it) and, because the edit flags are off for this role, it is already view-only: no Mark, Edit plan, Copy or Add control exists.

Covered by existing, tested components (ADM-080 to ADM-084):
- AC-2, AC-3, AC-9, AC-11 (Today): date picker, trainer table with Done / Not done / Pending, personal exercises under "Set by patient", future dates as planned, read-only set-by-set panel with who and when, per-block error with Try again.
- AC-4 (Week toggle): tick, dash, Rest, completion per day and week.
- AC-5 and AC-6 (Plan and Personal): weeks W1..Wn with days and focus, Past plans with dates, trainer and completion, personal exercises with removed ones and dates.
- AC-8 (empty states) and AC-10 (writes refused: the route matrix in HRD-001 and ADM-097).

Not built, and not buildable from the current data:
- AC-7 Progress (completion per plan week, and the highest weight per session chart). The ERP's plan read has no completion per plan week and there is no exercise-log history endpoint to chart from. It needs the ERP to add one (same data TRN-011 and TRN-027 want).
- The layout is Admin's (Today / Week toggle, Plan and Personal tabs), not five separate sub-tabs. Whether the Endocrinologist wants the five-tab layout is a product question; the content is the same.
- AC-12: the Admin views use clinic time (Asia/Kolkata); OD-6 is still open.

## Built (2026-12-23): five sub-tabs for the Endocrinologist

- The Endocrinologist's Activity tab now shows the five sub-tabs of FRD 4.12: **Today, Week, Plan, Personal Plan, Progress**, with the view-only note ("View only. Plans are created and edited by the personal trainer, or by Admin / Super-admin on the trainer's behalf."). It sits under the trainer line and the 7-day summary. "View plan" in the summary opens the Plan sub-tab.
- Today and Week reuse the Admin day view and week grid; Plan and Personal Plan reuse the plan views. Their own Day/Week and Trainer/Personal toggles are not drawn here, because the sub-tabs choose. Admin keeps its existing layout (a `sections` flag set only for the Endocrinologist portal).
- **Progress is a placeholder:** "Progress is not available yet. Completion per plan week and the highest weight per session will show here once the clinic system provides them." The ERP has no completion per plan week and no exercise-log history to chart (the same data TRN-011 and TRN-027 want). AC-7 stays open until the ERP adds them.
- AC-10 (writes refused): no write control exists in this role, and the route matrix refuses the write routes.
- Still open: AC-7 (Progress data), AC-12 (OD-6, clinic time zone). Not checked in a browser.
- Tests TC-END-011-01 to 05 in `activity-tab.test.tsx` (the card's TC-END-011-02 to 15 descriptions were written for a separate build; the Admin components keep their own tests ADM-080 to 084).

## Update (2026-12-30)
- **Past plans is a table** on the Endocrinologist's Activity > Plan (FRD 4.12): columns Plan, Dates, Trainer, Completion and an Open button; it lists only ended published plans (finished or ended early), so a draft, an upcoming plan and the plan in force are not in it; with none it says "No past plans yet." Completion is the ERP's past-plans percent (a dash when it has none). Admin's Activity tab keeps its "Other plans" list. New labels `ENDO_PAST_PLANS_*`. Tests TC-END-011-30, 31. Not checked in a browser or against the real ERP.

