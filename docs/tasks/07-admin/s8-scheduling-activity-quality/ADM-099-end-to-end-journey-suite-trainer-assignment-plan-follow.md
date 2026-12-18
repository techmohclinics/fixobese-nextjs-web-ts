# ADM-099 — End-to-end journey suite: trainer assignment, plan follow-up and activity masters

| Field | Value |
| ----- | ----- |
| Epic | S8 Scheduling and activity quality suites |
| Portal | Admin / Support |
| Type | Task |
| Priority | P2 |
| Initial status | IN PROGRESS |
| Blocked by | none; plan steps run when ERP B19 to B28 / B29 exist |
| Depends on | ADM-080, ADM-082, ADM-083, ADM-085, ADM-086, ADM-088, ADM-092, ADM-096 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 1 to 7 |

**Description** — Scripted journey: Super-admin sets Activity settings; Admin adds an exercise with a body part and focus; Admin assigns a personal trainer to a patient; the trainer publishes a plan and the patient marks exercises (test data); the Activity tab shows the day view, log and week summary; Admin edits the plan on the trainer's behalf ('Edited by <name> (Admin)'); ends the plan with a reason; the patient requests a session; the request goes New, Contacted, Closed with a note. Runs in CI with seeds and as a UAT checklist; steps whose ERP parts are missing are skipped with a documented reason.

**Scope** — In: Seed data, scripts, assertions, UAT checklist. Out: Unit tests of the individual tasks.

**Acceptance criteria**
- AC-1 Given Super-admin saves the Activity settings, Then the Ending soon threshold and the back-dated window follow the new values in the Activity tab and in the trainer's marking screen.
- AC-2 Given a new exercise with an inactive body part is attempted, Then it is refused; with an active one it appears in the trainer's builder and, when 'Shown to patients' is on, in the patient's Add exercise list.
- AC-3 Given an assignment dated today, Then the Activity header shows the new trainer and the trainer sees the patient in 'My patients'.
- AC-4 Given a published plan with markings, Then the Day view, exercise log and week summary show the same percentages as the trainer portal (shared calculation).
- AC-5 Given the Admin edits the plan, Then 'Edited by <name> (Admin)' appears and only today and future dates change.
- AC-6 Given 'End plan' with a reason, Then the badge becomes Finished, the Patients list shows Finished and a session request can be created and closed with a note.
- AC-7 Given the whole journey, Then every write has an audit entry in the ERP with user, role and time.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

None introduced.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-099-01 | E2E | P2 | Super-admin | Save settings | Consumers follow | AC-1 |
| TC-ADM-099-02 | E2E | P2 | Inactive and active body part | Add exercise | Refused / appears | AC-2 |
| TC-ADM-099-03 | E2E | P2 | Patient and trainer | Assign trainer | Header and My patients | AC-3 |
| TC-ADM-099-04 | E2E | P2 | Plan with markings | Open Activity | Same percentages | AC-4 |
| TC-ADM-099-05 | E2E | P2 | Admin | Edit plan | Edited-by label; future only | AC-5 |
| TC-ADM-099-06 | E2E | P2 | Active plan | End plan; request; close | Finished; request Closed with note | AC-6 |
| TC-ADM-099-07 | Manual/UAT | P3 | Journey | Check audit | Entries present | AC-7 |
| TC-ADM-099-LBL | Unit | P2 | Task introduces no labels | Check that no user-visible string literal is added | Label check passes trivially (no labels introduced) | none (N/A, no labels) |

**Progress notes (2026-12-18)** — Built as `src/lib/activity-journey.test.ts` (TC-ADM-099-01 to 06) the same way: real portal routes against a stateful stand-in for the ERP. Proved: saved Activity settings are sent as entered and read back; an exercise with an inactive body part is refused on the body part field and one with an active part is saved and listed; assigning a trainer from today makes them the current trainer; the summary and the day view give the same percentage for the same markings; ending a plan with a reason shows it as ended in the plan list and Finished in the Activity header; the patient's session request goes New, Contacted, Closed with a note and shows the plan as Finished. Skipped, with the reason: Admin edits the plan on the trainer's behalf (AC-5, ADM-085 waits for the Personal Trainer portal's plan builder); the trainer sees the patient in My patients (Trainer portal not built); the audit entry per write (AC-7, written by the ERP, UAT). The thresholds the settings drive (Ending soon, back-dated window) are applied by the ERP, so only the saved values are checked here. Status stays IN PROGRESS until the seeded-ERP run and UAT.
