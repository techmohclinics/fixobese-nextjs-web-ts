# ADM-080 — Activity tab on patient details: trainer card and assignment status

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (plan, last 7 days and last activity are ADM-081 and ADM-083, WAITING EXTERNAL) |
| Depends on | SHR-002, SHR-011, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 1.3, 2, 2.1 |

**Description** — Admin / Support and the Super-admin open a patient's exercise data from Patients > patient details > Activity tab (next to Overview, Records and Food log). It uses the SHR-002 patient details shell with admin capabilities; the tab is shown when `me.capabilities` has `workout_plan.view`. Endocrinologist and Dietitian see the same tab view-only (END-011). This task builds the tab shell and the header's Personal trainer line from `portal.activity.trainer` (capability `workout_plan.view`; returns `current`, `upcoming`, `history`; `current` null means 'Not assigned'). Header line: the assigned trainer's name with a 'Change' link (opens ADM-082); if none, 'Not assigned' with an 'Assign trainer' button. The ERP also returns an upcoming trainer (effective later) and a history: the UI shows 'From <date>' for an upcoming trainer (the FRD is silent, Open question 39). The tab opens on today's date (clinic time Asia/Kolkata).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Tab entry, header trainer line, upcoming trainer note, scope, loading and error states, deep link `?tab=activity`. Out: Plan badge, last 7 days (ADM-081), sub-views (ADM-083/084), assignment dialog (ADM-082).

**Acceptance criteria**
- AC-1 Given a patient in the user's clinics and `workout_plan.view`, Then the Activity tab is shown next to Overview, Records and Food log and opens on today's date.
- AC-2 Given a current trainer, Then the header shows 'Personal trainer' with the trainer's name and a 'Change' link when the user holds `trainer.assign`.
- AC-3 Given no current trainer, Then the header shows 'Not assigned' and, with `trainer.assign`, an 'Assign trainer' button.
- AC-4 Given an upcoming trainer exists, Then 'From <date>' with the new trainer's name is shown under the current one.
- AC-5 Given a user without `workout_plan.view`, Then the tab is hidden and the server returns 403.
- AC-6 Given a patient outside the user's clinics, Then the server answers 403 OUT_OF_SCOPE and the not-found state is shown.
- AC-7 Given the call fails, Then the tab shows the shared error with 'Try again' without breaking other tabs.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_ACTIVITY_TAB | Activity | Patient details tab |
| ADMIN_ACTIVITY_TRAINER_LABEL | Personal trainer | Header |
| ADMIN_ACTIVITY_TRAINER_CHANGE_LINK | Change | Header link |
| ADMIN_ACTIVITY_TRAINER_NOT_ASSIGNED | Not assigned | Header |
| ADMIN_ACTIVITY_TRAINER_ASSIGN_BUTTON | Assign trainer | Header button |
| ADMIN_ACTIVITY_TRAINER_UPCOMING | From {date}: {trainer} | Header note |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-080-01 | E2E | P0 | Patient with trainer | Open Activity tab | Header with trainer and Change | AC-1, AC-2 |
| TC-ADM-080-02 | Component | P0 | No trainer; with/without trainer.assign | Render | Not assigned; button only with capability | AC-3 |
| TC-ADM-080-03 | Component | P1 | Upcoming trainer | Render | 'From <date>' line | AC-4 |
| TC-ADM-080-04 | Authz | P0 | Role without workout_plan.view | Open | Tab hidden; 403 | AC-5 |
| TC-ADM-080-05 | Authz | P0 | Foreign patient | Open by id | Not-found state | AC-6 |
| TC-ADM-080-06 | Component | P1 | ERP 500 | Open | Error + Try again; other tabs work | AC-7 |
| TC-ADM-080-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Built the Activity tab shell and the Personal trainer line: `GET /api/patients/<id>/trainer` (`portal.activity.trainer`, read only; out-of-scope or unknown patient is 404), shown on the patient page for anyone with `workout_plan.view` (the Endocrinologist already had the tab, now with the header). The header shows the trainer's name or 'Not assigned', and 'From <date>: <trainer>' for an upcoming change; failures show the shared error with Try again without touching other tabs. The tab opens on the shell only: plan badge, last 7 days and day views are ADM-081/083/084. Not done: the 'Change' link and 'Assign trainer' button are built into the tab (`onAssign`) but not wired, because the assignment dialog is ADM-082 (and `trainer.assign` gating comes with it), so they do not show yet; AC-2 and AC-3 are only complete once ADM-082 is done.

**Update (2026-12-16)** — With ADM-082 built, 'Change' and 'Assign trainer' now show for users with `trainer.assign`, so AC-2 and AC-3 are complete.
