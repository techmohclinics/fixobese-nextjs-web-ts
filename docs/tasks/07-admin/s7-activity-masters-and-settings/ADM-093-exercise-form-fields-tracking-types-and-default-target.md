# ADM-093 — Exercise form: fields, tracking types and default target validations

| Field | Value |
| ----- | ----- |
| Epic | S7 Activity masters and settings |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 (exercise, body part and workout focus masters not built; capability `masters.exercises` exists but no endpoint is documented) |
| Depends on | ADM-092, FND-017, TRN-013 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 5.1 |

**Description** — Add/edit form. Exercise (mandatory, max 60, unique not case-sensitive), Body part (mandatory, from the Body parts master), Type (mandatory: Cardio, Strength, Core, Mobility), Tracking (mandatory; 'Sets × reps + weight' = Reps and Kg per set; 'Sets × reps' = reps per set, Kg shown as '–'; 'Reps only' = one total, e.g. 'Skipping · 60 reps'; 'Duration' = hours and minutes, e.g. 'Cycling · 30 min'), Default target (sets 1-10, reps 1-200, weight 0-300 kg with one decimal, duration 1 minute to 5 hours; only the inputs that the tracking type uses are shown), Equipment (optional, max 60), Description (optional, max 500, shown on the app's exercise detail), Demo video link (optional, valid https link, shown as 'Watch how'), Shown to patients (default on for Cardio and Mobility, off for Strength and Core), Status (Active/Inactive). Optimistic concurrency per masters pattern (send the token; stale = conflict), to be confirmed with B19. Trainers adding from the plan builder use TRN-013 and cannot edit others' exercises.

Open question 58: the FRD says 'YouTube link' but the validation says 'a valid https link'; any https link is accepted unless BA restricts it. Open question 59: 'Shown to patients' defaults by type apply only when creating; are they re-applied when the type is changed on edit? Assumed no.

**Scope** — In: Dialog/page form, conditional default-target inputs, validations, uniqueness, save and conflict handling. Out: List (ADM-092).

**Acceptance criteria**
- AC-1 Given Exercise is empty, over 60 characters or equals an existing name ignoring case, Then an inline error is shown and Save is disabled (server uniqueness error mapped to the same message).
- AC-2 Given Body part, Type and Tracking are not chosen, Then each shows the mandatory error and Save is disabled.
- AC-3 Given Tracking 'Sets × reps + weight', Then default Sets, Reps and Weight inputs are shown; 'Sets × reps' shows Sets and Reps; 'Reps only' shows Reps; 'Duration' shows hours and minutes.
- AC-4 Given values out of range (sets 0 or 11, reps 0 or 201, weight above 300 or two decimals, duration below 1 minute or above 5 hours), Then an inline error is shown.
- AC-5 Given Equipment over 60 or Description over 500 characters, Then an inline error is shown; both are optional.
- AC-6 Given Demo video link that is not an https link, Then an inline error is shown; empty is accepted.
- AC-7 Given a new exercise of type Cardio or Mobility, Then 'Shown to patients' defaults on; Strength or Core defaults off.
- AC-8 Given Save, Then success is shown only after the ERP confirms; a stale token shows the conflict message and reloads.
- AC-9 Given a user without `masters.exercises`, Then the form is not reachable and the server refuses writes with 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_EXERCISE_FORM_TITLE_NEW | New exercise | Title |
| ADMIN_EXERCISE_FORM_TITLE_EDIT | Edit exercise | Title |
| ADMIN_EXERCISE_NAME_LABEL | Exercise | Field |
| ADMIN_EXERCISE_NAME_PLACEHOLDER | Bulgarian Split Squat | Placeholder |
| ADMIN_EXERCISE_NAME_ERROR | Enter a unique exercise name of up to 60 characters. | Validation |
| ADMIN_EXERCISE_BODY_PART_LABEL | Body part | Field |
| ADMIN_EXERCISE_TYPE_LABEL | Type | Field |
| ADMIN_EXERCISE_TYPE_CARDIO | Cardio | Option |
| ADMIN_EXERCISE_TYPE_STRENGTH | Strength | Option |
| ADMIN_EXERCISE_TYPE_CORE | Core | Option |
| ADMIN_EXERCISE_TYPE_MOBILITY | Mobility | Option |
| ADMIN_EXERCISE_TRACKING_LABEL | Tracking | Field |
| ADMIN_EXERCISE_TRACKING_SETS_REPS_WEIGHT | Sets × reps + weight | Option |
| ADMIN_EXERCISE_TRACKING_SETS_REPS | Sets × reps | Option |
| ADMIN_EXERCISE_TRACKING_REPS_ONLY | Reps only | Option |
| ADMIN_EXERCISE_TRACKING_DURATION | Duration | Option |
| ADMIN_EXERCISE_DEFAULT_LABEL | Default target | Section |
| ADMIN_EXERCISE_SETS_LABEL | Sets | Field |
| ADMIN_EXERCISE_REPS_LABEL | Reps | Field |
| ADMIN_EXERCISE_WEIGHT_LABEL | Weight (kg) | Field |
| ADMIN_EXERCISE_HOURS_LABEL | Hours | Field |
| ADMIN_EXERCISE_MINUTES_LABEL | Minutes | Field |
| ADMIN_EXERCISE_SETS_ERROR | Enter sets from 1 to 10. | Validation |
| ADMIN_EXERCISE_REPS_ERROR | Enter reps from 1 to 200. | Validation |
| ADMIN_EXERCISE_WEIGHT_ERROR | Enter a weight from 0 to 300 kg with one decimal. | Validation |
| ADMIN_EXERCISE_DURATION_ERROR | Enter a duration from 1 minute to 5 hours. | Validation |
| ADMIN_EXERCISE_EQUIPMENT_LABEL | Equipment | Field |
| ADMIN_EXERCISE_EQUIPMENT_ERROR | Equipment can have at most 60 characters. | Validation |
| ADMIN_EXERCISE_DESCRIPTION_LABEL | Description | Field |
| ADMIN_EXERCISE_DESCRIPTION_ERROR | The description can have at most 500 characters. | Validation |
| ADMIN_EXERCISE_VIDEO_LABEL | Demo video link | Field |
| ADMIN_EXERCISE_VIDEO_ERROR | Enter a valid https link. | Validation |
| ADMIN_EXERCISE_SHOWN_LABEL | Shown to patients | Switch |
| ADMIN_EXERCISE_SHOWN_HELPER | When off, only trainers can use it. | Helper |
| ADMIN_EXERCISE_STATUS_LABEL | Status | Field |
| ADMIN_EXERCISE_REQUIRED_ERROR | This field is mandatory. | Validation |
| ADMIN_EXERCISE_SAVED_TOAST | Exercise saved | Toast after server OK |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-093-01 | Component | P0 | Empty, 61 chars, duplicate in other case | Type | Errors; Save disabled | AC-1 |
| TC-ADM-093-02 | Component | P0 | Empty selects | Touch | Mandatory errors | AC-2 |
| TC-ADM-093-03 | Component | P1 | Each tracking type | Select | Matching inputs shown | AC-3 |
| TC-ADM-093-04 | Unit | P0 | Boundary values | Validate | Errors per FRD ranges | AC-4 |
| TC-ADM-093-05 | Component | P1 | 501 chars; 61 chars | Type | Errors | AC-5 |
| TC-ADM-093-06 | Component | P1 | http://x; https://y; empty | Type | Error; ok; ok | AC-6 |
| TC-ADM-093-07 | Component | P1 | Type Cardio then Strength (new) | Select | On / off defaults | AC-7 |
| TC-ADM-093-08 | API | P0 | Valid; stale token | Save | Saved after OK; conflict on stale | AC-8 |
| TC-ADM-093-09 | Authz | P0 | No masters.exercises | Replay save | 403 | AC-9 |
| TC-ADM-093-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `activity_masters.save_exercise` (B19). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Form on `save_exercise`: default-target inputs follow the tracking, duration as hours and minutes sent as minutes, Shown to patients follows the type until touched (then the ERP default is used on add), field errors from the ERP land on the matching field, a stale `modified` shows the conflict message. Never deleted.
