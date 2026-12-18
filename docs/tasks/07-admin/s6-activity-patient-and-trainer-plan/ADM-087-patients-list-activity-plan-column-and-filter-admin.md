# ADM-087 — Patients list: Activity plan column and filter (Admin)

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 to B28; `patient.patients` has no activity-plan data or filter (chips are all, pending, complete, active, inactive, flagged only) |
| Depends on | SHR-001, ADM-081 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 4, 4.1 |

**Description** — Admin / Support follow up patients so the next plan starts on time. The Patients list (SHR-001 with admin capabilities) gets one column and one filter. Activity plan (column): plan status badge (Active, Ending soon, Finished, No plan) and, when running, the days left. Activity plan (filter): All, Active, Ending soon, Finished, No plan, No trainer assigned. Shown only when the user holds `workout_plan.view`. Reuses the badge logic of ADM-081. The list of other admin-specific list additions (onboarding, flags) is owned by the other FRD tasks; do not duplicate.

Open question 46: the list endpoint needs a plan status per row and an activity filter parameter (ERP). Client-side filtering is not acceptable because the list is paged server-side.

**Scope** — In: Column, badge, days left, filter, server query parameter, persistence of the filter in the URL. Out: Other columns of the list.

**Acceptance criteria**
- AC-1 Given the Patients list with `workout_plan.view`, Then an 'Activity plan' column shows the badge and, for a running plan, 'N days left'.
- AC-2 Given the Activity plan filter is set to Active, Ending soon, Finished, No plan or No trainer assigned, Then the server returns only those patients and the total reflects it.
- AC-3 Given the filter 'All', Then no filtering applies.
- AC-4 Given a patient with no plan ever, Then the badge is 'No plan'; given no trainer assigned, Then the row appears under 'No trainer assigned'.
- AC-5 Given a user without `workout_plan.view`, Then neither the column nor the filter is shown.
- AC-6 Given the filter yields no patients, Then 'No patients match these filters.' is shown (existing wording).
- AC-7 Given another clinic's patients, Then they never appear in any filter result.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PATIENTS_ACTIVITY_COLUMN | Activity plan | Column |
| ADMIN_PATIENTS_ACTIVITY_FILTER_LABEL | Activity plan | Filter |
| ADMIN_PATIENTS_ACTIVITY_FILTER_ALL | All | Option |
| ADMIN_PATIENTS_ACTIVITY_FILTER_ACTIVE | Active | Option |
| ADMIN_PATIENTS_ACTIVITY_FILTER_ENDING | Ending soon | Option |
| ADMIN_PATIENTS_ACTIVITY_FILTER_FINISHED | Finished | Option |
| ADMIN_PATIENTS_ACTIVITY_FILTER_NONE | No plan | Option |
| ADMIN_PATIENTS_ACTIVITY_FILTER_NO_TRAINER | No trainer assigned | Option |
| ADMIN_PATIENTS_ACTIVITY_DAYS_LEFT | {days} days left | Cell |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-087-01 | Component | P1 | Rows with 4 statuses | Render | Badges and days left | AC-1 |
| TC-ADM-087-02 | API | P1 | Filter Ending soon | Select | Server param; only those; total | AC-2 |
| TC-ADM-087-03 | Component | P2 | Filter All | Select | No param | AC-3 |
| TC-ADM-087-04 | Component | P1 | Patient with no plan / no trainer | Render | 'No plan'; listed under No trainer assigned | AC-4 |
| TC-ADM-087-05 | Authz | P0 | Role without workout_plan.view | Open list | No column/filter | AC-5 |
| TC-ADM-087-06 | Component | P1 | No matches | Filter | Empty text | AC-6 |
| TC-ADM-087-07 | Authz | P0 | Clinic A admin | Filter | Only clinic A patients | AC-7 |
| TC-ADM-087-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Still waiting for B25 (activity column).

**Progress notes (2026-12-18)** — Unblocked by ERP guide v4: `portal.patient.patients` takes `activity_plan` (all, active, ending_soon, finished, no_plan, no_trainer) and each row carries `activity_plan {status, days_left}`. Built: the Activity plan column (badge and 'N days left') and the filter on the Patients list. The filter is sent to the server, kept in the address as `?activity=`, resets to page 1, and the total follows it. Both are shown only with `workout_plan.view` (`showActivityPlan`); without it the ERP sends null and the address filter is ignored. Tests TC-ADM-087-01 to 06 pass. Open: the plan status can lag until the nightly job (guide note), so a plan that ended yesterday shows Finished in the column but may still match the Active filter.
