# TRN-010 — Personal Plan tab and Copy into plan

| Field | Value |
| ----- | ----- |
| Epic | T3 My Patients and workout page |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P2 |
| Initial status | IN PROGRESS |
| Blocked by | none (Personal plan on/off defaults to On, OD-8) |
| Depends on | TRN-007, TRN-015, TRN-017 |
| FRD reference | Gym_Trainer.txt 4.4; m1.txt 5 |

**Description** — View-only list of the patient's own routine by day (exercise, days, targets per set, duration, note) and a "Copy into plan" action that adds a personal exercise to a chosen day of the trainer plan (draft or editable published plan).

**Scope** — In: view, copy dialog (choose plan week and day), mapping personal targets to plan row fields. Out: editing the personal plan (never allowed).

**Acceptance criteria**
- AC-1 Each personal exercise shows name, days (e.g. "Mon · Wed · Fri" or "Every day"), targets per set (e.g. "Set 1: 12 reps · 5 kg"), duration and note; no edit or delete controls exist.
- AC-2 "Copy into plan" opens a dialog to pick plan week and day; rest days, past days and days already holding 15 exercises are disabled with a reason.
- AC-3 On confirm, a row is added to the selected day with tracking from the library, sets = number of target rows, reps = first row's reps (kept within 1–200), weight = first row's weight when the exercise tracks weight, duration copied, note copied (cut to 300 characters with a notice). Past markings are untouched.
- AC-4 If no plan is open or running, the action opens Create plan with the exercise queued; if the exercise is no longer active in the library the copy is refused with a message.
- AC-5 When Super-admin switched the personal plan off, the tab is hidden; when the patient has none: "This patient hasn't added a personal workout plan."
- AC-6 Copy into a published plan follows TRN-020 rules (today and future only) and the "Your trainer updated your plan" push fires on save there.
- AC-7 Phone/tablet usable; dialog is full screen on phone.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization (view-only; copy writes only to the trainer plan)
- [ ] Audit: plan change audited under TRN-019/020
- [ ] Notifications (via TRN-020)
- [ ] API adapter (`getPersonalPlan`)
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_PERSONAL_TITLE | Personal plan | tab heading |
| TRAINER_PERSONAL_HELPER | The patient's own routine. You can view it but not change it. | helper |
| TRAINER_PERSONAL_DAYS_EVERY | Every day | days |
| TRAINER_PERSONAL_SET_LINE | Set {n}: {reps} reps · {weight} kg | target |
| TRAINER_PERSONAL_DURATION_LINE | {minutes} min | duration |
| TRAINER_PERSONAL_NOTE_LABEL | Patient's note | note |
| TRAINER_PERSONAL_COPY_BUTTON | Copy into plan | button |
| TRAINER_PERSONAL_COPY_TITLE | Copy {exercise} into plan | dialog |
| TRAINER_PERSONAL_COPY_WEEK_LABEL | Week | dialog |
| TRAINER_PERSONAL_COPY_DAY_LABEL | Day | dialog |
| TRAINER_PERSONAL_COPY_REASON_REST | Rest day | disabled reason |
| TRAINER_PERSONAL_COPY_REASON_FULL | Day already has 15 exercises | disabled reason |
| TRAINER_PERSONAL_COPY_REASON_PAST | Past day | disabled reason |
| TRAINER_PERSONAL_COPY_CONFIRM_BUTTON | Add to plan | dialog |
| TRAINER_PERSONAL_COPY_TOAST | {exercise} added to {day} | toast |
| TRAINER_PERSONAL_COPY_NOTE_TRIMMED | The note was shortened to 300 characters. | notice |
| TRAINER_PERSONAL_COPY_INACTIVE_ERROR | This exercise is no longer active in the library. | error |
| TRAINER_PERSONAL_EMPTY | This patient hasn't added a personal workout plan. | empty |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-010-01 | Component | P1 | Personal "Brisk walking" Mon/Wed/Fri 3x12 | Render | Days "Mon · Wed · Fri"; set lines; no edit/delete | AC-1 |
| TC-TRN-010-02 | Component | P1 | W1 Tue rest, W1 Wed with 15 exercises | Open copy dialog | Tue "Rest day", Wed "Day already has 15 exercises" disabled | AC-2 |
| TC-TRN-010-03 | E2E | P0 | Draft plan, Mon has 3 exercises | Copy "Cycling 30 min" to W1 Mon | Row 4 appears with duration 30 min, tracking Duration | AC-3 |
| TC-TRN-010-04 | Unit | P1 | Note of 320 characters | Copy | Stored 300; notice shown | AC-3 |
| TC-TRN-010-05 | E2E | P1 | No plan | Copy | Create plan opens with queued exercise | AC-4 |
| TC-TRN-010-06 | API | P1 | Library exercise archived | Copy | Refused with inactive message | AC-4 |
| TC-TRN-010-07 | Component | P2 | Setting off; patient with none | Render | Tab hidden; empty text | AC-5 |
| TC-TRN-010-08 | Authz | P0 | Direct write to personal plan API | Send | 403/405; personal plan unchanged | AC-1 |
| TC-TRN-010-09 | API | P1 | Published plan; past day via API | Send | Rejected; only today and future accepted | AC-6 |
| TC-TRN-010-10 | E2E | P2 | 375 and 768 viewports | Use dialog | Usable, full screen on phone | AC-7 |
| TC-TRN-010-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: the Personal Plan tab (the ERP's read-only list: exercise, days, targets, duration, note, added and changed dates, 'Removed by patient') now has Copy into plan on each current exercise (trainers with `workout_plan.edit`). The dialog lets you choose the plan (draft or running/queued), week and day; rest days, past days and days with 15 exercises are disabled with the reason. Confirm opens the plan builder with the exercise added to that day as an unsaved row (library tracking, sets, reps kept within 1–200, weight, duration, note cut to 300 characters with a notice); an exercise no longer active in the library is refused with a message. With no open or running plan it opens Create plan with the exercise queued on week 1, day 1. Deviation: the row is added in the builder for review and saved there (draft save or Save changes), not written straight from the dialog; AC-5's hidden tab when Super-admin switched the personal plan off is a note on the tab instead (the ERP still returns what the patient added). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
