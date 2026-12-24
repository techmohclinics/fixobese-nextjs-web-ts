# DIE-019 — Plan header

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | DIE-018, DIE-016, DIE-002 |
| FRD reference | Dietitian.txt 8.2 |

**ERP guide v2 (2026-12-15)** — `portal.diet_plans.plan` returns the plan with its daily targets.

**Description** — Header of the plan builder: Patient, optional Plan name, Start date and the read-only Daily targets block with an "Edit targets" link.

**Acceptance criteria**
- AC-1 Given the builder opened from the list, Patient details or Consultations, Then the Patient is preselected (and locked once the plan has any saved content); opened without a patient, Then it is a dropdown of the dietitian's eligible patients; mandatory.
- AC-2 Given a patient without a dietitian consult is addressed by direct URL, Then the builder is blocked with "Book a dietitian consult first — this patient uses the general RDA guide." and no content can be saved.
- AC-3 Given Plan name, Then it is optional, max 60 characters (60 accepted, 61 rejected with "Plan name can be at most 60 characters."); example "1,800 kcal vegetarian — weeks 1–4".
- AC-4 Given Start date, Then it is mandatory, defaults to today (clinic timezone), cannot be in the past (yesterday rejected with "Start date cannot be in the past."); today and future accepted. Editing a published plan keeps its original start date rule: a past start date of the live plan does not block saving a new draft whose start date is today or later.
- AC-5 Given Daily targets, Then calories, protein, carbs, fat and fibre of the saved macro targets are shown read-only with "Edit targets" linking to Macro targets (patient preselected).
- AC-6 Given the patient has no saved targets, Then the block shows "No macro targets saved yet." with the "Edit targets" link, drafts can still be saved but Publish is blocked later with "Save macro targets first." (DIE-024); meal targets display as "—".
- AC-7 Given the patient changes after unsaved content, Then a discard prompt appears.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: DIE-002 on load and save
- [ ] Audit: with save (DIE-024)
- [ ] Notifications: N/A
- [ ] API adapter: plan read (DIE-025), targets read (DIE-009)
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PLAN_TITLE | Diet plan | Builder heading |
| DIET_PLAN_PATIENT_LABEL | Patient | Field |
| DIET_PLAN_NAME_LABEL | Plan name | Field |
| DIET_PLAN_NAME_PLACEHOLDER | e.g. 1,800 kcal vegetarian — weeks 1–4 | Placeholder |
| DIET_PLAN_NAME_TOO_LONG_ERROR | Plan name can be at most 60 characters. | Validation |
| DIET_PLAN_START_DATE_LABEL | Start date | Field |
| DIET_PLAN_START_DATE_REQUIRED_ERROR | Choose a start date. | Validation |
| DIET_PLAN_START_DATE_PAST_ERROR | Start date cannot be in the past. | Validation |
| DIET_PLAN_DAILY_TARGETS_LABEL | Daily targets | Block title |
| DIET_PLAN_EDIT_TARGETS_LINK | Edit targets | Link |
| DIET_PLAN_NO_TARGETS | No macro targets saved yet. | Block empty |
| DIET_PLAN_PATIENT_REQUIRED_ERROR | Select a patient. | Validation |
| existing: DIET_CONSULT_REQUIRED_ERROR, DIET_TARGETS_CALORIES_LABEL..FIBRE_LABEL, DIET_TARGETS_UNIT_* | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-019-01 | E2E | P0 | From list Open for FXO-0042 | Observe | Patient preselected, name shown | AC-1 |
| TC-DIE-019-02 | Authz | P0 | FXO-0099 no consult | Direct URL | Blocked message; no save controls | AC-2 |
| TC-DIE-019-03 | Unit | P0 | Plan name lengths 0, 60, 61 | Validate | OK, OK, error exact | AC-3 |
| TC-DIE-019-04 | Unit | P0 | Today 2026-12-08 | Start dates 12-07, 12-08, 12-09, empty | Error past; OK; OK; required error; default is 12-08 | AC-4 |
| TC-DIE-019-05 | Component | P1 | Targets 1800/90/220/60/28 | Render | Read-only values; "Edit targets" -> Macro targets with patient | AC-5 |
| TC-DIE-019-06 | Component | P1 | No targets | Render | "No macro targets saved yet." | AC-6 |
| TC-DIE-019-07 | E2E | P2 | Dirty form | Change patient | Discard prompt | AC-7 |
| TC-DIE-019-08 | Unit | P1 | Published plan start 01 Dec; today 08 Dec | New draft with start 08 Dec | Saves OK | AC-4 |
| TC-DIE-019-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24, step 1 of the diet plan work)
- Read-only header built on `portal.diet_plans.plan`: patient name, plan name, start date, status line (draft saved, or version published and by whom), today's daily targets with an Edit targets link to Macro targets, the blocked message for a patient without a consult, and a Draft / Published switch when both exist. Not built yet: editing the plan name and start date, the patient picker, and the 60-character and start-date rules (they come with the builder, step 2). Tests TC-DIE-019-01 to 05. Not checked in a browser or against the real ERP.

## Progress (2026-12-24, step 2: the builder)
- Header is now editable (Edit plan or Create plan, for someone with `diet_plan.edit` and a patient who has had a dietitian consult): plan name (60 characters at most), start date (today or later; a plan whose start date has passed starts again from today), Daily targets with Edit targets. Not built: choosing a patient inside the builder (the plan always opens for one patient from the list). Tests TC-DIE-019-10, 20. Not checked in a browser or against the real ERP.
