# TRN-015 — Weeks and days

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | OD-8 (focus master list) |
| Depends on | TRN-014, TRN-030 |
| FRD reference | Gym_Trainer.txt 5.2; m1.txt 3.1 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Workout plans are not built on the ERP side (B21 to B28). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Week tabs W1..Wn with dates, Monday-to-Sunday rows, Day type (Workout / Rest day), Focus from the Workout focus master, collapsed row summary and per-day exercise limit.

**Scope** — In: week tabs, day rows (expand/collapse), day type, focus select, summary, limit 15, rest-day semantics. Out: exercise rows (TRN-016/017), copying (TRN-018).

**Acceptance criteria**
- AC-1 Week tabs "W1".."Wn" (n = number of weeks) each with dates (e.g. "6 – 12 Oct"); changing the number of weeks adds or removes tabs (removing weeks with content asks confirmation).
- AC-2 Each week lists Monday to Sunday as rows aligned to calendar dates from the start date; if the start date is not a Monday (extend/copy edge case) the first week shows only dates from the start date and the plan is flagged "Starts mid-week" ASSUMPTION - FRD defaults to Monday; confirm.
- AC-3 Day type: Workout or Rest day (default Workout for new days). Setting Rest day clears Focus and exercises after confirmation when the day has exercises.
- AC-4 Focus: select from the Workout focus master (active items only), mandatory for a workout day; error "Choose a focus for this day."; if the master is empty or not loadable the select shows "No focus options available" and publish is blocked with an explanation.
- AC-5 Collapsed row summary "Lower body & core · 4 exercises" ("1 exercise" singular) matches what the patient sees; rest day summary "Rest day · nothing assigned".
- AC-6 Maximum 15 exercises per day: adding the 16th is blocked with "A day can have at most 15 exercises."
- AC-7 Past days of a published plan are read-only (see TRN-020); in a draft all days editable.
- AC-8 Phone/tablet: week tabs scroll, rows expand in place, inputs not covered by the keyboard.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization (plan belongs to a scoped patient)
- [ ] Audit: with TRN-019
- [ ] Notifications: N/A
- [ ] API adapter: `listWorkoutFocus`
- [ ] Accessibility: tabs, disclosure rows, select labels
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_BUILDER_WEEK_TAB | W{week} | tab |
| TRAINER_BUILDER_WEEK_DATES | {start} – {end} | tab sub-label |
| TRAINER_BUILDER_DAY_TYPE_LABEL | Day type | field |
| TRAINER_BUILDER_DAY_TYPE_WORKOUT | Workout | option |
| TRAINER_BUILDER_DAY_TYPE_REST | Rest day | option |
| TRAINER_BUILDER_FOCUS_LABEL | Focus | field |
| TRAINER_BUILDER_FOCUS_PLACEHOLDER | Choose a focus | placeholder |
| TRAINER_BUILDER_FOCUS_ERROR | Choose a focus for this day. | error |
| TRAINER_BUILDER_FOCUS_EMPTY | No focus options available | empty select |
| TRAINER_BUILDER_FOCUS_EMPTY_HELPER | Ask Admin to add focus options before you publish. | helper |
| TRAINER_BUILDER_DAY_SUMMARY | {focus} · {count} exercises | collapsed row (same as TRAINER_PLAN_DAY_SUMMARY) |
| TRAINER_BUILDER_DAY_SUMMARY_ONE | {focus} · 1 exercise | collapsed row |
| TRAINER_BUILDER_DAY_REST_SUMMARY | Rest day · nothing assigned | collapsed row |
| TRAINER_BUILDER_DAY_MAX_ERROR | A day can have at most 15 exercises. | error |
| TRAINER_BUILDER_REST_CONFIRM | Switching to a rest day removes this day's exercises. Continue? | confirm |
| TRAINER_BUILDER_WEEKS_REMOVE_CONFIRM | Reducing the plan to {weeks} weeks removes weeks with content. Continue? | confirm |
| TRAINER_BUILDER_MIDWEEK_NOTICE | This plan starts mid-week. | notice |
| TRAINER_BUILDER_DAY_EXPAND_ARIA | Show exercises for {day} | row aria |
| TRAINER_BUILDER_DAY_NAME | {day}, {date} | row title |
| existing: weekday names via shared date formatter (FND) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-015-01 | Component | P0 | Start Mon 6 Oct, 4 weeks | Render | Tabs W1–W4 with "6 – 12 Oct" ... "27 Oct – 2 Nov" | AC-1 |
| TC-TRN-015-02 | E2E | P1 | Plan with content in W4 | Reduce weeks 4 -> 3 | Confirmation; W4 removed after confirm | AC-1 |
| TC-TRN-015-03 | Unit | P2 | Start Wed | Build days | First week starts Wed with notice | AC-2 |
| TC-TRN-015-04 | E2E | P0 | Monday with 2 exercises | Switch to Rest day | Confirm; exercises and focus cleared; summary "Rest day · nothing assigned" | AC-3, AC-5 |
| TC-TRN-015-05 | Unit | P0 | Workout day, no focus | Validate | "Choose a focus for this day." | AC-4 |
| TC-TRN-015-06 | Component | P1 | Focus master empty | Open select | "No focus options available"; publish blocked | AC-4 |
| TC-TRN-015-07 | Component | P0 | Focus "Lower body & core", 4 exercises / 1 exercise | Collapse | "Lower body & core · 4 exercises"; "... · 1 exercise" | AC-5 |
| TC-TRN-015-08 | Unit | P0 | Day with 14, 15 exercises | Add one / add one | 15th allowed; 16th blocked with message | AC-6 |
| TC-TRN-015-09 | E2E | P1 | Draft | Edit any past-dated day | Editable in draft | AC-7 |
| TC-TRN-015-10 | E2E | P1 | 375 / 768 viewports | Edit a day | Keyboard doesn't cover input; tabs scroll | AC-8 |
| TC-TRN-015-11 | A11y | P2 | Keyboard | Tab, Enter on row | Expands; focus order logical | AC-5 |
| TC-TRN-015-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Open question** — Mid-week start behaviour is not in the FRD (default start is Monday but any future date is allowed): propose OD-new confirm.

## Progress (2026-12-24)
- Built: week tabs with the date range, seven day cards per week with weekday and date, a collapsible summary ('Legs · 3 exercises', 'Rest day · nothing assigned'), day type, focus from the active Workout focuses, rest-day confirmation when the day has content, Copy day to and Copy week from the card. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
