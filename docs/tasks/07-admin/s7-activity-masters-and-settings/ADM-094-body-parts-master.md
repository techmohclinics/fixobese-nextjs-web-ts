# ADM-094 — Body parts master

| Field | Value |
| ----- | ----- |
| Epic | S7 Activity masters and settings |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B19 (exercise, body part and workout focus masters not built; capability `masters.exercises` exists but no endpoint is documented) |
| Depends on | ADM-092 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 5.2 |

**Description** — Body parts label each exercise ('Legs · 3 sets × 12 reps'). List and form: Body part (mandatory, max 30, unique; examples Legs, Glutes, Core, Back, Chest, Shoulders, Biceps, Triceps, Full body, Cardio) and Status Active/Inactive. A body part used by an active exercise cannot be made inactive (the message names the count). Capability `masters.exercises`. In-use deletion is not offered (archive/deactivate decision OD-3); Open question 60: may an unused body part be deleted? Optimistic concurrency per the masters pattern.

**Scope** — In: List, form, uniqueness, deactivation rule, save with token. Out: Exercises master.

**Acceptance criteria**
- AC-1 Given the list, Then each body part shows name, number of active exercises using it and status.
- AC-2 Given the form, Then Body part is mandatory, up to 30 characters and unique (case-insensitive); errors are inline.
- AC-3 Given a body part used by an active exercise, When the user makes it inactive, Then the action is refused with 'Used by {count} active exercises. Make those inactive first.'
- AC-4 Given a body part is inactive, Then it is not offered in the Exercise form but existing exercises keep it.
- AC-5 Given Save, Then success is shown only after the ERP confirmed; a stale token shows the conflict message.
- AC-6 Given a user without `masters.exercises`, Then the page is hidden and writes return 403.
- AC-7 Given no body parts, Then 'No body parts yet' is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BODYPARTS_TITLE | Body parts | Page title |
| ADMIN_BODYPARTS_NEW_BUTTON | + New body part | Button |
| ADMIN_BODYPARTS_NAME_LABEL | Body part | Field/column |
| ADMIN_BODYPARTS_NAME_ERROR | Enter a unique name of up to 30 characters. | Validation |
| ADMIN_BODYPARTS_USED_COLUMN | Active exercises | Column |
| ADMIN_BODYPARTS_STATUS_LABEL | Status | Field/column |
| ADMIN_BODYPARTS_IN_USE_ERROR | Used by {count} active exercises. Make those inactive first. | Refusal |
| ADMIN_BODYPARTS_SAVED_TOAST | Body part saved | Toast |
| ADMIN_BODYPARTS_EMPTY | No body parts yet | Empty |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-094-01 | E2E | P1 | 3 body parts | Open | Name, count, status | AC-1 |
| TC-ADM-094-02 | Component | P0 | Empty/31 chars/duplicate | Type | Errors | AC-2 |
| TC-ADM-094-03 | API | P0 | Used part | Make inactive | Refusal message with count | AC-3 |
| TC-ADM-094-04 | E2E | P1 | Inactive part | Open exercise form | Not offered; old exercise keeps it | AC-4 |
| TC-ADM-094-05 | API | P1 | Stale token | Save | Conflict | AC-5 |
| TC-ADM-094-06 | Authz | P0 | No masters.exercises | Replay | 403 | AC-6 |
| TC-ADM-094-07 | Component | P2 | None | Open | Empty | AC-7 |
| TC-ADM-094-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `activity_masters.body_parts` (B19). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Body parts on `body_parts` / `save_body_part`. The ERP gives a yes/no (`used_by_active`), not a count, so the column says Yes/No and the Status is disabled while an active exercise uses it; the ERP's own refusal still shows on Status.

**Update 2026-12-18 (ERP guide v4)** — 'Used by active exercises' shows 'Used by N active exercises' from `used_by_active_count` (Yes or No with an older server). Test TC-ADM-094-08.
