# TRN-018 — Copy and reuse

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-017 |
| FRD reference | Gym_Trainer.txt 5.4 |

**Description** — Copy a day to other days of the same week or all weeks; copy a week to other weeks; optional "Increase by" (+reps / +kg) applied to every exercise of the copied week(s).

**Scope** — In: dialogs, copy logic, increase logic, limits, undo of last copy. Out: copying between patients (TRN-014).

**Acceptance criteria**
- AC-1 "Copy day to" lets the trainer pick target days in the same week or "All weeks" (same weekday in every other week); the copy replaces target days' focus and exercises after a confirmation that lists affected days.
- AC-2 "Copy week to" lets the trainer pick one or more other weeks (e.g. copy W1 to W2–W4); target weeks are replaced after confirmation.
- AC-3 "Increase by" is optional and offers Reps (+0 to +20 in steps of 1) and Weight (+0 to +20 kg in steps of 0.5; default presets +2.5) ASSUMPTION - FRD gives examples '+1 rep', '+2.5 kg' only; confirm.
- AC-4 Increase applies only to copied rows: reps to Sets × reps, Sets × reps + weight and Reps only rows; weight to Sets × reps + weight rows only; Duration rows unchanged.
- AC-5 Boundaries: a result above 200 reps is capped at 200 and above 300 kg capped at 300; the dialog shows "{count} exercises reached the limit and were capped." The source week is never changed.
- AC-6 Copying never copies onto past days of a published plan (see TRN-020); those days are shown disabled.
- AC-7 Rest days copy as rest days; the 15-exercise limit holds (copy of a valid day is always valid).
- AC-8 "Undo copy" restores the previous state until the next edit.
- AC-9 Phone/tablet: dialogs usable, week/day checkboxes >= 44 px.

**Checklist**
- [ ] Dev (pure `copyDay`, `copyWeek`, `increaseBy` functions)
- [ ] Labels
- [ ] Authorization (plan scope)
- [ ] Audit: with save
- [ ] Notifications: N/A
- [ ] API adapter: none (client state, server revalidates on save)
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_COPY_DAY_BUTTON | Copy day to | button |
| TRAINER_COPY_WEEK_BUTTON | Copy week to | button |
| TRAINER_COPY_DAY_TITLE | Copy {day} to | dialog |
| TRAINER_COPY_WEEK_TITLE | Copy week {week} to | dialog |
| TRAINER_COPY_ALL_WEEKS | All weeks | option |
| TRAINER_COPY_TARGETS_ERROR | Choose at least one place to copy to. | error |
| TRAINER_COPY_REPLACE_CONFIRM | This replaces {targets}. Continue? | confirm |
| TRAINER_COPY_INCREASE_LABEL | Increase by (optional) | field |
| TRAINER_COPY_INCREASE_REPS | + reps | field |
| TRAINER_COPY_INCREASE_KG | + kg | field |
| TRAINER_COPY_INCREASE_HELPER | Applies to the copied rows only. | helper |
| TRAINER_COPY_CAPPED_NOTICE | {count} exercises reached the limit and were capped. | notice |
| TRAINER_COPY_DISABLED_PAST | Past days can't be changed | disabled reason |
| TRAINER_COPY_CONFIRM_BUTTON | Copy | button |
| TRAINER_COPY_DONE_TOAST | Copied | toast |
| TRAINER_COPY_UNDO_BUTTON | Undo copy | toast action |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-018-01 | Unit | P0 | W1 Mon Lower body 4 exercises | Copy Mon to W1 Wed, Fri | Wed, Fri equal Mon; Mon unchanged | AC-1 |
| TC-TRN-018-02 | Unit | P1 | Same | Copy Mon to All weeks | Mon of W2..W4 equal W1 Mon | AC-1 |
| TC-TRN-018-03 | Unit | P0 | W1 complete, W2 has different data | Copy W1 to W2–W4 | All three replaced after confirm | AC-2 |
| TC-TRN-018-04 | Unit | P0 | Rows: Squat 3x10@20 kg, Plank 30 min, Pushups 3x15 | Copy W1->W2 with +1 rep, +2.5 kg | Squat 3x11@22.5; Pushups 3x16; Plank unchanged; W1 unchanged | AC-3, AC-4 |
| TC-TRN-018-05 | Unit | P0 | Row 200 reps @ 299 kg | Increase +1 rep, +2.5 kg | 200 and 300 (capped); notice count 1 | AC-5 |
| TC-TRN-018-06 | Unit | P1 | Row 199 reps @ 297.5 | +1 rep, +2.5 kg | 200 and 300 exactly; no cap notice | AC-5 |
| TC-TRN-018-07 | Component | P1 | Published plan, today Wed | Open copy dialog | Past days disabled | AC-6 |
| TC-TRN-018-08 | Unit | P1 | Rest day | Copy | Targets become rest days | AC-7 |
| TC-TRN-018-09 | E2E | P1 | After a copy | Undo copy | Previous state restored | AC-8 |
| TC-TRN-018-10 | E2E | P2 | 375 / 768 viewports | Copy week | Dialog usable | AC-9 |
| TC-TRN-018-11 | Component | P1 | No target selected | Press Copy | "Choose at least one place to copy to." | AC-1 |
| TC-TRN-018-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: Copy day (to chosen days or all weeks) and Copy week (to chosen weeks), past days locked on a published plan, Increase reps by and Increase weight by, the list of what will be replaced, Undo copy. The copy is done by the ERP. Deviation: the ERP refuses an over-range increase with an error instead of capping it, so the dialog caps the entry at 20 and shows an error if the ERP still refuses. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

## Fix (2026-12-28)
- A browser error report from `/patients/:id/plan` ("TypeError") was traced to the builder reading the patient's plans as a plain list while the route answers `{ plans: [...] }`, so `plans.some` failed as soon as the page loaded. The test mocks used the wrong shape and hid it. Fixed in the builder (also the "start from another patient's plan" list) and in the trainer's patient page (where the same mistake silently left the plan buttons without plans); mocks now use the real shape, and TC-TRN-018-30 fails on the old code with the exact error. The other trainer screens' answers were checked against their routes and match. Not checked in a browser.

