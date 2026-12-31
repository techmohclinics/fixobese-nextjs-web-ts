# TRN-005 — Alerts panel

| Field | Value |
| ----- | ----- |
| Epic | T2 Today and alerts |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | OD-8 |
| Depends on | TRN-004, TRN-029, TRN-030 |
| FRD reference | Gym_Trainer.txt 2.3, 8, 9 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Gym trainer session-request queue is not built (ERP B29). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Panel on Today listing six alert kinds. Each alert links to the patient's workout page (the session request also offers "Add session date"). Alerts can be dismissed; dismissed alerts leave the active list but stay in the patient's history (readable on the patient workout page header area as "Alert history").

**Scope**
- In: panel UI, six alert kinds, dismiss, history list, grouping and count badge, link targets, empty state.
- Out: alert generation rules in the backend/scheduler (TRN-029), Session dates screen (TRN-028).

**Alert kinds and text**
1. Plan ending within the warning period; 2. Plan finished and no new plan; 3. Assigned patient with no plan; 4. Inactive for the set number of planned days; 5. New "Book a gym trainer session" request; 6. Plan edited by Admin/Support on the trainer's behalf.

**Acceptance criteria**
- AC-1 Given a plan ends within the warning period, Then an alert "{patient}: plan '{plan}' ends on {date}" appears; given the plan was extended past the period, the alert disappears.
- AC-2 Given a plan finished and no later published plan exists, Then "{patient}: plan finished, no new plan" appears; once a new plan is published it is removed.
- AC-3 Given an assigned patient has never had a plan, Then "{patient} has no plan yet" appears.
- AC-4 Given a patient has had no exercise marked (by patient or trainer) for the inactivity count of planned days, Then "{patient} hasn't marked any exercise for {days} planned days" appears; rest days do not count.
- AC-5 Given a patient taps "Book a gym trainer session" in the app, Then a request alert appears with the button "Add session date" which opens Session dates (TRN-028) in the same tab.
- AC-6 Given Admin edits a plan on the trainer's behalf, Then the alert "Edited by {name}" appears (see TRN-022).
- AC-7 Each alert body links to `/patients/{id}`; keyboard Enter on the alert activates it.
- AC-8 Given an alert is dismissed, Then it leaves the panel after server confirmation, the count decreases and the alert appears in that patient's history with dismiss date and who dismissed. Dismissing is per trainer.
- AC-9 Given no alerts, Then the panel shows "No alerts right now."
- AC-10 Given the alert's patient is no longer assigned, Then the alert is not shown.
- AC-11 Given 375 px and 768 px widths, Then the panel stacks above the list and alert buttons are >= 44 px.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: alerts filtered by scope
- [ ] Audit: dismiss recorded (actor, alert id, timestamp)
- [ ] Notifications: alert feed from TRN-029
- [ ] API adapter: `listAlerts`, `dismissAlert`, `listAlertHistory(patientId)`
- [ ] Accessibility: panel is a region with count; dismiss button labelled with patient
- [ ] Responsive: phone and tablet
- [ ] Tests written
- [ ] Docs: warning-period and inactivity defaults documented as OD-8 assumptions

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_ALERTS_TITLE | Alerts | panel heading |
| TRAINER_ALERTS_COUNT_BADGE | {count} | count chip |
| TRAINER_ALERT_ENDING_SOON | {patient}: plan "{plan}" ends on {date} | alert |
| TRAINER_ALERT_FINISHED_NO_PLAN | {patient}: plan finished, no new plan | alert |
| TRAINER_ALERT_NO_PLAN | {patient} has no plan yet | alert |
| TRAINER_ALERT_INACTIVE | {patient} hasn't marked any exercise for {days} planned days | alert |
| TRAINER_ALERT_SESSION_REQUEST | {patient} requested a gym trainer session | alert |
| TRAINER_ALERT_ADMIN_EDIT | Edited by {name} (Admin): {patient}'s plan "{plan}" | alert |
| TRAINER_ALERT_ADD_SESSION_BUTTON | Add session date | session request shortcut |
| TRAINER_ALERT_DISMISS_BUTTON | Dismiss | button |
| TRAINER_ALERT_DISMISS_ARIA | Dismiss alert for {patient} | aria-label |
| TRAINER_ALERT_DISMISSED_TOAST | Alert dismissed | toast |
| TRAINER_ALERT_DISMISS_ERROR | We couldn't dismiss this alert. Try again. | error |
| TRAINER_ALERTS_EMPTY | No alerts right now. | empty |
| TRAINER_ALERT_HISTORY_TITLE | Alert history | patient page |
| TRAINER_ALERT_HISTORY_ITEM | {alert} · dismissed {date} | history row |
| TRAINER_ALERT_HISTORY_EMPTY | No alerts yet. | empty |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-005-01 | Unit | P0 | Warning period 7 d; plan ends in 7 d / 8 d | Evaluate rule | Alert at 7 d, none at 8 d | AC-1 |
| TC-TRN-005-02 | E2E | P1 | Plan ending in 3 d | Extend by 2 weeks (TRN-021) | Alert removed | AC-1 |
| TC-TRN-005-03 | Unit | P1 | Plan ended yesterday; none after | Rule | Alert shown; publish next plan -> gone | AC-2 |
| TC-TRN-005-04 | Unit | P1 | New assignment, no plan | Rule | "No plan yet" alert | AC-3 |
| TC-TRN-005-05 | Unit | P0 | Inactivity count 3; last mark 3 planned days ago with 1 rest day between | Rule | Rest day excluded; alert only when 3 planned days passed | AC-4 |
| TC-TRN-005-06 | E2E | P1 | Session request received | Click "Add session date" | Session dates screen opens | AC-5 |
| TC-TRN-005-07 | API | P1 | Admin edit event | Fetch alerts | Alert "Edited by Meera (Admin)" | AC-6 |
| TC-TRN-005-08 | E2E | P1 | Any alert | Click alert; use keyboard Enter | Workout page of that patient | AC-7 |
| TC-TRN-005-09 | E2E | P0 | 3 alerts | Dismiss one; reload | 2 remain; history shows dismissed with date | AC-8 |
| TC-TRN-005-10 | API | P1 | Dismiss fails 500 | Click dismiss | Alert stays, error shown | AC-8 |
| TC-TRN-005-11 | E2E | P2 | No alerts | Open Today | "No alerts right now." | AC-9 |
| TC-TRN-005-12 | Authz | P0 | Alert for patient later unassigned | Reload | Not shown; history URL 404 | AC-10 |
| TC-TRN-005-13 | E2E | P1 | Viewports 375 and 768 | Open Today | Panel above list; buttons >= 44 px | AC-11 |
| TC-TRN-005-14 | A11y | P2 | Screen reader | Tab through | Region announced "Alerts, 3"; dismiss labelled | AC-7, AC-8 |
| TC-TRN-005-LBL | Unit | P1 | none | Label check | All keys exist | all |

**Open question** — OD-8: warning period and inactivity count are not in the FRD; defaults 7 days and 3 planned days are assumptions.

## Progress (2026-12-24)
- The settings question is no longer a portal blocker: the ERP (`portal.trainer.trainer_alerts`) works the alerts out itself, with its own "ending soon" rule, so the portal never needs the warning period. Built: the Alerts panel on Today (a region "Alerts, N" with a count), each alert worded here from its kind (the ERP's sentence is dropped), a link to the patient, Dismiss that leaves the alert only after the ERP answers (with a toast, and an error that keeps it), empty and error states, 44 px buttons on a phone. Tests TC-TRN-005-08 to 11, 20 to 22.
- Kinds the ERP gives: new session request, plan edited by Admin, newly assigned (this one is not in the FRD's six), plan ending soon, plan finished with no next plan, no plan.
- Not built, and why: **inactivity alerts** (ERP Phase 3), so the inactivity count setting is not needed yet; the **days and date in the ending-soon text** ("ends on {date}"), because the ERP gives only a sentence with the days in it, which we do not show; **Add session date** on a session request (Session dates, TRN-028, is not built and waits on the ERP's trainer sessions, E2); **Alert history** on the patient page (the ERP keeps dismissals but has no read endpoint for them yet; added as ERP question 51).
- Not checked in a browser or against the real ERP.

## Update (2026-12-28)
- The ERP now raises an `inactive` alert (answer 64). The portal rejected a list that contained a kind it did not know, so one inactive patient would have hidden every alert behind an error. Fixed: `inactive` is shown ("{patient} has marked no exercise on the last planned days") and a kind we do not know is skipped. Tests TC-TRN-005-23 and the alert wording test. The ERP also asked whether we want `days_left` and `end_date` on `ending_soon` and a dismissal history (see ERP-ANSWERS-2026-12-28-WEB-NOTES.md). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

## Update (2026-12-29)
- The ERP built `days_left` and `end_date` on the ending-soon alert (answer 51; null on every other kind, no dismissal history). The alert is now worded here: "{patient}: plan ends in {days} days, on {date}", or "{patient}: plan ends today" when `days_left` is 1 (it counts today). Without the two fields it keeps the older "plan ending soon" wording. New labels `TRAINER_ALERT_ENDING_SOON_DAYS` and `TRAINER_ALERT_ENDING_SOON_TODAY`; tests TC-TRN-005-24 (route and screen). The "days and date" gap in "Not built" above is closed; the alert history stays unbuilt. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
