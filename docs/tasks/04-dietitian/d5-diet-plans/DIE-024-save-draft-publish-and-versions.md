# DIE-024 — Save draft, Publish and versions

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | DIE-022, DIE-016, DIE-025, FND-014, FND-015, FND-017 |
| FRD reference | Dietitian.txt 8.7; m3.txt 12, 14; DEVELOPMENT_PLAN 13.2 |

**ERP guide v2 (2026-12-15)** — `portal.diet_plans.save_draft`, `publish` (needs saved macro targets) and `versions` exist.

**Description** — Persist plan drafts, publish a plan to the patient app, keep a Versions list, and implement the "edit published plan creates a new draft while the live plan stays published" rule, with patient notification and activity log.

**Acceptance criteria**
- AC-1 Given a valid plan header (DIE-019) and body, When Save draft is clicked, Then the plan is saved with status Draft and is not visible to the patient (the app keeps showing "Your diet plan is on its way" if never published); success message "Draft saved." (server confirmed).
- AC-2 Given the plan, When Publish is clicked, Then it requires: patient has a dietitian consult, macro targets saved, start date valid, every day has at least one item (DIE-022 AC-5). Warnings (calories off by >10%) do not block.
- AC-3 Given no macro targets saved, Then Publish is blocked with "Save macro targets first." (with a link to Macro targets); given no consult, "Book a dietitian consult first — this patient uses the general RDA guide."
- AC-4 Given a successful publish, Then status becomes Published, a new version (number, date-time, dietitian) is recorded, the plan is live in the app from the start date, the patient notification "Your diet plan was updated by Raj Chauhan" is sent only if the patient's "Diet plan updates" setting is on (the portal always emits the event; the notification service applies the setting), and the activity log gets "Published diet plan for Anita Rao". Toast "Diet plan published." appears only after server confirmation.
- AC-5 Given a Published plan is edited, Then changes are saved only as a new Draft (Save draft); the previously published plan stays live in the app until the new draft is published; the list/details status shows Draft (DIE-018 AC-9).
- AC-6 Given Versions, Then the list shows each published version with version number, date and dietitian (newest first); opening a version shows it read-only; there is no revert in the FRD (a past version can be copied into the draft - flagged as possible later scope, not built).
- AC-7 Given food already logged from an earlier plan, Then logged items keep their saved values; publishing a new version does not change logged data.
- AC-8 Given double click or network retry on Publish, Then exactly one version is created (idempotency key) and one notification is sent.
- AC-9 Given two dietitians edit the same plan, Then the second save returns a conflict "This plan was changed by someone else. Reload to see the latest." and nothing is overwritten.
- AC-10 Given the session times out, Then unsaved plan data is discarded and sign-in is shown with the timeout message.
- AC-11 Given audit, Then save draft, publish and version creation are audited with user, role, action, record, ISO timestamp.
- AC-12 Given the patient app, Then until the first publish the app shows "Your diet plan is on its way"; after the first publish the plan card appears (verification in the integrated test, m3 12.3).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: consult gate, care team, role on API
- [ ] Audit: draft, publish, version
- [ ] Notifications: patient push/in-app event 'Your diet plan was updated by <dietitian>' honouring patient setting
- [ ] API adapter: `saveDraft`, `publish`, `listVersions`, `getVersion` (DIE-025)
- [ ] Accessibility: toasts role=status, blocked messages role=alert with links
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PLAN_SAVE_DRAFT_BUTTON | Save draft | Button |
| DIET_PLAN_PUBLISH_BUTTON | Publish | Button |
| DIET_PLAN_DRAFT_SAVED_TOAST | Draft saved. | Toast |
| DIET_PLAN_PUBLISHED_TOAST | Diet plan published. | Toast |
| DIET_PLAN_TARGETS_REQUIRED_ERROR | Save macro targets first. | Publish blocked |
| DIET_PLAN_ACTIVITY_PUBLISHED | Published diet plan for {patient} | Activity entry |
| DIET_PLAN_PATIENT_NOTIFICATION | Your diet plan was updated by {dietitian} | Patient notification text |
| DIET_PLAN_CONFLICT_ERROR | This plan was changed by someone else. Reload to see the latest. | Conflict |
| DIET_PLAN_PUBLISH_CONFIRM_TITLE | Publish this plan? | Confirm title |
| DIET_PLAN_PUBLISH_CONFIRM_BODY | The patient will see it in the app from {startDate}. | Confirm body |
| DIET_PLAN_PUBLISHED_EDIT_NOTE | You are editing a new draft. The published plan stays live until you publish this one. | Banner |
| DIET_PLAN_VERSIONS_TITLE | Versions | Panel title |
| DIET_PLAN_VERSIONS_ITEM | Version {number} · {date} · {dietitian} | List row |
| DIET_PLAN_VERSIONS_EMPTY | No versions published yet. | Empty |
| DIET_PLAN_VERSION_VIEW_ARIA | View version {number} | Row action |
| existing: DIET_CONSULT_REQUIRED_ERROR (DIE-002), DIET_PLAN_DAY_EMPTY_ERROR (DIE-022), ERR_* | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-024-01 | E2E | P0 | Valid plan for FXO-0042 | Save draft | "Draft saved."; status Draft; patient app plan card still "on its way" | AC-1,12 |
| TC-DIE-024-02 | API | P0 | Targets saved, items every day | Publish | 200; status Published; version 1 | AC-2,4 |
| TC-DIE-024-03 | API | P0 | No targets | Publish | "Save macro targets first."; no version | AC-3 |
| TC-DIE-024-04 | Authz | P0 | No consult | Publish | Consult-required message; nothing stored | AC-3 |
| TC-DIE-024-05 | E2E | P0 | Publish; patient setting Diet plan updates ON then OFF | Observe patient app/notification mock | ON: "Your diet plan was updated by Raj Chauhan"; OFF: none; activity "Published diet plan for Anita Rao" both times | AC-4 |
| TC-DIE-024-06 | E2E | P0 | Published plan v1 | Edit, Save draft | v1 remains live in app; status Draft; banner shown | AC-5 |
| TC-DIE-024-07 | E2E | P1 | v1 and v2 published by two dietitians' sessions | Open Versions | Two rows newest first with date and dietitian; open v1 read-only | AC-6 |
| TC-DIE-024-08 | API | P1 | Logged item from v1 | Publish v2 changing quantity | Logged item values unchanged | AC-7 |
| TC-DIE-024-09 | E2E | P0 | Slow network | Double-click Publish | One version, one notification | AC-8 |
| TC-DIE-024-10 | API | P1 | Two sessions | Both save same plan | Second gets conflict message | AC-9 |
| TC-DIE-024-11 | E2E | P1 | Unsaved edit; idle 30 min | Wait | Signed out; edit gone | AC-10 |
| TC-DIE-024-12 | API | P1 | Audit | Save, publish | Rows with user, role, action, record, ISO timestamp | AC-11 |
| TC-DIE-024-13 | Authz | P0 | Endocrinologist session | PUT/POST plan | 403 | AC-2 |
| TC-DIE-024-14 | E2E | P1 | Start date 12 Dec; publish 8 Dec | Publish | Confirm text with date; plan live in app from 12 Dec | AC-4 |
| TC-DIE-024-LBL | Component | P1 | keys | Label check | Pass | all |

**Status transition notes** — Needs dietitian sign-off on the publish flow (UAT) and mobile-team verification of the "on its way" state and the notification setting.

## Progress (2026-12-24, step 2: the builder)
- Save draft built: sends the whole plan (unchanged foods by row with their note, new or changed foods by food, measure and quantity), with an Idempotency-Key that stays the same only for a retry of the same save; the Saved message shows only after the ERP answers, and a failed save keeps every edit. The ERP has no conflict check (last save wins). Still to build: Publish and the Save macro targets first rule, plus Copy day and Copy meal (DIE-023). Tests TC-DIE-024-10 to 12, 20 to 22, 30 to 33. Not checked in a browser or against the real ERP.

## Progress (2026-12-24, step 3: copy and publish)
- Publish built (with DIE-025): a confirmation says when it goes live and that the patient is told; one request with an Idempotency-Key; Publish is off, with a reason, when the patient has no macro targets; the ERP's refusals (consult, targets, past start date, a day with no food) show one generic message. Draft, copy and publish are now all built. Tests TC-DIE-025-20, 21, 30 to 32. Not checked in a browser or against the real ERP.
