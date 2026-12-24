# TRN-022 — Admin/Super-admin edits on the trainer's behalf

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer (trainer-facing part); builder access for Admin/Super-admin is in their portals |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | OD-1 |
| Depends on | TRN-020, TRN-005, TRN-029 |
| FRD reference | Gym_Trainer.txt 5.5 note, 9; DEVELOPMENT_PLAN 5.C.4 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Only trainer assignment exists (`portal.activity.assign_trainer`, capability `trainer.assign`, Business Admin and Clinic Admin). Plan editing is not built (B21). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Admin/Support and Super-admin can use the same builder on the trainer's behalf. Their edits show "Edited by <name> (Admin)" on the plan, raise an alert for the trainer, and the patient gets "Your trainer updated your plan". The trainer only views the attribution; the trainer cannot alter or remove it.

**Scope** — In: attribution field on plan versions, display in the plan tab/builder/past versions, alert generation hook, patient push through TRN-020 path, trainer read-only handling. Out: Admin UI (their FRDs).

**Acceptance criteria**
- AC-1 Given an Admin edits the plan of trainer T's patient, Then the plan shows "Edited by Meera Shah (Admin)" with date/time on the Plan tab and in the builder header; for Super-admin the label is "Edited by {name} (Admin)" too (FRD text, one label).
- AC-2 T receives an alert (TRN-005) "Edited by Meera Shah (Admin)" linking to the patient's workout page; the alert can be dismissed; history is kept.
- AC-3 The patient gets "Your trainer updated your plan" (once per save; not the "new plan" push unless Admin published a new plan).
- AC-4 Given Admin made a published edit, When T opens the plan, Then T sees the latest version, and if T had the plan open earlier T's save returns the stale error (TRN-020).
- AC-5 T cannot edit or delete attribution data; the field is not in any trainer request payload and server ignores/rejects it.
- AC-6 Attribution history lists up to the last 5 edits (editor, role, date); edits made by the trainer themself show no "Edited by" attribution.
- AC-7 Admin edit on a patient not assigned to a trainer raises no trainer alert.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: trainer read-only for attribution; server stamps editor from session
- [ ] Audit: editor identity and role recorded
- [ ] Notifications: trainer alert + patient push
- [ ] API adapter: `editedBy` on plan version, alert source (TRN-030)
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_PLAN_EDITED_BY | Edited by {name} (Admin) | plan header / badge |
| TRAINER_PLAN_EDITED_AT | {date}, {time} | attribution time |
| TRAINER_PLAN_EDIT_HISTORY_TITLE | Recent edits | history |
| TRAINER_PLAN_EDIT_HISTORY_ITEM | {name} ({role}) · {date}, {time} | history row |
| existing: TRAINER_ALERT_ADMIN_EDIT (TRN-005), TRAINER_PUSH_PLAN_UPDATED (TRN-020) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-022-01 | E2E | P0 | Admin "Meera Shah" edits Friday exercise | Trainer opens plan | "Edited by Meera Shah (Admin)" with time | AC-1 |
| TC-TRN-022-02 | E2E | P0 | Same | Trainer opens Today | Alert present; click opens patient; dismiss moves to history | AC-2 |
| TC-TRN-022-03 | API | P0 | Same | Inspect push log | One "Your trainer updated your plan" | AC-3 |
| TC-TRN-022-04 | API | P1 | Trainer had plan open before Admin edit | Trainer saves | Stale error | AC-4 |
| TC-TRN-022-05 | Authz | P0 | Trainer | PUT with `editedBy: "Someone"` | Field ignored or 403; stored editor is session user | AC-5 |
| TC-TRN-022-06 | Component | P2 | 6 edits by mix of users | Open history | Last 5 shown; trainer's own edits show no "Edited by" | AC-6 |
| TC-TRN-022-07 | API | P1 | Patient without trainer | Admin edit | No trainer alert; push still sent | AC-7 |
| TC-TRN-022-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: 'Edited by {name} (Admin)' when the ERP says the last edit was an Admin's; the ERP keeps the edit history and sends the trainer alert, so neither is built here. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
