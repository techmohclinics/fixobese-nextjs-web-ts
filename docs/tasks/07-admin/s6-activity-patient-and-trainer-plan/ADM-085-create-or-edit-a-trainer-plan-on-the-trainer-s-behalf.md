# ADM-085 — Create or edit a trainer plan on the trainer's behalf

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP B21 (plan editing and editor attribution not built); contract OD-1 |
| Depends on | ADM-084, TRN-014, TRN-019, TRN-020, TRN-022, ADM-082 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 3, 3.2, 7.1 |

**Description** — Admin / Support and the Super-admin manage a patient's trainer plan when the trainer cannot (away, or after a session at the clinic). The builder is the same screen the trainer uses (TRN-014 to TRN-020; Personal trainer FRD section 5). This task covers only the Admin entry and rules: 'Edit plan' and 'Create plan' open the builder; the plan is saved with the assigned trainer as owner and the staff member as editor; Publish publishes to the patient app straight away; a patient can have only one plan running on any date; a trainer must be assigned before a plan can be published. Every change is audited with the staff member's name; the trainer sees 'Edited by <name> (Admin)' on the plan (attribution and trainer alert are TRN-022). Editing a published plan changes today and future dates only (logs already saved stay). The patient gets 'Your trainer updated your plan' (edit) or 'Your new workout plan is ready' (publish).

Capability `workout_plan.edit` (Business Admin, Clinic Admin, Personal trainer). Open question 43: when an Admin publishes while a trainer-owned plan is running (one plan per date), is the old plan replaced or must it be ended first (ADM-086)?

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Entry buttons, no-trainer guard, owner/editor attribution display, overlap error mapping, hand-off to the builder. Out: Builder fields and rules (TRN-014 to TRN-020), trainer alert (TRN-022).

**Acceptance criteria**
- AC-1 Given the user holds `workout_plan.edit`, Then 'Edit plan' (existing plan) or 'Create plan' (no plan) opens the shared builder for that patient.
- AC-2 Given no trainer is assigned, Then Publish is blocked with 'Assign a personal trainer before publishing' and a shortcut opens ADM-082; drafts may still be saved.
- AC-3 Given a plan already runs on any date of the new plan, Then Publish is refused with a message from the server's overlap error and the dates are highlighted.
- AC-4 Given Publish succeeds, Then the plan shows 'Edited by <name> (Admin)' for the editor and the owner stays the assigned trainer, after the server confirmed.
- AC-5 Given a published plan is edited, Then only today and future dates change (existing logs stay) and the success message appears after the server confirms.
- AC-6 Given the plan changes concurrently (stale version), Then the shared stale-version message is shown and the plan reloads (TRN-020).
- AC-7 Given the change, Then the audit entry (plan created/published/edited with before and after values and staff name) is visible in the audit view of the ERP; no secrets in logs.
- AC-8 Given a user without `workout_plan.edit`, or a patient outside their clinics, Then the buttons are absent and the server returns 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PLAN_CREATE_BUTTON | Create plan | Button |
| ADMIN_PLAN_NO_TRAINER_ERROR | Assign a personal trainer before publishing | Publish blocker |
| ADMIN_PLAN_OVERLAP_ERROR | The patient already has a plan running on these dates | Publish error |
| ADMIN_PLAN_EDITED_BY | Edited by {name} (Admin) | Plan header |
| ADMIN_PLAN_PUBLISHED_TOAST | Plan published | Toast after server OK |
| ADMIN_PLAN_SAVED_TOAST | Plan saved | Toast after server OK |
| existing: ADMIN_TRAINER_ASSIGN_TITLE | (ADM-082) | Shortcut |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-085-01 | E2E | P0 | Patient with plan; admin | Click Edit plan | Shared builder opens | AC-1 |
| TC-ADM-085-02 | Component | P0 | Patient without trainer | Publish | Blocked with message; shortcut works | AC-2 |
| TC-ADM-085-03 | API | P1 | Overlapping dates | Publish | Mapped overlap error | AC-3 |
| TC-ADM-085-04 | E2E | P1 | Valid plan | Publish | 'Edited by <name> (Admin)' after server OK | AC-4 |
| TC-ADM-085-05 | E2E | P1 | Edit published plan | Save | Only today and future change | AC-5 |
| TC-ADM-085-06 | API | P1 | Stale version | Save | Stale message; reload | AC-6 |
| TC-ADM-085-07 | Manual/UAT | P1 | Audit view | Inspect entry | Before/after and staff name present | AC-7 |
| TC-ADM-085-08 | Authz | P0 | Role without workout_plan.edit | Replay save | 403 | AC-8 |
| TC-ADM-085-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Partly unblocked: `save_workout_plan` and `publish_workout_plan` create and publish a plan; editing a published plan is B22 and still missing.
