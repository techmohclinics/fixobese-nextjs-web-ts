# ADM-096 — Activity settings screen

| Field | Value |
| ----- | ----- |
| Epic | S7 Activity masters and settings |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP: no endpoint for activity settings (capability `settings.activity`, Business Admin only); OD-8 (BA to confirm default values); ERP task id to be assigned (likely within B19 to B28) |
| Depends on | FND-006, TRN-030, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 5.4, 6, 8; OD-8 |

**Scope change (2026-12-15)** — The Super-admin edits these settings in the ERP's portal. Here Admin / Support gets a read-only view only if the ERP adds a view capability (open question 2).

**Description** — Sidebar item 'Activity settings' (`/activity-settings`, existing SHELL_NAV_ACTIVITY_SETTINGS). Settings apply to all clinics and are edited by the Super-admin only; Admin / Support can view them. Fields: Default plan length (weeks a new plan runs; default 4; 1-12), Ending soon warning (days before the end date when the plan shows 'Ending soon' and reminders are sent; default 7; 1-14), Back-dated marking (past days a patient can still mark; default 2; 0-7; 0 = today only), Undo window (how long after marking the patient or trainer can undo; default until the end of the same day; no validation given in the FRD), Personal plan (on/off for the patient's personal workout plan; default on), Inactivity flag (consecutive planned days with nothing marked before the patient is flagged to the trainer and Admin / Support; default 5; 2-14). 'Save settings' records the change in the audit log. The values are consumed by ADM-081 (ending soon), ADM-083/084, TRN-026 (back-dated window), TRN-025 (undo), TRN-021 (extend), TRN-014 (default length) and ADM-091 (inactivity).

Contradiction: FRD says Admin / Support can view, but the ERP capability `settings.activity` is held by Business Admin only; the screen is shown to any user with that capability, and Admin / Support view (read-only) needs the ERP to grant a view capability (Open question 62). Open question 63: how is 'Undo window' stored (hours, or 'end of day')? Open question 64: values in OD-8 (default plan length, ending-soon, inactivity days, back-dated window) still need BA sign-off.

**Scope** — In: Form, read-only mode, validations, save with concurrency token, defaults when nothing is saved, audit via ERP. Out: Consumers in other tasks.

**Acceptance criteria**
- AC-1 Given nothing was saved, Then the form shows the defaults: plan length 4, ending soon 7, back-dated 2, undo 'until the end of the same day', personal plan on, inactivity 5.
- AC-2 Given Default plan length outside 1-12, Ending soon outside 1-14, Back-dated outside 0-7 (or not whole numbers) or Inactivity flag outside 2-14, Then an inline error is shown and 'Save settings' is disabled.
- AC-3 Given Back-dated marking is 0, Then the helper says 'Today only'.
- AC-4 Given the user holds `settings.activity` (Super-admin), Then the form is editable and 'Save settings' calls the ERP with the concurrency token; success is shown only after confirmation; a stale token shows the conflict message and reloads.
- AC-5 Given a user who can only view (Admin / Support, once the ERP grants it), Then every field is read-only and no Save button is shown.
- AC-6 Given a user with no access, Then the menu item is hidden and writes return 403.
- AC-7 Given the settings are saved, Then the ending-soon badge threshold and the back-dated window used by the trainer marking screens follow the new values after refetch.
- AC-8 Given the ERP fails to load, Then the shared error state with 'Try again' is shown and nothing is editable.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_ACTSET_TITLE | Activity settings | Page title (existing nav: SHELL_NAV_ACTIVITY_SETTINGS) |
| ADMIN_ACTSET_PLAN_LENGTH_LABEL | Default plan length (weeks) | Field |
| ADMIN_ACTSET_PLAN_LENGTH_ERROR | Enter a number from 1 to 12. | Validation |
| ADMIN_ACTSET_ENDING_LABEL | Ending soon warning (days before the end date) | Field |
| ADMIN_ACTSET_ENDING_ERROR | Enter a number from 1 to 14. | Validation |
| ADMIN_ACTSET_BACKDATED_LABEL | Back-dated marking (past days) | Field |
| ADMIN_ACTSET_BACKDATED_HELPER | 0 means today only. | Helper |
| ADMIN_ACTSET_BACKDATED_ERROR | Enter a number from 0 to 7. | Validation |
| ADMIN_ACTSET_UNDO_LABEL | Undo window | Field |
| ADMIN_ACTSET_UNDO_DEFAULT | Until the end of the same day | Option |
| ADMIN_ACTSET_PERSONAL_LABEL | Personal plan | Switch |
| ADMIN_ACTSET_INACTIVITY_LABEL | Inactivity flag (planned days with nothing marked) | Field |
| ADMIN_ACTSET_INACTIVITY_ERROR | Enter a number from 2 to 14. | Validation |
| ADMIN_ACTSET_SAVE_BUTTON | Save settings | Button |
| ADMIN_ACTSET_SAVED_TOAST | Activity settings saved | Toast after server OK |
| ADMIN_ACTSET_VIEW_ONLY_NOTICE | Only the Super-admin can change these settings. | Read-only notice |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-096-01 | Component | P1 | No saved settings | Open | Defaults shown | AC-1 |
| TC-ADM-096-02 | Unit | P0 | 0/13, 0/15, -1/8, 1/15, non-integers | Validate | Errors; Save disabled | AC-2 |
| TC-ADM-096-03 | Component | P2 | Back-dated 0 | Render | Helper text | AC-3 |
| TC-ADM-096-04 | API | P0 | Super-admin; stale token | Save twice | Saved after OK; conflict on stale | AC-4 |
| TC-ADM-096-05 | Component | P1 | View-only user | Open | Read-only; no Save | AC-5 |
| TC-ADM-096-06 | Authz | P0 | Clinic Admin without capability | Open URL; replay save | Hidden; 403 | AC-6 |
| TC-ADM-096-07 | E2E | P1 | Set ending soon 5 | Save; open Activity header | Badge threshold 5 | AC-7 |
| TC-ADM-096-08 | Component | P1 | ERP 500 | Open | Error state | AC-8 |
| TC-ADM-096-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `activity_masters.activity_settings` (B19). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Activity settings on `activity_settings` / `save_activity_settings`: saved as a whole with the `modified` token; the Undo window is shown read-only (fixed rule); the menu shows for `settings.activity_view` or `settings.activity`, and saving is offered only with `settings.activity` (Business Admin).
