# TRN-009 — Plan tab and Past plans

| Field | Value |
| ----- | ----- |
| Epic | T3 My Patients and workout page |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-007 |
| FRD reference | Gym_Trainer.txt 4.3; m1.txt 3.1 |

**Description** — Read-only view of the current plan by week tabs W1..Wn, each day with focus and exercises, an "Edit plan" button, and a Past plans list with dates and overall completion.

**Scope** — In: view, "Edit plan" link, past plans list with detail view. Out: editing (TRN-020).

**Acceptance criteria**
- AC-1 Given a running plan, Then week tabs W1..Wn show with the current week selected and a caption "WEEK 3 · 20 – 26 OCT".
- AC-2 Each week lists Monday to Sunday; a day row shows "Upper body · 5 exercises" or "Rest day · nothing assigned"; expanding shows each exercise with body part, target and note.
- AC-3 Nothing in this tab is editable; "Edit plan" opens the builder (TRN-020).
- AC-4 With no running plan, the tab shows "No plan" with the Create plan button and, if a draft exists, a link "Continue draft".
- AC-5 "Past plans" lists earlier plans: name, dates, overall completion % (trainer exercises, TRN-027 formula); clicking opens a read-only view with the same layout.
- AC-6 A future-dated published plan shows "Starts {date}" instead of the current-week selection.
- AC-7 Phone/tablet: tabs scroll, day rows tap to expand, no horizontal page scroll.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization (scope)
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter (`getPlan`, `listPastPlans`)
- [ ] Accessibility (tabs, disclosure)
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_PLAN_TAB_WEEK | W{week} | week tab |
| TRAINER_PLAN_WEEK_CAPTION | WEEK {week} · {start} – {end} | caption |
| TRAINER_PLAN_DAY_SUMMARY | {focus} · {count} exercises | day row |
| TRAINER_PLAN_DAY_SUMMARY_ONE | {focus} · 1 exercise | day row, one exercise |
| TRAINER_PLAN_DAY_REST | Rest day · nothing assigned | day row |
| TRAINER_PLAN_EXERCISE_NOTE_LABEL | Note from your trainer | exercise detail |
| TRAINER_PLAN_EDIT_BUTTON | Edit plan | button |
| TRAINER_PLAN_NONE_TITLE | No plan | empty |
| TRAINER_PLAN_CONTINUE_DRAFT | Continue draft | link |
| TRAINER_PLAN_STARTS_ON | Starts {date} | future plan |
| TRAINER_PLAN_PAST_TITLE | Past plans | section |
| TRAINER_PLAN_PAST_ITEM | {plan} · {start} – {end} | list row |
| TRAINER_PLAN_PAST_COMPLETION | {percent}% complete | list row |
| TRAINER_PLAN_PAST_EMPTY | No past plans. | empty |
| TRAINER_PLAN_READONLY_HELPER | This is how the plan looks to {patient}. | helper |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-009-01 | E2E | P0 | 4-week plan from 6 Oct, today 20 Oct | Open Plan tab | W3 selected; caption "WEEK 3 · 20 – 26 OCT" | AC-1 |
| TC-TRN-009-02 | Component | P1 | Monday Upper body with 5 exercises; Sunday rest | Render, expand Monday | "Upper body · 5 exercises"; "Rest day · nothing assigned"; targets and note | AC-2 |
| TC-TRN-009-03 | Component | P1 | Any plan | Inspect inputs | None editable; Edit plan opens builder | AC-3 |
| TC-TRN-009-04 | E2E | P1 | Patient with draft only | Open | No plan; "Continue draft" | AC-4 |
| TC-TRN-009-05 | Unit | P1 | Past plan, 20 of 24 exercises done | Completion | 83% | AC-5 |
| TC-TRN-009-06 | E2E | P1 | Past plan | Open it | Read-only layout | AC-5 |
| TC-TRN-009-07 | Component | P2 | Plan starts next Monday | Render | "Starts {date}"; no current week | AC-6 |
| TC-TRN-009-08 | E2E | P1 | 375 / 768 viewports | Browse | Scrolling tabs; expand works | AC-7 |
| TC-TRN-009-09 | Authz | P0 | Unassigned patient | GET plan API | 404 | AC-1 |
| TC-TRN-009-10 | Component | P2 | No past plans | Render | "No past plans." | AC-5 |
| TC-TRN-009-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built (read only): the Plan tab reuses the shared plan panel (ADM-081/085 view): week tabs with the current week selected, days with focus and exercises, Past plans with completion %, and the Personal Plan tab. End plan and Extend plan are off for the trainer.
- Not built: **Edit plan**, **Create plan** and **Continue draft** buttons (plan builder, TRN-014 and TRN-020).
- Not checked in a browser or against the real ERP.
