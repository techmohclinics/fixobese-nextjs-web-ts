# ADM-095 — Workout focus master

| Field | Value |
| ----- | ----- |
| Epic | S7 Activity masters and settings |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 (exercise, body part and workout focus masters not built; capability `masters.exercises` exists but no endpoint is documented) |
| Depends on | ADM-092, TRN-015 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 5.3 |

**Description** — Workout focus is the label of a day in the trainer plan (e.g. 'Upper body', 'Lower body & core', 'Full body', 'Legs'). Fields: Focus (mandatory, max 30, unique), Order (display order in the plan builder dropdown) and Status Active/Inactive. 'Rest day' is built in and not part of this master. Capability `masters.exercises`. Reorder by number or drag; the FRD says only 'Order' (Open question 61: a number field or drag and drop? Proposal: number field). Used by the plan builder days (TRN-015).

**Scope** — In: List ordered by Order, form, uniqueness, status, save with token. Out: Plan builder use.

**Acceptance criteria**
- AC-1 Given the list, Then focuses are shown in Order with name and status; 'Rest day' is not listed.
- AC-2 Given the form, Then Focus is mandatory, up to 30 characters and unique; Order is a whole number of 1 or more; errors are inline.
- AC-3 Given a focus is made inactive, Then it is not offered in the plan builder dropdown and existing plan days keep it.
- AC-4 Given Order is changed, Then the plan builder dropdown follows the new order after refetch.
- AC-5 Given Save, Then success is shown only after the ERP confirmed; a stale token shows the conflict message.
- AC-6 Given a user without `masters.exercises`, Then the page is hidden and writes return 403.
- AC-7 Given no focus values, Then 'No workout focus yet' is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_FOCUS_TITLE | Workout focus | Page title |
| ADMIN_FOCUS_NEW_BUTTON | + New focus | Button |
| ADMIN_FOCUS_NAME_LABEL | Focus | Field/column |
| ADMIN_FOCUS_NAME_ERROR | Enter a unique focus of up to 30 characters. | Validation |
| ADMIN_FOCUS_ORDER_LABEL | Order | Field/column |
| ADMIN_FOCUS_ORDER_ERROR | Enter a whole number, 1 or more. | Validation |
| ADMIN_FOCUS_STATUS_LABEL | Status | Field/column |
| ADMIN_FOCUS_SAVED_TOAST | Workout focus saved | Toast |
| ADMIN_FOCUS_EMPTY | No workout focus yet | Empty |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-095-01 | E2E | P1 | 4 focus values | Open | Ordered; no Rest day | AC-1 |
| TC-ADM-095-02 | Component | P0 | Empty/31/duplicate; order 0 | Type | Errors | AC-2 |
| TC-ADM-095-03 | E2E | P1 | Inactive focus | Open builder | Not offered; old plan keeps | AC-3 |
| TC-ADM-095-04 | E2E | P2 | Change order | Save; open builder | New order | AC-4 |
| TC-ADM-095-05 | API | P1 | Stale token | Save | Conflict | AC-5 |
| TC-ADM-095-06 | Authz | P0 | No masters.exercises | Replay | 403 | AC-6 |
| TC-ADM-095-07 | Component | P2 | None | Open | Empty | AC-7 |
| TC-ADM-095-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `activity_masters.workout_focuses` (B19). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Workout focus on `workout_focuses` / `save_workout_focus`: order is a number field (0 to 9999, the ERP's range, not 1 or more), Rest day is not listed.
