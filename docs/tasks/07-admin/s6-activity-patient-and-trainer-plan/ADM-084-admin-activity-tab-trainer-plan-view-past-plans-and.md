# ADM-084 — Admin Activity tab: trainer plan view, past plans and personal plan

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 to B28 |
| Depends on | ADM-081, END-011, TRN-009, TRN-010, TRN-030 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 2.4, 2.5, 1.2 |

**Description** — 'View plan' opens the current trainer plan as in the trainer's Plan tab (TRN-009), read-only for roles that cannot edit it, with 'Edit plan' for Admin / Support and Super-admin (ADM-085). Plan details: plan name, start date, end date, number of weeks, created by, published on. Weeks W1 to Wn with the date range ('Week 3 · 20 – 26 Oct'); days Monday-Sunday with focus and number of exercises or 'Rest day'; expanding a day lists exercises with body part, sets, reps, weight, duration and trainer's note. 'Past plans' list: name, dates, trainer, overall completion percentage, each opens read-only. 'Personal plan' sub-tab: day chips Mon to Sun (+ 'All days' lists each exercise once with its days), rows with exercise, days, targets per set, duration, patient's note, added on and last changed on; deleted exercises under 'Removed by patient' with the removal date (their past logs stay in the day view); staff can never add, edit or delete personal exercises; empty state 'The patient has not added any exercises of their own.'

The personal plan is view-only for staff; the switch 'Personal plan on/off' lives in ADM-096.

**Scope** — In: Mounting, 'Edit plan' visibility by `workout_plan.edit`, past plan navigation, personal plan read-only, empty states. Out: Components (TRN-009, TRN-010).

**Acceptance criteria**
- AC-1 Given 'View plan', Then plan details (name, start, end, weeks, created by, published on) and week tabs W1..Wn with date ranges are shown.
- AC-2 Given a week, Then Monday-Sunday show focus and exercise count or 'Rest day'; expanding a day shows each exercise's body part, sets, reps, weight, duration and note.
- AC-3 Given 'Past plans', Then earlier plans show name, dates, trainer and completion percentage and open read-only.
- AC-4 Given the user holds `workout_plan.edit`, Then 'Edit plan' is shown (ADM-085); otherwise it is absent.
- AC-5 Given the Personal plan sub-tab, Then the day chips and 'All days' filter work and rows show days, targets, duration, note, added on and last changed on.
- AC-6 Given the patient removed an exercise, Then it appears under 'Removed by patient' with the removal date.
- AC-7 Given no personal exercises, Then 'The patient has not added any exercises of their own.' is shown; given no plan, 'No exercise plan yet'.
- AC-8 Given an attempt to add, edit or delete a personal exercise, Then no control exists and the server refuses a replay with 403.
- AC-9 Given a patient outside the user's clinics, Then the not-found state is shown (403 OUT_OF_SCOPE).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PLAN_VIEW_TITLE | Trainer plan | Panel/page title |
| ADMIN_PLAN_DETAILS_CREATED_BY | Created by | Detail |
| ADMIN_PLAN_DETAILS_PUBLISHED_ON | Published on | Detail |
| ADMIN_PLAN_DETAILS_WEEKS | {weeks} weeks | Detail |
| ADMIN_PLAN_WEEK_TAB | W{number} | Week tab |
| ADMIN_PLAN_WEEK_RANGE | Week {number} · {range} | Week heading |
| ADMIN_PLAN_DAY_REST | Rest day | Day |
| ADMIN_PLAN_DAY_EXERCISES | {focus} · {count} exercises | Day |
| ADMIN_PLAN_PAST_TITLE | Past plans | Section |
| ADMIN_PLAN_PAST_COLUMN_COMPLETION | Completion | Column |
| ADMIN_PLAN_EDIT_BUTTON | Edit plan | Button |
| ADMIN_PLAN_NONE | No exercise plan yet | Empty |
| ADMIN_PERSONAL_TAB | Personal plan | Sub-tab |
| ADMIN_PERSONAL_ALL_DAYS | All days | Chip |
| ADMIN_PERSONAL_REMOVED_TITLE | Removed by patient | Section |
| ADMIN_PERSONAL_REMOVED_ON | Removed on {date} | Row |
| ADMIN_PERSONAL_EMPTY | The patient has not added any exercises of their own. | Empty |
| ADMIN_PERSONAL_ADDED_ON | Added on {date} | Row |
| ADMIN_PERSONAL_CHANGED_ON | Last changed on {date} | Row |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-084-01 | E2E | P0 | Patient with 4-week plan | Open View plan | Details and week tabs | AC-1 |
| TC-ADM-084-02 | Component | P1 | Week with rest day | Expand day | Exercises or Rest day | AC-2 |
| TC-ADM-084-03 | E2E | P1 | 2 past plans | Open one | Read-only plan | AC-3 |
| TC-ADM-084-04 | Authz | P0 | Admin vs Endocrinologist | Open plan | Edit plan only with workout_plan.edit | AC-4 |
| TC-ADM-084-05 | Component | P1 | Personal plan with exercises on Mon/Wed | Filter Mon | Only Monday rows | AC-5 |
| TC-ADM-084-06 | Component | P1 | Deleted exercise | Render | Under Removed by patient | AC-6 |
| TC-ADM-084-07 | Component | P1 | No personal; no plan | Open | Empty texts | AC-7 |
| TC-ADM-084-08 | Authz | P0 | Admin token | Replay personal exercise write | 403 | AC-8 |
| TC-ADM-084-09 | Authz | P0 | Foreign patient | Open | Not-found state | AC-9 |
| TC-ADM-084-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `workout_plans` and `personal_plan` (B21, B24). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Activity tab now shows, under the trainer line, a read-only Trainer plan and Personal plan on `workout_plans`, `workout_plan` and `personal_plan` (B21, B24). Trainer plan: the plan in force opens with name, status, dates, weeks, trainer, created by, published on, week tabs with date ranges and expandable days (focus and count or Rest day, then each exercise with body part, target and note); the other plans are listed with dates, trainer and where they are today (Not started, Running, Finished, Ended early, or Draft) and open the same read-only view. Personal plan: day chips with All days, target, note, added and changed dates, Removed by patient, the empty text, and a note when the Personal plan switch is off. Not built: Edit plan (ADM-085 is still blocked), the completion percentage of past plans (the plans list does not carry it, B25) and the Ending soon badge (needs the settings, ADM-096 view capability only). No write route exists for the personal plan.

**Update 2026-12-18 (ERP guide v4)** — Ended plans in the plan list show 'N% completed' from `portal.activity.past_plans` (route `/api/patients/<id>/past-plans`); if that read fails the list is unchanged. Test TC-ADM-084-10. The four Activity-tab reads (`patient_summary`, `activity_day`, `week_grid`) are not used yet.
