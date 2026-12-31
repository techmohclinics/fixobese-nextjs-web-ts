# ADM-091 — Activity alerts for Admin: ending soon, finished, inactivity and audit view

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | OD-9 (owner of scheduled pushes and alerts); ERP B19 to B28; wellbeing/flag endpoints C23/C26/C27 not built |
| Depends on | FND-014, ADM-087, ADM-088, ADM-096 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 7, 7.1, 7.2 |

**Description** — Admin side of the notification matrix. Plan ending soon and Plan finished: a 'Patients list badge' (ADM-087); Inactivity flag: an entry in 'Flags & deficiencies' (the Flags screen; owned by the other FRDs, the entry type is added here) after the configured number of consecutive planned days with nothing marked (default 5, setting range 2-14); 'Book a personal trainer session' tapped: portal alert and the request queue (ADM-088); trainer assigned or changed: alert to the new trainer (server), nothing for Admin. Patient pushes (plan published, plan edited) are server side. Audit (ERP): plan created/published/edited/extended/ended with before and after values, exercise marked/changed/undone, personal exercise changes, trainer assigned or changed, master and settings changes; with user, role, date and time. The portal shows the relevant history (exercise log History, plan 'Edited by'); no separate audit screen is built unless the ERP exposes one (Open question 54).

Open question 55: who computes and sends 'ending soon' and 'inactivity' events (OD-9) and are they feed notifications for Admin or only badges/flags?

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Badge linking, flag entry type, notification link mapping, empty states. Out: Server-side event generation and audit storage.

**Acceptance criteria**
- AC-1 Given a plan within the 'Ending soon warning' days, Then the Patients list shows the Ending soon badge and a feed alert links to that patient's Activity tab (if the ERP sends it).
- AC-2 Given a plan finished, Then the Patients list badge shows Finished.
- AC-3 Given a patient has had no marking for the configured consecutive planned days, Then a flag of type 'Inactivity' is listed in Flags & deficiencies for the clinic.
- AC-4 Given 'Book a personal trainer session' was tapped in the app, Then an alert opens the request queue (ADM-088).
- AC-5 Given the alerts, Then they are shown only to users with `workout_plan.view` for the patient's clinic and a deep link outside scope shows the not-found state.
- AC-6 Given events are missing from the ERP, Then no client-side invention happens: the UI shows only what the server returns.
- AC-7 Given history of a marking, Then the exercise log History (ADM-083) shows who and when for each change.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_FLAGS_INACTIVITY_TYPE | Workout inactivity | Flags & deficiencies entry type |
| ADMIN_FLAGS_INACTIVITY_DETAIL | No exercises marked for {days} planned days | Flag detail |
| ADMIN_NOTIF_PLAN_ENDING | {patient}'s workout plan ends in {days} days | Feed item |
| ADMIN_NOTIF_PLAN_FINISHED | {patient}'s workout plan has finished | Feed item |
| ADMIN_NOTIF_TRAINER_REQUEST | {patient} asked for a personal trainer session | Feed item |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-091-01 | E2E | P1 | Plan ending in 5 days (setting 7) | Open Patients list | Ending soon badge | AC-1 |
| TC-ADM-091-02 | Component | P1 | Finished plan | Render | Finished badge | AC-2 |
| TC-ADM-091-03 | E2E | P1 | Flag fixture | Open Flags | Inactivity entry | AC-3 |
| TC-ADM-091-04 | E2E | P1 | Request event | Open alert | Queue opens | AC-4 |
| TC-ADM-091-05 | Authz | P0 | Foreign clinic alert link | Open | Not-found | AC-5 |
| TC-ADM-091-06 | Component | P2 | No events from stub | Open | Nothing invented | AC-6 |
| TC-ADM-091-07 | E2E | P2 | Marked and undone exercise | Open log | History lists both | AC-7 |
| TC-ADM-091-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |
