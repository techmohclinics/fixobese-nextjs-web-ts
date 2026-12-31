# TRN-013 — New exercise

| Field | Value |
| ----- | ----- |
| Epic | T4 Exercise library |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-012, TRN-030, FND-017 (submit safety) |
| FRD reference | Gym_Trainer.txt 5.3 (+ New exercise), 7; DEVELOPMENT_PLAN 2 |

**Description** — Form (dialog) to add an exercise with name, body part, type, tracking and default target. Used from the library and inline from the plan builder (TRN-016). Saved with "Added by <trainer>" and visible to Admin/Support. The trainer cannot edit or deactivate an exercise added by someone else; Admin/Super-admin alone decide "Shown to patients".

**Scope** — In: form, uniqueness validation, own-exercise edit rules, permissions. Out: archiving/visibility switches (Admin).

**Acceptance criteria**
- AC-1 Fields: Name (mandatory, unique case-insensitive across the library, 1–80 characters ASSUMPTION - FRD gives no maximum, confirm), Body part (mandatory, from master), Type (mandatory, from master), Tracking (mandatory: Sets × reps, Sets × reps + weight, Reps only, Duration), Default target (shape follows tracking and uses TRN-017 limits).
- AC-2 Given a name that already exists ("Goblet Squat" vs "goblet squat "), Then "An exercise with this name already exists." appears under Name and nothing is saved.
- AC-3 Given a valid form, When Save, Then the exercise is stored with "Added by <trainer name>", is visible to Admin/Support, is NOT shown to patients by default, and the trainer sees a success toast only after server confirmation.
- AC-4 Given Default target out of range (Sets 11, Reps 201, Weight 300.1, Duration 5 h 1 min or 0 min), Then the same messages as TRN-017 appear and the form is not saved.
- AC-5 Double submit (two clicks within 1 s) creates one exercise (FND-017 idempotency key).
- AC-6 The trainer may edit or deactivate only exercises Added by themselves; for another author's exercise the controls are absent and a direct API call returns 403 (audited). Editing own exercise never changes "Shown to patients".
- AC-7 "Shown to patients" is read-only for the trainer everywhere; any attempt to set it is rejected with 403.
- AC-8 Opened inline from the builder, the saved exercise is immediately selectable and added to the day (TRN-016).
- AC-9 Phone/tablet: full-screen form, fields >= 44 px, keyboard type numeric for numbers.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: author-only edit; visibility field server-protected
- [ ] Audit: create/edit/deactivate with actor, role, exercise id, timestamp
- [ ] Notifications: N/A (Admin visibility is a list; no alert defined in FRD)
- [ ] API adapter: `createExercise`, `updateOwnExercise`, `deactivateOwnExercise`
- [ ] Accessibility: labels, error association, focus on first error
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_EXERCISE_FORM_TITLE | New exercise | dialog |
| TRAINER_EXERCISE_FORM_EDIT_TITLE | Edit exercise | dialog (own only) |
| TRAINER_EXERCISE_NAME_LABEL | Exercise name | field |
| TRAINER_EXERCISE_NAME_ERROR_REQUIRED | Enter an exercise name. | error |
| TRAINER_EXERCISE_NAME_ERROR_DUPLICATE | An exercise with this name already exists. | error |
| TRAINER_EXERCISE_NAME_ERROR_LENGTH | Exercise name can be at most 80 characters. | error |
| TRAINER_EXERCISE_BODY_PART_LABEL | Body part | field |
| TRAINER_EXERCISE_BODY_PART_ERROR | Choose a body part. | error |
| TRAINER_EXERCISE_TYPE_LABEL | Type | field |
| TRAINER_EXERCISE_TYPE_ERROR | Choose a type. | error |
| TRAINER_EXERCISE_TRACKING_LABEL | Tracking | field |
| TRAINER_EXERCISE_TRACKING_ERROR | Choose how this exercise is tracked. | error |
| TRAINER_EXERCISE_DEFAULT_TARGET_LABEL | Default target | field |
| TRAINER_EXERCISE_ADDED_BY_NOTE | This exercise will be saved as added by {trainer}. Admin decides whether patients can see it. | helper |
| TRAINER_EXERCISE_SAVE_TOAST | Exercise added | toast |
| TRAINER_EXERCISE_UPDATE_TOAST | Exercise updated | toast |
| TRAINER_EXERCISE_DEACTIVATE_BUTTON | Deactivate | button (own only) |
| TRAINER_EXERCISE_DEACTIVATE_CONFIRM | Deactivate {exercise}? It will no longer appear in new plans. Existing plans are not changed. | confirm |
| TRAINER_EXERCISE_DEACTIVATED_TOAST | Exercise deactivated | toast |
| TRAINER_EXERCISE_NOT_OWNER_ERROR | You can only change exercises you added. | error |
| TRAINER_EXERCISE_SAVE_ERROR | We couldn't save this exercise. Try again. | error |
| existing: COMMON_BUTTON_SAVE, COMMON_BUTTON_CANCEL; target field errors from TRN-017 | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-013-01 | E2E | P0 | "Goblet Squat" absent | Fill Goblet Squat, Legs, Strength, Sets × reps + weight, 3x12 at 10 kg, Save | Toast "Exercise added"; row shows Added by trainer; Shown to patients "No" | AC-1, AC-3 |
| TC-TRN-013-02 | Component | P0 | "Goblet Squat" exists | Enter "goblet squat " | "An exercise with this name already exists."; no API create | AC-2 |
| TC-TRN-013-03 | Unit | P1 | Name 80 / 81 characters; empty | Validate | 80 passes; 81 and empty fail with their messages | AC-1 |
| TC-TRN-013-04 | Unit | P0 | Default target Sets 10/11, Reps 200/201, Weight 300/300.1, Duration 1 min/0 min/5 h/5 h 1 min | Validate | Min and max pass; max+1 fail (see TRN-017 messages) | AC-4 |
| TC-TRN-013-05 | API | P0 | Valid form | Click Save twice quickly | One record created | AC-5 |
| TC-TRN-013-06 | Authz | P0 | Exercise Added by Admin | Trainer PATCH and deactivate via API | 403 each, audited; UI has no controls | AC-6 |
| TC-TRN-013-07 | Authz | P0 | Trainer-owned exercise | PATCH shownToPatients=true | 403; value unchanged | AC-7 |
| TC-TRN-013-08 | E2E | P1 | Builder open | + New exercise inline, save | Selectable in picker and added to day | AC-8 |
| TC-TRN-013-09 | E2E | P1 | Own exercise | Edit then Deactivate | Updated; deactivated; excluded from picker; existing plans keep it | AC-6 |
| TC-TRN-013-10 | E2E | P2 | 375 / 768 viewports | Open form | Full-screen; numeric keypad on numbers | AC-9 |
| TC-TRN-013-11 | API | P1 | Server 500 | Save | Error "We couldn't save this exercise. Try again."; form data kept | AC-3 |
| TC-TRN-013-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Open question** — Name maximum length not in FRD; 80 is an assumption (OD-new: confirm with Admin FRD).

## Progress (2026-12-24)
- Built: + New exercise on the library and in the plan builder's picker (shown with `exercise.add`); fields name (at most 60 characters, the ERP's limit, not the card's 80), body part (active ones from the ERP), type, tracking, default target by tracking with the builder's limits, and one image (mandatory in the ERP: JPG, PNG, GIF or WebP up to 10 MB, uploaded through the portal's server). Saved active, added by the signed-in trainer, not shown to patients (the ERP decides); the toast follows the ERP's answer; from the builder it is added to the day at once. Deviations: no edit or deactivate for the trainer (the ERP lets only an Admin change an exercise after it is added, so AC-6/7 are the ERP's rule and there are no controls); no double-submit protection from a key (the ERP has none: a retry gets 'name already exists'). Open question for the ERP: whether trainers may edit their own exercises (the card assumed yes). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

## Update (2026-12-29)
- The ERP's `add_exercise` takes an Idempotency-Key (answer 58): the route needs one (400 without) and passes it on; the form makes one for each Save tap. Test TC-TRN-013-23. The "name already exists" handling stays for a real duplicate. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
