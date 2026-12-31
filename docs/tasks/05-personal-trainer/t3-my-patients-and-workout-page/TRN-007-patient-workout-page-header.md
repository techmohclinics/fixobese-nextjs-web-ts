# TRN-007 — Patient workout page header

| Field | Value |
| ----- | ----- |
| Epic | T3 My Patients and workout page |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-002, SHR-003 (care team), SHR-008 (prescriptions view-only card), TRN-004 (badges) |
| FRD reference | Gym_Trainer.txt 4, 4.1 |

**Description** — The shell of `/patients/{id}`: header and four tabs (Today, Plan, Personal Plan, Progress). Header shows patient, clinic, care team (view-only), Health notes (reuse SHR-008 card, view-only, no actions), current plan badge, Create plan / Edit plan and Mark exercises.

**Scope**
- In: header, tab routing with deep links (`?tab=plan`), buttons, loading/error, link to Alert history (TRN-005).
- Out: tab contents (TRN-008..011), builder and marking screens.

**Acceptance criteria**
- AC-1 Header shows name, age, gender, patient ID, clinic name.
- AC-2 Care team lists Endocrinologist and Dietitian names via SHR-003 as text only (no edit); a missing member shows a dash.
- AC-3 Health notes shows the current prescriptions through SHR-008 view-only; the trainer sees no Add, Edit, Stop or Titrate controls.
- AC-4 Current plan shows "{plan} · {start} – {end} · Week {x} of {y}" and badge; no running plan shows "No plan".
- AC-5 "Create plan" appears when there is no running plan; "Edit plan" when there is one; both open the plan builder for this patient (patient pre-filled).
- AC-6 "Mark exercises" opens the marking screen for today; it is disabled with an explanation on a rest day or when no trainer exercise is planned today.
- AC-7 Tabs: Today (default), Plan, Personal Plan, Progress; the Personal Plan tab is hidden when Super-admin switched the personal plan off (documented default: on).
- AC-8 Out-of-scope patient ID shows the TRN-002 not-found state; assignment removed mid-session shows the not-assigned state.
- AC-9 Phone 375 px and tablet 768 px: header stacks, tabs scroll horizontally without clipping, buttons >= 44 px.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: scope service, SHR-008 view-only mode flag
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter: `getPatientWorkoutHeader`
- [ ] Accessibility: tabs pattern (roving tabindex, arrow keys)
- [ ] Responsive: phone and tablet
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_WORKOUT_TITLE | {patient} | page title |
| TRAINER_WORKOUT_HEADER_META | {age}, {gender} · ID {patientId} · {clinic} | header |
| TRAINER_WORKOUT_CARE_TEAM_TITLE | Care team | section |
| TRAINER_WORKOUT_CARE_ENDO | Endocrinologist | role label |
| TRAINER_WORKOUT_CARE_DIETITIAN | Dietitian | role label |
| TRAINER_WORKOUT_HEALTH_NOTES_TITLE | Health notes | section |
| TRAINER_WORKOUT_HEALTH_NOTES_HELPER | Current prescriptions, shown so you can see medicines that affect training. You can't change them. | helper |
| TRAINER_WORKOUT_CURRENT_PLAN_TITLE | Current plan | section |
| TRAINER_WORKOUT_PLAN_LINE | {plan} · {start} – {end} · Week {week} of {total} | line |
| TRAINER_WORKOUT_CREATE_PLAN_BUTTON | Create plan | button |
| TRAINER_WORKOUT_EDIT_PLAN_BUTTON | Edit plan | button |
| TRAINER_WORKOUT_MARK_BUTTON | Mark exercises | button |
| TRAINER_WORKOUT_MARK_DISABLED_HELPER | No trainer exercises are planned for today. | tooltip |
| TRAINER_WORKOUT_TAB_TODAY | Today | tab |
| TRAINER_WORKOUT_TAB_PLAN | Plan | tab |
| TRAINER_WORKOUT_TAB_PERSONAL | Personal Plan | tab |
| TRAINER_WORKOUT_TAB_PROGRESS | Progress | tab |
| TRAINER_WORKOUT_TABS_ARIA | Patient workout sections | tablist |
| TRAINER_WORKOUT_ERROR | We couldn't load this patient's workout page. | error |
| existing: PATIENT_* header and prescription keys (SHR-003, SHR-008), TRAINER_SCOPE_* (TRN-002) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-007-01 | E2E | P0 | Assigned patient Anita Rao | Open from Today and from My patients | Same header with name, age, gender, ID, clinic | AC-1 |
| TC-TRN-007-02 | Component | P1 | Care team has endo only | Render | Endo name; dietitian dash | AC-2 |
| TC-TRN-007-03 | Authz | P0 | Patient with 2 prescriptions | Inspect Health notes; POST to prescription API | Read-only list; API returns 403 | AC-3 |
| TC-TRN-007-04 | Component | P1 | Running plan week 3 of 4 | Render | Plan line and badge | AC-4 |
| TC-TRN-007-05 | E2E | P0 | One patient with plan, one without | Check buttons | "Edit plan" vs "Create plan"; builder pre-filled | AC-5 |
| TC-TRN-007-06 | E2E | P1 | Rest day today | Check Mark exercises | Disabled with tooltip | AC-6 |
| TC-TRN-007-07 | Component | P1 | Personal plan setting off | Render | Personal Plan tab absent | AC-7 |
| TC-TRN-007-08 | Authz | P0 | Unassigned patient id | Open URL | Not-found state | AC-8 |
| TC-TRN-007-09 | E2E | P1 | 375 and 768 viewports | Open page | Stacked header; tabs scroll; buttons >= 44 px | AC-9 |
| TC-TRN-007-10 | A11y | P2 | Keyboard | Arrow across tabs | Roving focus; panel labelled | AC-7 |
| TC-TRN-007-11 | API | P2 | Header API 500 | Open | Error with Retry | AC-8 |
| TC-TRN-007-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: the trainer's patient page at `/patients/{id}` (a Personal trainer gets it; every other role keeps Patient details). Header with name, ID, age, gender and clinic; the care team as names only (trainer variant); Health notes: the prescriptions card in view-only mode with the helper line, so no Add, Edit, Stop or Titrate; the plan badge, last 7 days and days left from the shared summary; tabs Today, Plan and Personal Plan kept in the address (`?tab=plan`, `?tab=personal`); not-found state (no data left on screen) and error with Try again. Tests TC-TRN-007-01, 07, 08, 11, 12.
- Not built yet: **Create plan / Edit plan** (plan builder, TRN-014 and TRN-020), **Mark exercises** (marking screen, TRN-023), the **Progress** tab (TRN-011), the link to Alert history (the alerts card has no history page yet, ERP question 51), and hiding Personal Plan when the Super-admin setting is off (the setting is not readable yet; the tab shows, the documented default). The tabs use the shared tab component (arrow keys), not a separate widget.
- Not checked in a browser or against the real ERP.
