# TRN-024 — Mark all as planned and Save as marked

| Field | Value |
| ----- | ----- |
| Epic | T6 Marking |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none (adapter stub); real data needs OD-1 |
| Depends on | TRN-023, TRN-027, TRN-029, TRN-030, FND-015, FND-017 |
| FRD reference | Gym_Trainer.txt 6, 6.1; m1.txt 4.3, 4.4, 7 |

**Description** — "Mark all as planned" ticks every set with the target values; "Save as marked" saves an exercise as done with the trainer as "Marked by" and the current date and time. If the patient had already marked it, the trainer's values replace the patient's and the patient's version stays in history. The patient app then shows the "Marked by trainer" tag and banner.

**Scope** — In: both actions, per-exercise save, replacement and history, double submit, patient-facing effects, audit. Out: undo (TRN-025), dates (TRN-026).

**Acceptance criteria**
- AC-1 "Mark all as planned" (per exercise, and "Mark all exercises as planned" for the day) sets every set row to the target values and ticks it; for sets already edited it overwrites with target values after confirmation if any value differs ("Replace your changes with the planned values?").
- AC-2 "Save as marked" requires at least one ticked set; otherwise the error "Tick at least one set to save it as marked." appears and nothing is saved.
- AC-3 On save the exercise is stored as Done with "Marked by: {trainer name}" (role trainer) and the server timestamp in the clinic timezone, the ticked sets with values, and unticked sets are not stored as done.
- AC-4 Given the patient already marked the exercise, When the trainer saves, Then the trainer's values replace the patient's for display and progress; the patient's entry stays in history (visible in TRN-008 drawer) with its original time; one active marking per exercise per date remains.
- AC-5 The patient app shows the orange "Marked by trainer" tag and a banner (mobile text "Your trainer marked this at the gym" per m1.txt; the Trainer FRD says "Your trainer ticked this at the gym"; ONE shared label key is used - OD-new: BA picks, default m1.txt wording) with date and time. The portal triggers the event; delivery is the backend's.
- AC-6 Day progress updates immediately after save (TRN-027) and the Today list/ring reflects it on next load.
- AC-7 Partial save (some sets ticked) shows the toast "Saved as marked"; all sets ticked shows "Exercise saved as marked"; saving the last unmarked trainer exercise of the day shows "All exercises for today are marked."
- AC-8 Double submit (double tap, retry after timeout) creates one marking; a duplicate request returns the existing result.
- AC-9 Mark/replace after plan edit follows the version that was in force that date (TRN-020).
- AC-10 Scope revoked or plan ended before save: save fails with the matching message and nothing is stored (TRN-002).
- AC-11 Network failure keeps the ticks on screen with "We couldn't save. Your ticks are still here. Try again." and never shows success.
- AC-12 An audit record (actor, role, patient id, exercise, date, action mark/replace, UTC timestamp; no health detail beyond ids) is stored.
- AC-13 Phone/tablet: actions are in a sticky bar; buttons >= 48 px; no accidental double tap (disabled while saving).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: scope, date window, role
- [ ] Audit: mark, replace, denied
- [ ] Notifications: patient tag/banner event (TRN-029)
- [ ] API adapter: `saveMarking` with idempotency key, `getMarkingHistory`
- [ ] Accessibility: live region for save result
- [ ] Responsive: phone and tablet
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_MARK_ALL_PLANNED_BUTTON | Mark all as planned | button |
| TRAINER_MARK_ALL_DAY_BUTTON | Mark all exercises as planned | button |
| TRAINER_MARK_REPLACE_VALUES_CONFIRM | Replace your changes with the planned values? | confirm |
| TRAINER_MARK_SAVE_BUTTON | Save as marked | button |
| TRAINER_MARK_SAVING | Saving... | state |
| TRAINER_MARK_TICK_ERROR | Tick at least one set to save it as marked. | error |
| TRAINER_MARK_SAVED_TOAST | Saved as marked | toast (partial) |
| TRAINER_MARK_SAVED_ALL_TOAST | Exercise saved as marked | toast (all sets) |
| TRAINER_MARK_DAY_COMPLETE_TOAST | All exercises for today are marked. | toast |
| TRAINER_MARK_REPLACES_PATIENT_NOTE | This replaces the patient's entry. Their entry stays in the history. | helper |
| TRAINER_MARK_PATIENT_ENTRY_INFO | {patient} marked this on {date} at {time}. | info |
| TRAINER_MARK_SAVE_ERROR | We couldn't save. Your ticks are still here. Try again. | error |
| TRAINER_MARK_ASSIGNMENT_ENDED | This patient is no longer assigned to you. | existing TRAINER_SCOPE_NOT_ASSIGNED_ERROR |
| TRAINER_MARK_PATIENT_TAG | Marked by trainer | patient app tag (exact text) |
| TRAINER_MARK_PATIENT_BANNER | Your trainer marked this at the gym | patient banner (m1.txt wording; confirm vs FRD "ticked") |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-024-01 | E2E | P0 | Squat 3x10 @ 20 kg, rows edited to 8 reps | Mark all as planned | Confirm; all rows 10 and 20 kg ticked | AC-1 |
| TC-TRN-024-02 | E2E | P0 | No ticks | Save as marked | Error "Tick at least one set to save it as marked."; no API call | AC-2 |
| TC-TRN-024-03 | E2E | P0 | Tick set 1 only | Save | Toast "Saved as marked"; status Marked by you; time shown; unticked sets not stored | AC-3, AC-7 |
| TC-TRN-024-04 | API | P0 | Patient marked Squat 2 sets at 09:10 | Trainer saves 3 sets at 11:20 | Active marking trainer's 3 sets; history holds patient entry 09:10; one active marking | AC-4 |
| TC-TRN-024-05 | API | P0 | Trainer saved | Read patient-app contract | Tag text "Marked by trainer" and banner with 11:20 | AC-5 |
| TC-TRN-024-06 | Unit | P0 | 3 of 4 done then 4th saved | Progress | 75% -> 100%; blue ring | AC-6, AC-7 |
| TC-TRN-024-07 | API | P0 | Save request x2 with same key | Send | One marking; same response | AC-8 |
| TC-TRN-024-08 | E2E | P1 | Plan edited today (TRN-020) | Mark | Uses today's version | AC-9 |
| TC-TRN-024-09 | Authz | P0 | Assignment revoked | Save | Fails with not-assigned message; nothing stored | AC-10 |
| TC-TRN-024-10 | E2E | P0 | Network offline mid-save | Save | Error text; ticks remain; no success toast | AC-11 |
| TC-TRN-024-11 | API | P1 | Valid save | Check audit | Record with actor, role, ids, UTC time | AC-12 |
| TC-TRN-024-12 | E2E | P0 | Viewport 375 and 768; touch | Mark and save quickly with double tap | Button disabled while saving; one marking; bar sticky | AC-13, AC-8 |
| TC-TRN-024-13 | Unit | P1 | Last unmarked trainer exercise | Save | "All exercises for today are marked." | AC-7 |
| TC-TRN-024-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Status transition notes** — UAT with the mobile team to confirm banner wording and replacement display on the patient app.

## Progress (2026-12-24)
- Built: "Save as marked" per exercise (needs a tick; the ERP stores the trainer as marker and the time, replaces the patient's entry and keeps theirs in the history; one marking per exercise per date), "Mark all as planned" per exercise and "Mark all exercises as planned" for the day (they tick every set with the target values; a question first if you had typed other values; nothing is sent until Save), toasts "Saved as marked", "Exercise saved as marked" (all sets ticked) and "All exercises for this day are marked." (last trainer exercise), a failed save keeps the ticks with "We couldn't save. Your ticks are still here. Try again.", a changed plan and a same-moment save have their own messages, and buttons are disabled while saving. Tests TC-TRN-024-01, 02, 03, 11, 12 and TC-TRN-024-30.
- Differences from the card, all from the ERP: it has no Idempotency-Key on marking (ERP question 53), so a double tap is stopped on screen only; no notification is sent to the patient (question 53); the audit record is the ERP's (`exercise.marked` / `exercise.changed`). Day-level "Mark all" only ticks the screen; each exercise is still saved with its own button.
- Not checked in a browser or against the real ERP.

## Update (2026-12-29)
- The ERP's `mark_exercise` takes an Idempotency-Key (answer 53): the route now needs an `Idempotency-Key` header (a 400 without one) and sends it on to the ERP; the screen makes a new key for each tap (marking and undo toggle, so a reused key would return the old answer and change nothing). Test TC-TRN-024-31. The "no Idempotency-Key" difference above no longer applies. Window: the day's `can_mark` and the 422 on `fields.date` were already handled; `window_days` is not read (the ERP offered it as a small extra; the screen does not need it yet). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
