# ADM-073 — Practitioner schedules: specification spike and screen

| Field | Value |
| ----- | ----- |
| Epic | S4 Online visit links, practitioner schedules and booking rules |
| Portal | Admin / Support |
| Type | Spike |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | BA: the Practitioner schedules screen is not described in the Appointment Booking FRD; ERP: no portal endpoints for schedules or leave (ERP task id to be assigned; same area as free slots B36) |
| Depends on | ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.4, 10.3 (only references the schedule) |

**Description** — The sidebar already has 'Practitioner schedules' (`/admin/practitioner-schedules`, existing SHELL_NAV_PRACTITIONER_SCHEDULES) and the FRD says it stays 'as it is', but nothing in the two FRDs or in the ERP guide defines it. The FRD only states what the schedule must deliver to booking: slots come from the practitioner schedule; taken, blocked (leave) and past slots are disabled; Sunday is closed; the appointment type's default duration sets the length; Online allowed limits the attend options. This spike produces the written specification and an agreed endpoint contract so that the real screen can be estimated, and delivers a read-only skeleton page behind the menu item.

Open question 29: who edits schedules (Admin / Support of the clinic, Super-admin only via `masters.practitioners`, or the practitioner)? Open question 30: what is a schedule (weekly hours, breaks, leave, slot length) and which endpoints exist? Open question 31: do trainer weekly availability (TRN-028, E1/E2 specs missing, OD-10) and practitioner schedules share one model? No business rules are invented here.

**Scope** — In: Specification document, endpoint contract request to the ERP team, read-only skeleton with the shared 'not available yet' state. Out: Editing screens until the contract exists.

**Acceptance criteria**
- AC-1 Given the spike is complete, Then a written specification exists for who can view and edit schedules, the fields of a schedule and of a leave block, and how Sunday/holidays are modelled.
- AC-2 Given the specification, Then the needed endpoints are listed (list, save, leave) with the capability code that guards each and sent to the ERP team with an ERP task id recorded in this task.
- AC-3 Given the answers to Open questions 29 to 31 are recorded, Then follow-up build tasks are created in this epic with their own acceptance criteria.
- AC-4 Given the menu item 'Practitioner schedules' is opened before the contract exists, Then a read-only page shows the shared 'not available yet' state and no data call is made.
- AC-5 Given a user without the capability that guards the screen (to be fixed by the spec), Then the menu item is hidden and a direct visit shows the forbidden state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_SCHEDULES_TITLE | Practitioner schedules | Page title (existing nav: SHELL_NAV_PRACTITIONER_SCHEDULES) |
| ADMIN_SCHEDULES_UNAVAILABLE_TITLE | This screen is not available yet | Skeleton |
| ADMIN_SCHEDULES_UNAVAILABLE_BODY | Practitioner schedules will be added here. | Skeleton |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-073-01 | Manual/UAT | P1 | Spike finished | Review document with BA and ERP | Answers recorded; contract listed | AC-1, AC-2, AC-3 |
| TC-ADM-073-02 | Component | P2 | Open the menu item | Render | 'Not available yet' state; no API call | AC-4 |
| TC-ADM-073-03 | Authz | P1 | User without the guarding capability | Open URL | Forbidden state | AC-5 |
| TC-ADM-073-04 | Manual/UAT | P2 | Empty/error state | Open page when the feature flag is off | Skeleton shows without errors | AC-4 |
| TC-ADM-073-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |
