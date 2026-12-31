# TRN-020 — Edit published plan

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-019, TRN-027, TRN-029, TRN-030 |
| FRD reference | Gym_Trainer.txt 5.5 (Edit a published plan); m1.txt 7 (Plan changes) |

**Description** — Edit a running or future published plan. Changes apply to today and future dates only; past days are read-only; markings already saved stay as they were; an exercise already marked today that is changed keeps its marking and the change applies from tomorrow. On save the patient gets "Your trainer updated your plan". Versions are kept so the patient and trainer views of past dates stay correct.

**Scope** — In: edit mode, read-only past days, today-marked rule, versioning, push, stale data, audit. Out: end/extend (TRN-021), Admin attribution (TRN-022).

**Acceptance criteria**
- AC-1 Given a published plan, When the trainer opens "Edit plan", Then all days before today are read-only (visibly locked, with "Past days can't be changed"), today and future days are editable.
- AC-2 Given an exercise on today that already has a marking (by patient or trainer), When the trainer changes its target, Then the saved marking is kept as it was, today still shows the old target to the patient, and the new values start tomorrow; the UI says "Today's marked exercise keeps its marking. The change starts tomorrow."
- AC-3 Given an unmarked exercise today, When changed, Then the change applies today.
- AC-4 Given an exercise already marked today is deleted, Then the removal applies from tomorrow and today's marking stays visible and counted in today's progress.
- AC-5 Given a day today or future had its day type switched from Workout to Rest day while exercises on today are marked, Then today keeps the marked exercises (rule AC-2) and the rest day starts tomorrow.
- AC-6 Weeks and number of weeks: weeks can be added at the end (use Extend in TRN-021); shortening below the number of elapsed weeks is blocked; start date is locked once the plan has started.
- AC-7 On save the server creates a new plan version, the patient gets push "Your trainer updated your plan", and an audit record (actor, role, plan id, patient id, changed-from date, UTC timestamp, summary of changed days; no health data) is stored. Save with no changes does not push.
- AC-8 Stale data: when the plan version on the server is newer than the one loaded (for example Admin edited), Save fails with "This plan was changed by someone else. Reload to see the latest version."; the trainer's unsaved edits are retained in the page until reload is confirmed.
- AC-9 Concurrent edit by two trainer tabs: the second save gets the stale error.
- AC-10 Edit never changes markings of any date (verify by hash of markings before and after).
- AC-11 Midnight crossing: if the clinic-local date changes while the editor is open, the locked/unlocked day boundary is re-evaluated on save by the server; days that have become past are rejected with "Past days can't be changed" and the rest saves only if the trainer confirms.
- AC-12 Phone/tablet: same behaviour; the locked days show a lock icon with text.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: author trainer in scope, Admin/Support, Super-admin
- [ ] Audit: edit saved, edit denied, stale rejection
- [ ] Notifications: patient push; Admin-edit alert in TRN-022
- [ ] API adapter: `updatePublishedPlan(planId, versionToken, changes)`
- [ ] Accessibility: locked days announced
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_EDIT_PAST_LOCKED | Past days can't be changed | locked day |
| TRAINER_EDIT_LOCK_ARIA | {day} is locked | aria |
| TRAINER_EDIT_MARKED_TODAY_NOTICE | Today's marked exercise keeps its marking. The change starts tomorrow. | notice |
| TRAINER_EDIT_START_LOCKED | The start date can't be changed after the plan has started. | helper |
| TRAINER_EDIT_WEEKS_MIN_ERROR | The plan can't be shorter than the weeks already started. | error |
| TRAINER_EDIT_SAVE_BUTTON | Save changes | button |
| TRAINER_EDIT_SAVED_TOAST | Plan updated | toast |
| TRAINER_EDIT_NO_CHANGES | There are no changes to save. | info |
| TRAINER_EDIT_DATE_CHANGED_CONFIRM | The date changed while you were editing. Past days can't be saved. Save the rest? | confirm |
| TRAINER_PUSH_PLAN_UPDATED | Your trainer updated your plan | patient push (exact text) |
| existing: TRAINER_BUILDER_STALE_ERROR, TRAINER_BUILDER_RELOAD_BUTTON (TRN-019) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-020-01 | E2E | P0 | Plan running; today Thu of W2 | Open Edit | Mon–Wed of W2 and W1 locked; Thu onwards editable | AC-1 |
| TC-TRN-020-02 | API | P0 | Thu Squat 3x10 marked by patient; change to 4x12 | Save | Marking unchanged; today target still 3x10; Fri shows 4x12; notice shown | AC-2 |
| TC-TRN-020-03 | API | P0 | Thu Plank unmarked; change to 45 min | Save | Today shows 45 min | AC-3 |
| TC-TRN-020-04 | API | P1 | Marked exercise deleted | Save | Today still shows it and counts; gone from Fri | AC-4 |
| TC-TRN-020-05 | API | P1 | Thu rest-day switch with marked exercises | Save | Today unchanged; rest from Fri | AC-5 |
| TC-TRN-020-06 | Unit | P1 | Plan in week 3 of 4 | Reduce weeks to 2 / 3 | 2 blocked; 3 allowed | AC-6 |
| TC-TRN-020-07 | E2E | P0 | Any change | Save | One push "Your trainer updated your plan"; audit present; version 2 stored | AC-7 |
| TC-TRN-020-08 | E2E | P1 | No change | Save | "There are no changes to save."; no push | AC-7 |
| TC-TRN-020-09 | API | P0 | Admin edited after load | Save | 409 stale message; edits kept in form | AC-8 |
| TC-TRN-020-10 | API | P1 | Two tabs, edit both | Save tab 1 then tab 2 | Tab 2 stale error | AC-9 |
| TC-TRN-020-11 | API | P0 | Markings for the plan | Edit and save | Marking hash identical | AC-10 |
| TC-TRN-020-12 | Unit | P1 | Fake clock crosses midnight during edit; change on yesterday-now-past day | Save | Server rejects past day; confirm for rest | AC-11 |
| TC-TRN-020-13 | Authz | P0 | Unassigned patient | PUT plan | 404; denied audit | AC-7 |
| TC-TRN-020-14 | E2E | P2 | 375 / 768 viewports | Open Edit | Lock icons with text | AC-12 |
| TC-TRN-020-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Status transition notes** — UAT must include the "marked today then edited" scenario with the product owner.

## Progress (2026-12-24)
- Built: a published plan opens for editing: days before the ERP's editable date are locked ('Past days can't be changed'), start date and weeks are fixed, Save changes sends only days from that date with the row ids, 'Nothing changed' when the ERP changed nothing, stale save keeps the trainer's edits and offers Reload. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
