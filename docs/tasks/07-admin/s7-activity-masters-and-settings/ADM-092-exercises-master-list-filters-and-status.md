# ADM-092 — Exercises master: list, filters and status

| Field | Value |
| ----- | ----- |
| Epic | S7 Activity masters and settings |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 (exercise, body part and workout focus masters not built; capability `masters.exercises` exists but no endpoint is documented) |
| Depends on | FND-006, TRN-012, TRN-030 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 5, 5.1 |

**Description** — The existing Exercises master becomes the clinic's exercise library, used by the trainer's plan builder (TRN-012/TRN-016) and by the patient's 'Add exercise' list. Admin / Support and the Super-admin add and edit it (capability `masters.exercises`: Business Admin, Clinic Admin); personal trainers view and add exercises from the plan builder (TRN-013). Columns: Exercise, Body part, Type, Tracking, Default target, Shown to patients, Status; 'Added by' (Admin, Super-admin or the trainer's name, read-only). This task builds the list, search/filters (body part, type, status, shown to patients) and the activate/deactivate action; the form is ADM-093. An inactive exercise stays in existing plans and logs but cannot be added again.

Open question 56: where is the Exercises master reached? The Figma Clinic group only has 'Masters - Prescriptions'; proposal: a Masters area with Exercises, Body parts, Workout focus tabs (ADM-092, 094, 095). Open question 57: ERP masters lists return everything with no paging (pattern of other masters): the filters are client-side.

**Scope** — In: List, filters, status toggle, Added by, empty/error states. Out: Form (ADM-093), body parts (ADM-094), focus (ADM-095).

**Acceptance criteria**
- AC-1 Given the master opens, Then the columns Exercise, Body part, Type, Tracking, Default target, Shown to patients, Status and Added by are listed.
- AC-2 Given the Default target, Then it shows sets, reps, weight or duration according to the tracking type (for example '3 sets × 10 reps · 5 kg' or '30 min').
- AC-3 Given filters for body part, type, status and shown to patients, Then the list narrows accordingly; search matches the exercise name.
- AC-4 Given 'Inactive' is set on an exercise, Then it stays visible in existing plans and logs but is no longer offered in the plan builder or in the patient's Add exercise list (verified against TRN-016).
- AC-5 Given an exercise added by a trainer, Then 'Added by' shows the trainer's name; Admin shows 'Admin' and the Super-admin 'Super-admin'.
- AC-6 Given no exercises, Then 'No exercises yet' is shown with the add button.
- AC-7 Given a user without `masters.exercises`, Then the master is hidden and writes are refused with 403.
- AC-8 Given the ERP fails, Then the shared error state with 'Try again' is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_EXERCISES_TITLE | Exercises | Page title |
| ADMIN_EXERCISES_NEW_BUTTON | + New exercise | Header button |
| ADMIN_EXERCISES_COLUMN_EXERCISE | Exercise | Column |
| ADMIN_EXERCISES_COLUMN_BODY_PART | Body part | Column |
| ADMIN_EXERCISES_COLUMN_TYPE | Type | Column |
| ADMIN_EXERCISES_COLUMN_TRACKING | Tracking | Column |
| ADMIN_EXERCISES_COLUMN_DEFAULT | Default target | Column |
| ADMIN_EXERCISES_COLUMN_SHOWN | Shown to patients | Column |
| ADMIN_EXERCISES_COLUMN_STATUS | Status | Column |
| ADMIN_EXERCISES_COLUMN_ADDED_BY | Added by | Column |
| ADMIN_EXERCISES_STATUS_ACTIVE | Active | Chip |
| ADMIN_EXERCISES_STATUS_INACTIVE | Inactive | Chip |
| ADMIN_EXERCISES_SEARCH_PLACEHOLDER | Search exercises | Search |
| ADMIN_EXERCISES_ADDED_BY_ADMIN | Admin | Value |
| ADMIN_EXERCISES_ADDED_BY_SUPER_ADMIN | Super-admin | Value |
| ADMIN_EXERCISES_TARGET_SETS_REPS | {sets} sets × {reps} reps | Default target |
| ADMIN_EXERCISES_TARGET_KG | {kg} kg | Default target |
| ADMIN_EXERCISES_TARGET_DURATION | {duration} | Default target |
| ADMIN_EXERCISES_EMPTY | No exercises yet | Empty state |
| ADMIN_EXERCISES_DEACTIVATE_BUTTON | Make inactive | Row action |
| ADMIN_EXERCISES_ACTIVATE_BUTTON | Make active | Row action |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-092-01 | E2E | P1 | 10 exercises | Open | All columns | AC-1, AC-2 |
| TC-ADM-092-02 | Component | P1 | Filters | Apply each | Narrowed | AC-3 |
| TC-ADM-092-03 | E2E | P0 | Active exercise | Make inactive | Hidden from builder; kept in old plan | AC-4 |
| TC-ADM-092-04 | Component | P2 | Trainer-added exercise | Render | Trainer name | AC-5 |
| TC-ADM-092-05 | Component | P1 | None | Open | Empty text | AC-6 |
| TC-ADM-092-06 | Authz | P0 | Personal trainer; no masters.exercises | Replay save | 403 | AC-7 |
| TC-ADM-092-07 | Component | P1 | ERP 500 | Open | Error state | AC-8 |
| TC-ADM-092-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `activity_masters.exercises` (B19). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Exercises list on `portal.activity_masters.exercises` + `exercise_options`: columns, default target by tracking, Added by, client-side filters (body part, type, status, shown to patients) because the ERP returns the whole library. Status is changed in the edit form (no separate row action). The three masters sit on one page, Exercise masters (`/exercise-masters`, `masters.exercises`), as tabs; the trainer's own `/exercise-library` is left for TRN.
