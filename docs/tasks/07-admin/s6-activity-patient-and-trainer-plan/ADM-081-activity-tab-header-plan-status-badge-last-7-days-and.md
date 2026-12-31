# ADM-081 — Activity tab header: plan status badge, last 7 days and last activity

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 to B28 (workout plans and exercise logs not built); settings values from ADM-096 (OD-8) |
| Depends on | ADM-080, TRN-009, TRN-030 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 2.1, 4.1, 5.4, 6 |

**Description** — Rest of the Activity tab header. Current plan: name, start and end date and current week, e.g. 'Strength foundation · 6 Oct – 2 Nov 2026 · Week 3 of 4', and a status badge: Active (green), Ending soon (amber, shown when the days left are at or below the 'Ending soon warning' setting, default 7), Finished (grey, after the end date), No plan (red, when the patient never had a plan). Last 7 days: percentage of trainer exercises marked done in the last 7 days, excluding rest days (done ÷ total × 100 rounded to a whole number, see FRD 6). Last activity: date and time of the latest marking by the patient or the trainer in 'DD MMM YYYY, HH:MM'. The status calculation is shared with the trainer portal (TRN-009/TRN-027); this task only presents it for admin.

Open question 40: the FRD says Ending soon at '7 days or fewer' in 2.1 but the setting range is 1-14 (default 7): the setting wins. Open question 41: Is a plan whose end date is today Active or Ending soon (0 days left)? Assumed Ending soon until the end of the day.

**Scope** — In: Current plan line, badge, last 7 days, last activity, empty and error states, 'View plan' button wiring to ADM-084. Out: Day view (ADM-083).

**Acceptance criteria**
- AC-1 Given a running plan, Then the line 'Strength foundation · 6 Oct – 2 Nov 2026 · Week 3 of 4' pattern is shown with a green 'Active' badge.
- AC-2 Given the days left are at or below the Ending soon warning setting, Then the badge is amber 'Ending soon'.
- AC-3 Given the end date has passed, Then the badge is grey 'Finished'; given the patient never had a plan, Then it is red 'No plan'.
- AC-4 Given trainer exercises in the last 7 days, Then 'Last 7 days' shows the rounded percentage excluding rest days; with no trainer exercises it shows a dash.
- AC-5 Given a marking exists, Then 'Last activity' shows 'DD MMM YYYY, HH:MM' in clinic time for the latest marking by patient or trainer; with none, a dash.
- AC-6 Given the user lacks `workout_plan.view`, Then none of this data is returned (403).
- AC-7 Given the ERP is unavailable, Then the header shows the shared error state for this block only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_ACTIVITY_PLAN_LINE | {name} · {start} – {end} · Week {week} of {weeks} | Header |
| ADMIN_ACTIVITY_PLAN_BADGE_ACTIVE | Active | Badge |
| ADMIN_ACTIVITY_PLAN_BADGE_ENDING | Ending soon | Badge |
| ADMIN_ACTIVITY_PLAN_BADGE_FINISHED | Finished | Badge |
| ADMIN_ACTIVITY_PLAN_BADGE_NONE | No plan | Badge |
| ADMIN_ACTIVITY_LAST7_LABEL | Last 7 days | Header |
| ADMIN_ACTIVITY_LAST_ACTIVITY_LABEL | Last activity | Header |
| ADMIN_ACTIVITY_VIEW_PLAN_BUTTON | View plan | Header button |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-081-01 | Unit | P0 | Plan 6 Oct - 2 Nov, today 20 Oct | Format | Line and 'Week 3 of 4' | AC-1 |
| TC-ADM-081-02 | Unit | P0 | Days left 7 and 8 with setting 7 | Badge | Ending soon / Active | AC-2 |
| TC-ADM-081-03 | Unit | P1 | Past end date; no plan ever | Badge | Finished; No plan | AC-3 |
| TC-ADM-081-04 | Unit | P1 | 4 of 6 done over non-rest days | Calc | 67% | AC-4 |
| TC-ADM-081-05 | Unit | P1 | Marking at 2026-10-20T08:05 | Format | 20 Oct 2026, 13:35 IST | AC-5 |
| TC-ADM-081-06 | Authz | P0 | No workout_plan.view | Call | 403 | AC-6 |
| TC-ADM-081-07 | Component | P1 | ERP 503 | Open | Block-level error | AC-7 |
| TC-ADM-081-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Partly unblocked: plan name, dates and status can come from `workout_plans`; 'Last 7 days' and 'Last activity' still need B25 and B23.

**Progress notes (2026-12-18)** — Unblocked by ERP guide v4 (`portal.activity.patient_summary`). Built `activity-summary.tsx` at the top of the Activity tab: plan line ('Name · start – end · Week n of m'), badge (Active green, Ending soon amber, Finished grey, No plan red; the ERP works the status out, including the Ending soon setting), days left, Last 7 days percent, Last activity in clinic time ('DD MMM YYYY, HH:MM'), and View plan (scrolls to the plan below). Own loading and error state with Try again. Tests TC-ADM-081-01 to 03 and the route tests pass. Open: a finished plan shows the line without a week; open questions 40 and 41 are answered by the ERP's status.
