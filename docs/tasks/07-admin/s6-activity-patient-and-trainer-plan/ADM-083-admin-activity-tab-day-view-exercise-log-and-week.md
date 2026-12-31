# ADM-083 — Admin Activity tab: day view, exercise log and week summary

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 to B28 (workout plans, exercises, exercise logs); OD-8 (settings) |
| Depends on | ADM-080, END-011, TRN-008, TRN-011, TRN-027, TRN-030 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 2.2, 2.3, 2.6, 6 |

**Description** — Admin mounting of the day, log and week views. The content and calculations are the same as END-011 (view-only Activity tab) and the trainer's Today tab (TRN-008) and must reuse their components and the shared calculation module (TRN-027); this task only specifies what is Admin-specific: the tab is read-only for every admin control (no marking, no undo, no personal-exercise edit), the log side panel shows who marked and when, and all data is scoped to the user's clinics. Day view: a date picker with previous/next arrows (future dates show planned exercises without status), Day summary (focus e.g. 'Lower body & core' or 'Rest day', '2 / 4 done (50%)'), Trainer exercises table (Exercise, Body part, Target, Done, Status, Marked by, Marked at; Status Done green / Not done grey for past dates / Pending neutral for today), 'Personal workout plan' table under its heading labelled 'Set by patient', empty state 'Nothing planned for this day'. Row click opens a read-only side panel: exercise name, body part, day and focus; Target; Sets table (Set, Target reps, Done reps, Target kg, Done kg, Ticked; 'Extra set' label); Marked by ('Patient' or trainer name, with date and time; 'Ticked at the gym' when marked by the trainer); Notes; History of each change incl. an undo. Week toggle: 7-day grid (rows: trainer and personal exercises, columns Monday-Sunday; tick, dash, 'Rest', blank), completion per day and per week for trainer exercises only.

Note FRD 8: partial sets count as done and staff see '2 of 3 sets' (default pending BA confirmation). The week starts Monday (Monday to Sunday).

**Scope** — In: Mounting and read-only enforcement, scope, wording alignment (FRD naming table: 'Day focus', 'Trainer exercises', 'Marked'), error/empty states. Out: Components (END-011, TRN-008, TRN-011, TRN-027).

**Acceptance criteria**
- AC-1 Given the Activity tab opens, Then the Day view shows today by default with the date picker and arrows and future dates show planned exercises without any status.
- AC-2 Given a trainer-plan day, Then the summary shows the day focus and '<done> / <total> done (<percent>%)' using the shared calculation; a rest day shows 'Rest day'.
- AC-3 Given a past date with no marking, Then the status is 'Not done'; today with no marking 'Pending'; a saved marking 'Done'.
- AC-4 Given personal exercises for the weekday, Then they appear under 'Personal workout plan' labelled 'Set by patient' and never count in the percentage.
- AC-5 Given a row click, Then the side panel opens read-only with Target, Sets (with 'Extra set' labels), Marked by ('Ticked at the gym' for the trainer), Notes and History incl. undo; there are no edit controls.
- AC-6 Given the Week toggle, Then the grid shows ticks, dashes, 'Rest' and blanks with completion per day and for the week (trainer exercises only).
- AC-7 Given no plan and no personal exercises for the date, Then 'Nothing planned for this day' is shown.
- AC-8 Given any write request (mark, undo, personal exercise) replayed with an admin token, Then the server refuses with 403.
- AC-9 Given a patient outside the user's clinics, Then 403 OUT_OF_SCOPE and the not-found state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_ACTIVITY_DAY_SUMMARY | {done} / {total} done ({percent}%) | Day summary |
| ADMIN_ACTIVITY_DAY_REST | Rest day | Day summary |
| ADMIN_ACTIVITY_DAY_EMPTY | Nothing planned for this day | Empty state |
| ADMIN_ACTIVITY_TRAINER_EXERCISES_TITLE | Trainer exercises | Section |
| ADMIN_ACTIVITY_PERSONAL_TITLE | Personal workout plan | Section |
| ADMIN_ACTIVITY_SET_BY_PATIENT | Set by patient | Tag |
| ADMIN_ACTIVITY_COLUMN_EXERCISE | Exercise | Column |
| ADMIN_ACTIVITY_COLUMN_BODY_PART | Body part | Column |
| ADMIN_ACTIVITY_COLUMN_TARGET | Target | Column |
| ADMIN_ACTIVITY_COLUMN_DONE | Done | Column |
| ADMIN_ACTIVITY_COLUMN_STATUS | Status | Column |
| ADMIN_ACTIVITY_COLUMN_MARKED_BY | Marked by | Column |
| ADMIN_ACTIVITY_COLUMN_MARKED_AT | Marked at | Column |
| ADMIN_ACTIVITY_STATUS_DONE | Done | Badge |
| ADMIN_ACTIVITY_STATUS_NOT_DONE | Not done | Badge |
| ADMIN_ACTIVITY_STATUS_PENDING | Pending | Badge |
| ADMIN_ACTIVITY_LOG_TITLE | Exercise log | Panel title |
| ADMIN_ACTIVITY_LOG_SETS_TITLE | Sets | Panel |
| ADMIN_ACTIVITY_LOG_EXTRA_SET | Extra set | Tag |
| ADMIN_ACTIVITY_LOG_AT_GYM | Ticked at the gym | Tag |
| ADMIN_ACTIVITY_LOG_MARKED_BY_PATIENT | Patient | Value |
| ADMIN_ACTIVITY_LOG_NOTES | Notes | Panel |
| ADMIN_ACTIVITY_LOG_HISTORY | History | Panel |
| ADMIN_ACTIVITY_WEEK_TOGGLE | Week | Toggle |
| ADMIN_ACTIVITY_WEEK_REST | Rest | Grid cell |
| ADMIN_ACTIVITY_DATE_PREV_ARIA | Previous day | Arrow |
| ADMIN_ACTIVITY_DATE_NEXT_ARIA | Next day | Arrow |
| ADMIN_ACTIVITY_SETS_OF | {done} of {total} sets | Done column |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-083-01 | E2E | P0 | Patient with plan | Open Activity tab; use arrows | Today default; future dates unscored | AC-1 |
| TC-ADM-083-02 | Unit | P0 | 2 of 4 marked | Render summary | '2 / 4 done (50%)'; rest day text | AC-2 |
| TC-ADM-083-03 | Component | P0 | Past, today, marked rows | Render | Not done / Pending / Done | AC-3 |
| TC-ADM-083-04 | Component | P1 | Personal exercise | Render | Under heading; tag; not in % | AC-4 |
| TC-ADM-083-05 | E2E | P1 | Row marked by trainer with extra set | Click | Panel with all parts; no edit controls | AC-5 |
| TC-ADM-083-06 | Component | P1 | Week toggle | Click | Grid with totals | AC-6 |
| TC-ADM-083-07 | Component | P1 | No data | Open | Empty text | AC-7 |
| TC-ADM-083-08 | Authz | P0 | Admin token | Replay mark exercise | 403 | AC-8 |
| TC-ADM-083-09 | Authz | P0 | Foreign patient | Open | Not-found | AC-9 |
| TC-ADM-083-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Still waiting: the day view needs the exercise logs (B23) and the summary (B25, B27).

**Progress notes (2026-12-18)** — Unblocked by ERP guide v4. Built `activity-day.tsx` under the header: date picker with previous and next arrows, Day and Week toggle. Day view from `activity_day` (focus and 'done / total (percent)', or Rest day, or Nothing planned; Trainer exercises table; Personal workout plan 'Set by patient'; future dates show no status). A marked row opens a read-only side panel from `exercise_log` (target, sets with Extra set, marked by and when, Ticked at the gym, notes, history incl. undo). Week view from `week_grid` (ticks, dashes, Rest, blanks, completion per day and for the week). Everything is GET only; there is no marking, undo or edit. Tests TC-ADM-083-01 to 09 pass. Open: the ERP's `activity_day` already scopes to the user's clinics (404 when out of reach); the 'Marked by' value 'You' for the user's own marking does not apply to admins.
