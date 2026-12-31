# ADM-082 — Assign or change personal trainer dialog

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none ('End the current plan today' needs ERP B2x plan end; see AC-4) |
| Depends on | ADM-080, SHR-003, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 3.1, 2.1, 7.1 |

**Description** — Selector opened from the Activity tab header or from Overview > Care team (SHR-003). Fields: Personal trainer (dropdown of active trainers for the patient's clinic from `portal.activity.trainer_options`, capability `trainer.assign`; mandatory; only trainers marked Active), Effective from (mandatory, date, defaults to today, cannot be in the past), Current plan radio ('Keep the current plan' default or 'End the current plan today'). Save calls `portal.activity.assign_trainer` (`patient`, `trainer`, `effective_from`, `keep_plan` default true). The patient app shows the new trainer on 'Check your exercise plan'; the new trainer gets a notification and the patient appears in their 'My patients' (server side). A new change replaces any not-yet-started one.

ERP guide vs FRD: `keep_plan: false` is stored but does nothing yet, so 'End the current plan today' would silently not end the plan; the radio is therefore shown disabled with the helper 'Available when plans are enabled' until B2x (plan end) is built, and `keep_plan` is sent as true (Open question 42). ERP errors: `fields.effective_from` (past), `fields.patient` (no clinic), `fields.trainer` (not in options or already the trainer from that date); first failure only.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Dialog, options fetch, date rule, save, result refresh of header and care team, error mapping. Out: Notification to the trainer (server).

**Acceptance criteria**
- AC-1 Given the dialog opens, Then the dropdown lists only active trainers of the patient's clinic sorted by name and an empty list shows 'No active personal trainers at this clinic'.
- AC-2 Given no trainer is chosen, Then Save is disabled (mandatory).
- AC-3 Given Effective from, Then it defaults to today and a past date is refused inline ('Cannot be a past date') and by the server (`fields.effective_from`).
- AC-4 Given the radio, Then 'Keep the current plan' is selected and 'End the current plan today' is disabled with a helper until plan ending exists; `keep_plan` true is sent.
- AC-5 Given Save, Then `assign_trainer` is called and the header and Care team show the new trainer (or the upcoming one with 'From <date>') only after the server confirmed.
- AC-6 Given the trainer is already the trainer from that date, Then the server error `fields.trainer` is mapped to 'This trainer is already assigned from that date'.
- AC-7 Given a patient without a clinic, Then `fields.patient` is mapped to a message and nothing changes.
- AC-8 Given a user without `trainer.assign`, Then 'Change' and 'Assign trainer' are hidden and the server returns 403; an out-of-scope patient gives the not-found state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_TRAINER_ASSIGN_TITLE | Assign personal trainer | Dialog title |
| ADMIN_TRAINER_ASSIGN_TITLE_CHANGE | Change personal trainer | Dialog title |
| ADMIN_TRAINER_ASSIGN_TRAINER_LABEL | Personal trainer | Field |
| ADMIN_TRAINER_ASSIGN_TRAINER_EMPTY | No active personal trainers at this clinic | Empty options |
| ADMIN_TRAINER_ASSIGN_FROM_LABEL | Effective from | Field |
| ADMIN_TRAINER_ASSIGN_FROM_ERROR | Cannot be a past date | Validation |
| ADMIN_TRAINER_ASSIGN_PLAN_LABEL | Current plan | Radio group |
| ADMIN_TRAINER_ASSIGN_KEEP | Keep the current plan | Radio |
| ADMIN_TRAINER_ASSIGN_END_TODAY | End the current plan today | Radio |
| ADMIN_TRAINER_ASSIGN_END_HELPER | Available when plans are enabled | Radio helper |
| ADMIN_TRAINER_ASSIGN_SAVED_TOAST | Personal trainer assigned | Toast after server OK |
| ADMIN_TRAINER_ASSIGN_SAME_ERROR | This trainer is already assigned from that date | Server error |
| ADMIN_TRAINER_ASSIGN_NO_CLINIC_ERROR | The patient has no clinic yet | Server error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-082-01 | E2E | P0 | Patient with 3 active trainers | Open from Activity tab | Sorted list | AC-1 |
| TC-ADM-082-02 | Component | P0 | Empty form | Observe | Save disabled | AC-2 |
| TC-ADM-082-03 | Component | P0 | Yesterday as date | Type | Inline error; server also refuses | AC-3 |
| TC-ADM-082-04 | Component | P1 | Dialog open | Observe radios | End-today disabled; keep_plan true sent | AC-4 |
| TC-ADM-082-05 | E2E | P0 | Valid values | Save | Header updated after server OK | AC-5 |
| TC-ADM-082-06 | API | P1 | Same trainer | Save | Mapped message | AC-6 |
| TC-ADM-082-07 | API | P2 | Patient without clinic | Open/Save | Mapped message; options empty | AC-7 |
| TC-ADM-082-08 | Authz | P0 | Dietitian-only caps; foreign patient | Replay assign_trainer | 403 | AC-8 |
| TC-ADM-082-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Built the assignment dialog and wired it to the Activity tab: `GET /api/patients/<id>/trainer/options` (`portal.activity.trainer_options`) lists the active trainers of the patient's clinic in the ERP's order (by name); `POST /api/patients/<id>/trainer/assign` sends `patient`, `trainer`, `effective_from` and always `keep_plan: true`. Save is disabled until a trainer is chosen; Effective from defaults to today and a past date is refused inline ('Cannot be a past date') and by the ERP; 'End the current plan today' is disabled with 'Available when plans are enabled'. An ERP refusal comes back as field names only and shows the same-trainer, past-date or no-clinic message; out-of-scope is 404. The dialog closes and the header updates only from the ERP's answer (a later start shows 'From <date>: <trainer>'). 'Change' and 'Assign trainer' show only with `trainer.assign` (the patient page passes it), which completes ADM-080 AC-2 and AC-3. Not done: the Care team card on Overview (SHR-003) does not open this dialog yet. Not tried against the real ERP (it writes and notifies the trainer).

**Update 2026-12-16 (ERP guide v3)** — Follow-up: `keep_plan: false` now ends the running plan (B21), so 'End the current plan today' can be enabled.

**Progress notes (2026-12-16, guide v3)** — "End the current plan today" is now enabled and sends `keep_plan: false` (route takes `keepPlan`, default true). Helper text updated. Tests TC-ADM-082-04, -08, -12.
