# ADM-086 — End a plan with a reason and extend a plan

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 to B28 (plan end and extend) |
| Depends on | ADM-084, TRN-021 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 3.3, 4 |

**Description** — Admin entry for TRN-021. End plan: sets the end date to today; from tomorrow the app shows 'Workout plan has finished'. A reason is mandatory: 'Patient stopped training', 'Replaced by new plan', 'Medical advice' or 'Other' with text. Extend plan: adds 1 to 4 weeks, the new weeks copy the last week's days and can then be edited; only an Active or Ending soon plan can be extended. Capabilities `workout_plan.end` (Business Admin, Clinic Admin, Personal trainer) and `workout_plan.edit` for extend. After ending, the patient needs follow-up (the app shows 'Book a personal trainer session'): see ADM-088.

Open question 44: the maximum length of the 'Other' text is not given (proposal 200 characters, like the exercise limits); Open question 45: can a plan be ended when it has not started yet or already finished? Assumed no: only an Active or Ending soon plan.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: End dialog with reason, extend dialog with weeks 1-4, status refresh, audit. Out: Builder edits of the new weeks (TRN-020).

**Acceptance criteria**
- AC-1 Given an Active or Ending soon plan and `workout_plan.end`, Then 'End plan' opens a dialog with the reasons 'Patient stopped training', 'Replaced by new plan', 'Medical advice' and 'Other'; Confirm is disabled until a reason is chosen.
- AC-2 Given 'Other', Then a text field is required and limited in length; empty text keeps Confirm disabled.
- AC-3 Given Confirm, Then the plan end date becomes today and the badge becomes Finished after the server confirmed; the audit records the reason.
- AC-4 Given 'Extend plan', Then the weeks field accepts 1 to 4 and adds that many weeks copying the last week; 0 or 5 is refused.
- AC-5 Given a Finished or No plan state, Then Extend and End are not offered.
- AC-6 Given the response is an error or a timeout, Then the plan state stays as before and no success is shown.
- AC-7 Given a user without the capability or a patient outside scope, Then the buttons are hidden and the server returns 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PLAN_END_BUTTON | End plan | Button |
| ADMIN_PLAN_END_TITLE | End plan | Dialog title |
| ADMIN_PLAN_END_REASON_LABEL | Reason | Field |
| ADMIN_PLAN_END_REASON_STOPPED | Patient stopped training | Option |
| ADMIN_PLAN_END_REASON_REPLACED | Replaced by new plan | Option |
| ADMIN_PLAN_END_REASON_MEDICAL | Medical advice | Option |
| ADMIN_PLAN_END_REASON_OTHER | Other | Option |
| ADMIN_PLAN_END_OTHER_PLACEHOLDER | Tell us why | Placeholder |
| ADMIN_PLAN_END_REASON_ERROR | Choose a reason. | Validation |
| ADMIN_PLAN_END_DONE_TOAST | Plan ended | Toast after server OK |
| ADMIN_PLAN_EXTEND_BUTTON | Extend plan | Button |
| ADMIN_PLAN_EXTEND_WEEKS_LABEL | Weeks to add (1 to 4) | Field |
| ADMIN_PLAN_EXTEND_WEEKS_ERROR | Enter a number from 1 to 4. | Validation |
| ADMIN_PLAN_EXTEND_DONE_TOAST | Plan extended | Toast after server OK |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-086-01 | E2E | P0 | Active plan | End with reason Medical advice | Finished badge after server OK | AC-1, AC-3 |
| TC-ADM-086-02 | Component | P0 | Reason Other, empty text | Observe | Confirm disabled | AC-2 |
| TC-ADM-086-03 | Component | P1 | Weeks 0 and 5 | Type | Errors; 3 accepted | AC-4 |
| TC-ADM-086-04 | Component | P1 | Finished plan | Open | No End/Extend | AC-5 |
| TC-ADM-086-05 | API | P1 | ERP 500 on end | Confirm | Plan state unchanged; error | AC-6 |
| TC-ADM-086-06 | Authz | P0 | Dietitian; foreign patient | Replay end | 403 | AC-7 |
| TC-ADM-086-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Still waiting for B22 (end with a reason, extend). Ending through `assign_trainer` with `keep_plan: false` works now.

**Progress notes (2026-12-17)** — Unblocked by the ERP answers of 2026-12-17 (B22 ready). Built on the Activity tab's Trainer plan: **End plan** (`end_workout_plan`: reason, `note` only with Other, up to 200 characters per open question 44) and **Extend plan** (`extend_workout_plan`, 1 to 4 weeks; the ERP caps the total at 12). Both send the plan's `modified` (a stale one is 409) and an Idempotency-Key, close only after the ERP confirmed, then reload the plan and list. Buttons show only with `workout_plan.end` / `workout_plan.edit` and only for a published plan in force (open question 45 assumed: not queued, finished or ended). The dialogs use the shared `ActionDialog`. Tests TC-ADM-086-01 to 08 pass. Open: the response shape of end and extend is not in the guide (the portal ignores it and reloads); the audit entry (AC-3) is the ERP's.

**Update 2026-12-18 (ERP guide v4)** — The end and extend endpoints are documented: both return the changed Plan, which carries `can_end` and `can_extend`. The buttons now follow those flags (falling back to the date check with an older server). The note is allowed with any reason; the portal still sends it only with Other.
