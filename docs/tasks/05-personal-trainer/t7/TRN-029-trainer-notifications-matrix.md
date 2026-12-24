# TRN-029 — Trainer notifications matrix

| Field | Value |
| ----- | ----- |
| Epic | T7 |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | OD-9, OD-11 |
| Depends on | FND-014, TRN-030 |
| FRD reference | Gym_Trainer.txt 9; m1.txt 8; DEVELOPMENT_PLAN 13.2 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Notifications feed exists; no trainer event catalogue is documented. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Implements and verifies each event of the matrix: what the trainer sees (alert, row, bell item) and what the patient gets. The portal records events and requests pushes; delivery is the backend's (13.2). Trainer-side notifications appear in the bell panel (FND-014, newest first, read on open) and, for alert kinds, on Today (TRN-005).

**Matrix**

| Event | Trainer sees | Patient gets | Trigger owner |
| ----- | ------------ | ------------ | ------------- |
| Patient assigned to the trainer | Alert and new row in My patients | Trainer name in the app | Admin assignment (backend) |
| Plan published | none | Push "Your new workout plan is ready" | TRN-019 |
| Plan edited by trainer | none | Push "Your trainer updated your plan" | TRN-020 |
| Plan edited by Admin/Support | Alert "Edited by <name>" | Push "Your trainer updated your plan" | TRN-022 |
| Exercise marked by trainer | none | "Marked by trainer" tag and banner | TRN-024 |
| Plan ending soon | Alert | Push on the warning day | Scheduler (OD-9) |
| Plan finished, no new plan | Alert | "Workout plan has finished" screen | Scheduler/state |
| Patient inactive | Alert | none | Scheduler |
| "Book a gym trainer session" tapped | Alert | Confirmation toast (app) | App/backend |

**Acceptance criteria**
- AC-1 Each matrix row produces exactly the trainer-visible item and the patient event listed, no more (no trainer alert for plan published, marked, or own edit).
- AC-2 Patient pushes use the exact FRD strings; they follow the patient's notification settings (a muted setting suppresses the push but the event still lands in the app bell).
- AC-3 Ending-soon push goes out once on the warning day (documented default 7 days before end, OD-8), not repeated daily; extended plans cancel it.
- AC-4 Duplicate prevention: same event id never creates two alerts or two pushes (idempotency).
- AC-5 Assignment event adds an alert "{patient} was assigned to you" and the My patients row.
- AC-6 Trainer bell panel lists the alert kinds newest first; opening marks read; unread count updates; each links to the patient workout page.
- AC-7 If the patient is unassigned later, the trainer's alert is removed.
- AC-8 Push failures never block the originating action; they are retried and surfaced as the warning toast in TRN-019.
- AC-9 No push or alert text contains health details beyond name and plan name.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: alerts filtered by scope
- [ ] Audit: event emitted with actor/system
- [ ] Notifications: this task
- [ ] API adapter: `emitEvent`, `listNotifications`
- [ ] Accessibility: bell announcements via FND-014
- [ ] Responsive
- [ ] Tests written
- [ ] Docs: matrix kept in repo

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_NOTIF_ASSIGNED | {patient} was assigned to you | bell and alert |
| TRAINER_NOTIF_ENDING_SOON | {patient}'s plan "{plan}" ends on {date} | bell (same event as TRAINER_ALERT_ENDING_SOON) |
| TRAINER_NOTIF_FINISHED | {patient}'s plan finished and there is no new plan | bell |
| TRAINER_NOTIF_INACTIVE | {patient} hasn't marked any exercise for {days} planned days | bell |
| TRAINER_NOTIF_SESSION_REQUEST | {patient} requested a gym trainer session | bell |
| TRAINER_NOTIF_ADMIN_EDIT | Edited by {name} (Admin): {patient}'s plan "{plan}" | bell |
| TRAINER_PUSH_PLAN_READY | Your new workout plan is ready | patient push (see TRN-019) |
| TRAINER_PUSH_PLAN_UPDATED | Your trainer updated your plan | patient push (see TRN-020) |
| TRAINER_NOTIF_PATIENT_TRAINER_NAME | Trainer name updates on "Check your exercise plan" | patient app, documentation only |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-029-01 | API | P0 | Event stubs for all nine rows | Fire each | Trainer-visible and patient outputs match the matrix exactly | AC-1 |
| TC-TRN-029-02 | API | P0 | Patient muted workout pushes | Publish plan | No push; bell item present | AC-2 |
| TC-TRN-029-03 | Unit | P0 | Plan ends 15 Dec; period 7 | Run scheduler 7 Dec, 8 Dec, 14 Dec | One push 8 Dec (7 days before); none other; none after extend | AC-3 |
| TC-TRN-029-04 | API | P0 | Same event id twice | Emit | One alert, one push | AC-4 |
| TC-TRN-029-05 | E2E | P1 | Admin assigns patient | Trainer opens Today and My patients | Alert and new row | AC-5 |
| TC-TRN-029-06 | E2E | P1 | 3 notifications | Open bell, click one | Newest first; read on open; unread count down; opens workout page | AC-6 |
| TC-TRN-029-07 | Authz | P0 | Patient unassigned | Reload | Alert removed | AC-7 |
| TC-TRN-029-08 | API | P1 | Push service down | Mark exercise | Marking saved; retry queued | AC-8 |
| TC-TRN-029-09 | Unit | P2 | All templates | Scan texts | No diagnoses or prescription data | AC-9 |
| TC-TRN-029-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Status transition notes** — OD-9 must name who runs scheduled pushes before QA of AC-3.

## Progress (2026-12-24)
- Portal side only. The trainer's alerts on Today are the ERP's six kinds (assigned, plan ending soon, finished with no new plan, no plan, session request, plan edited by Admin), each worded from our labels and linked to the patient, with Dismiss (TRN-005); the bell panel is the shared one. The pushes to patients, the ending-soon scheduler, the duplicate prevention and the removal of an alert when a patient is unassigned are the ERP's (the ERP derives the alerts from current data and records dismissals by key); the portal creates no alert and sends no push (TC-TRN-029-01). Not built or not verifiable here: inactivity alerts (ERP phase 3), the patient push texts and mute settings, the warning toast when a push fails (the ERP sends them, so the portal never sees a failure), the history of alerts. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
