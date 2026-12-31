# TRN-019 — Draft, Preview and Publish

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none (push delivery contract: TRN-029) |
| Depends on | TRN-017, TRN-029, TRN-030, FND-015, FND-017 |
| FRD reference | Gym_Trainer.txt 5.5; m1.txt 6.2, 8 |

**Description** — Save draft (hidden from patient, shown as "Draft" on My patients), Preview as the patient will see it, and Publish with full validation. A published plan becomes visible from its start date; until then the app keeps showing the previous state. The patient gets the push "Your new workout plan is ready".

**Scope** — In: save draft, preview (week tabs, day list, sample day), publish validation summary, overlap check, audit, push request, idempotent publish. Out: editing after publish (TRN-020).

**Acceptance criteria**
- AC-1 "Save draft" requires only Patient and Plan name; other incomplete data is allowed; the plan is not visible to the patient; My patients shows "Draft" (TRN-006); one draft per patient per plan; saved plans reopen exactly.
- AC-2 "Preview" shows week tabs W1..Wn, the day list ("Upper body · 5 exercises" / "Rest day · nothing assigned") and a sample day (first workout day) with exercise cards including target and "Note from your trainer"; read-only; no patient data is sent.
- AC-3 "Publish" validates: every workout day has a focus and at least one exercise; all mandatory exercise fields (TRN-017) are filled; Patient, Plan name, Start date (not past), weeks valid; no overlap with another published plan of the patient. Errors are listed in a summary ("{count} problems to fix") with links that jump to the first problem (week, day, row).
- AC-4 Given the start date has passed between draft save and publish, Then publish is blocked with the past-date error and the form offers a corrected default.
- AC-5 Given validation passes, When Publish is confirmed, Then the server stores the plan as published, the plan is visible in the app from the start date, the previous state remains until then, an audit record (actor, role, plan id, patient id, action publish, UTC timestamp) is written, and the success toast appears only after the server confirmed.
- AC-6 The patient gets push "Your new workout plan is ready" (follows patient's notification settings; always under the app bell); push failure never rolls back the publish; failure is retried and flagged for the trainer ("Plan published. The patient may not have been notified.").
- AC-7 Double click on Publish or two tabs publishing the same draft results in exactly one published plan (idempotency key; second request returns the existing result).
- AC-8 Concurrent change: if the draft was changed by Admin since opening, Publish is rejected with "This plan was changed by someone else. Reload to see the latest version." and nothing is published.
- AC-9 After publish the draft disappears from the draft list and the patient's status becomes Active (start date reached) or "Starts {date}".
- AC-10 Phone/tablet: preview layout switches to a patient-app-like column; publish summary is a sheet.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: scope; only author trainer, Admin/Support, Super-admin may publish
- [ ] Audit: save draft, publish, publish denied
- [ ] Notifications: patient push (TRN-029); trainer alert not needed
- [ ] API adapter: `saveDraft`, `publishPlan`, `getPlanVersion` (idempotency + version token)
- [ ] Accessibility: error summary focus, preview tabs
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_BUILDER_SAVE_DRAFT_BUTTON | Save draft | button |
| TRAINER_BUILDER_PREVIEW_BUTTON | Preview | button |
| TRAINER_BUILDER_PUBLISH_BUTTON | Publish | button |
| TRAINER_BUILDER_DRAFT_SAVED_TOAST | Draft saved | toast |
| TRAINER_BUILDER_DRAFT_ERROR_MIN | Choose a patient and enter a plan name to save a draft. | error |
| TRAINER_BUILDER_PREVIEW_TITLE | How {patient} will see this plan | preview heading |
| TRAINER_BUILDER_PREVIEW_SAMPLE_TITLE | Sample day: {day} | preview |
| TRAINER_BUILDER_PREVIEW_SUBTITLE | {start} – {end} · set by your personal trainer | preview (matches app) |
| TRAINER_BUILDER_PREVIEW_CLOSE | Back to editing | button |
| TRAINER_BUILDER_PUBLISH_CONFIRM_TITLE | Publish this plan? | dialog |
| TRAINER_BUILDER_PUBLISH_CONFIRM_BODY | {patient} will see it from {start} and will be notified. | dialog |
| TRAINER_BUILDER_ERRORS_SUMMARY | {count} problems to fix before publishing | summary |
| TRAINER_BUILDER_ERROR_DAY_NO_FOCUS | {week} {day}: choose a focus. | summary item |
| TRAINER_BUILDER_ERROR_DAY_NO_EXERCISE | {week} {day}: add at least one exercise. | summary item |
| TRAINER_BUILDER_ERROR_ROW_FIELDS | {week} {day}, {exercise}: fill in all required fields. | summary item |
| TRAINER_BUILDER_ERROR_OVERLAP | This plan overlaps the published plan "{plan}". | summary item |
| TRAINER_BUILDER_PUBLISHED_TOAST | Plan published | toast |
| TRAINER_BUILDER_PUBLISHED_NOT_NOTIFIED | Plan published. The patient may not have been notified. | warning toast |
| TRAINER_BUILDER_STALE_ERROR | This plan was changed by someone else. Reload to see the latest version. | error |
| TRAINER_BUILDER_RELOAD_BUTTON | Reload | button |
| TRAINER_PUSH_PLAN_READY | Your new workout plan is ready | patient push (exact text) |
| existing: ERR_NETWORK, ERR_SERVER, COMMON_BUTTON_CANCEL | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-019-01 | E2E | P0 | Patient + name only | Save draft | Toast "Draft saved"; My patients shows Draft; app (stub) shows nothing new | AC-1 |
| TC-TRN-019-02 | E2E | P1 | Draft | Reopen | All entered data intact | AC-1 |
| TC-TRN-019-03 | Component | P0 | 2-week plan | Preview | Tabs W1, W2; "Upper body · 5 exercises"; sample day shows note as "Note from your trainer" | AC-2 |
| TC-TRN-019-04 | Unit | P0 | Day with no focus; day with no exercise; row missing reps | Publish | Summary "3 problems to fix before publishing" with 3 linked items | AC-3 |
| TC-TRN-019-05 | API | P0 | Another published plan overlapping 14–27 Dec | Publish plan 20 Dec–2 Jan | 409; overlap message | AC-3 |
| TC-TRN-019-06 | Unit | P1 | Draft start 8 Dec; today 9 Dec | Publish | Past-date error; corrected default suggested | AC-4 |
| TC-TRN-019-07 | E2E | P0 | Valid plan start next Monday | Publish, confirm | Toast after server OK; status "Starts 14 Dec"; audit record present; app unchanged until 14 Dec | AC-5 |
| TC-TRN-019-08 | API | P0 | Push service fails | Publish | Plan published; warning toast; retry queued; no rollback | AC-6 |
| TC-TRN-019-09 | API | P0 | Valid draft | Click Publish twice / two tabs | One published plan; one push | AC-7 |
| TC-TRN-019-10 | API | P1 | Admin edited draft after load | Publish | 409 "This plan was changed by someone else. Reload to see the latest version." | AC-8 |
| TC-TRN-019-11 | E2E | P1 | Publish success | Check draft list and status | Draft gone; status Active/Starts | AC-9 |
| TC-TRN-019-12 | Authz | P0 | Unassigned patient | POST publish | 404; denied audit | AC-5 |
| TC-TRN-019-13 | E2E | P1 | 375 / 768 viewports | Preview and publish | Column preview; sheet summary | AC-10 |
| TC-TRN-019-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: Save draft (checks only what is entered), Preview (read only, with 'Note from your trainer'), Publish (every workout day needs a focus and an exercise, targets complete: a list of '{count} problems to fix' with links to each day; saves first when needed; confirm dialog; sent with an Idempotency-Key; the success message follows the ERP's answer). The ERP's errors (overlapping plan, no trainer assigned, stale copy, already published) have our own wording. Leaving with unsaved changes asks first. ERP gap: Save has no Idempotency-Key. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
