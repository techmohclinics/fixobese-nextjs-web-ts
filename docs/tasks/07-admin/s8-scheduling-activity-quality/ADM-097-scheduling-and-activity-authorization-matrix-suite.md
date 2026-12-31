# ADM-097 — Scheduling and activity authorization matrix suite

| Field | Value |
| ----- | ----- |
| Epic | S8 Scheduling and activity quality suites |
| Portal | Admin / Support |
| Type | Task |
| Priority | P0 |
| Initial status | IN PROGRESS |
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

**Progress notes (2026-12-18)** — The API half is built: `src/lib/scheduling-activity-authz.test.ts` is one table of the routes of ADM-050 to ADM-096 (GET and POST each own a row). It proves, for every row, FORBIDDEN is 403, OUT_OF_SCOPE is the same 404 `not_found` as an unknown id with no data and no ERP text, no session means 401 and the ERP is never asked, and an ERP error or a lost connection is never a 2xx (TC-ADM-097-01 to 06; the file also guards AC-1: a new route in these areas without a row fails the first test). The matrix found two real gaps, now fixed: the Appointments list and the Online links list answered a foreign clinic with 403 `out_of_scope` instead of the 404 every other route gives. The ERP decides capability per role, so rows for the 7 roles cannot be run against the real ERP from here; that part (AC-1 role columns, AC-5, AC-7) needs the ERP sandbox and stays open. Not covered yet: UI hiding by capability across the screens (AC-3 UI half, AC-4), the Endocrinologist-with-admin-capabilities menu (AC-5), and the FRD-versus-ERP differences list (AC-7).

**Progress notes (2026-12-18, screens)** — The screen half is built in `src/components/ui-authz-matrix.test.tsx` (TC-ADM-097-07 to 12): for 8 scheduling and activity screens, the route opens and the menu draws the item only with the screen's capability (and nothing opens with no capabilities); an Endocrinologist reaches an admin screen only by holding both the Admin portal and the capability (AC-5); the page props of the scheduling and activity pages are all `can(me, ...)` and the menu tables contain no role comparison; and an out-of-scope patient shows the not-found text with no data, no controls and no id on the Activity tab and plan panel (AC-4). The per-control hide tests stay with each screen (for example TC-ADM-051-07, TC-ADM-080-02, TC-ADM-086-xx). Found while writing it: the Activity tab tells a missing capability ("You don't have access") from an out-of-scope patient ("We couldn't find…"); that is correct because the patient page already shows not-found first, and the test records it. Still open: running the 7 role columns against the ERP sandbox (AC-1) and the documented list of FRD-versus-ERP role differences with their open-question numbers (AC-7). Status stays IN PROGRESS.
