# ADM-097 — Scheduling and activity authorization matrix suite

| Field | Value |
| ----- | ----- |
| Epic | S8 Scheduling and activity quality suites |
| Portal | Admin / Support |
| Type | Task |
| Priority | P0 |
| Initial status | BACKLOG |
| Blocked by | none (runs per feature as each ADM task lands) |
| Depends on | ADM-051, ADM-055, ADM-057, ADM-064, ADM-065, ADM-066, ADM-082, ADM-092, ADM-096, SHR-012 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 1.4, 3, 12; FRD_Fixobese_Admin_Activity_Exercise_docx.txt 1.3 |

**Description** — One table-driven API and UI test suite that proves capability and clinic scope for every endpoint used by ADM-050 to ADM-096. Roles under test: Business Admin (all clinics), Clinic Admin (linked clinics), Counsellor, Endocrinologist, Dietitian, Personal trainer, and an Endocrinologist who also holds admin capabilities. Expectations come from the ERP capability appendix (for example `appointment.book` BA+CA, `callback.work` BA+CA, `trainer.assign` BA+CA, `masters.exercises` BA+CA, `settings.activity` BA, `booking.rules` BA, `package.edit` BA+CA). Out-of-scope and unknown ids must give the same answer. Each case also checks that hiding a button is not the control: the same call is replayed directly.

FRD role statements that differ from the ERP capabilities (Counsellor on call-backs; Admin / Support viewing activity settings; Admin assigning packages) are listed as expected-failing cases linked to the open questions.

**Scope** — In: Matrix file, fixtures for 2 clinics, direct API replay helper, report of capabilities versus UI controls. Out: Feature tests inside each task.

**Acceptance criteria**
- AC-1 Given the matrix, Then every read and write endpoint of ADM-050 to ADM-096 has rows for each role with the expected status (200, 403 FORBIDDEN, 403 OUT_OF_SCOPE).
- AC-2 Given a clinic-A Clinic Admin, Then reading or writing any clinic-B appointment, call-back, patient activity or package returns the same answer as an unknown id.
- AC-3 Given a role without the capability, Then the menu item, button and route are absent and the direct API call is refused.
- AC-4 Given a role with the capability but an out-of-scope patient, Then the UI shows the not-found state and no data.
- AC-5 Given an Endocrinologist with admin capabilities, Then admin controls appear in the Endocrinologist portal only through capabilities and not through a role check.
- AC-6 Given a mutation returns an error or times out, Then no success toast or optimistic state remains (checked for book, move, cancel, outcome, assign trainer, settings).
- AC-7 Given the FRD-versus-ERP role differences, Then the suite lists them as documented known failures with the open-question number and fails if an undocumented difference appears.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

None introduced.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-097-01 | Authz | P0 | Fixtures for 2 clinics and 7 roles | Run matrix | All rows pass | AC-1 |
| TC-ADM-097-02 | Authz | P0 | Clinic A admin | Call B resources | Same answer as unknown | AC-2 |
| TC-ADM-097-03 | Authz | P0 | Role without capability | Open UI; replay API | Hidden; 403 | AC-3 |
| TC-ADM-097-04 | Authz | P0 | Scoped role, foreign patient | Open | Not-found | AC-4 |
| TC-ADM-097-05 | Authz | P1 | Endocrinologist with admin caps | Open portal | Capability-driven | AC-5 |
| TC-ADM-097-06 | E2E | P0 | Stub returns 500/timeouts | Run write flows | No success state | AC-6 |
| TC-ADM-097-07 | Manual/UAT | P2 | Known differences | Review report | Open questions linked | AC-7 |
| TC-ADM-097-LBL | Unit | P2 | Task introduces no labels | Check that no user-visible string literal is added | Label check passes trivially (no labels introduced) | none (N/A, no labels) |
