# ADM-075 — Booking rules screen (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | S4 Online visit links, practitioner schedules and booking rules |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | CANCELLED |
| Blocked by | ERP: no endpoint for booking rules (capability `booking.rules`, Business Admin); ERP task id to be assigned |
| Depends on | ADM-050, FND-006 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 11, 3.3, 4.6 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — New screen Super-admin > Administration > Booking rules (Admin / Support does not see it). Changes apply to new bookings and to the change windows shown in the app and the portal. Fields: Change or cancel, in-person visits (hours before the appointment until which the patient may change or cancel; default 24; app text 'Free until 24 hours before'), Change or cancel, online visits (default 1; 'Changes close 1 hour before'), Earliest booking in the app (hours ahead; default 24; same-day booking is clinic only), How far ahead patients can book (days shown in 'Pick a date and time'; default 30, minimum 1), Cancellation reasons (the four app reasons, view only), 'Save rules' (records the change in the audit trail). The old 'Dietitian trial' rule is removed (the doctor selects the trial per patient).

FRD inconsistency: 'All numbers must be 0 or more' versus 'How far ahead ... Minimum 1'; the stricter minimum 1 is applied to the days field (Open question 33). The window hours feed 'Patient can change' texts in ADM-052, ADM-064 and ADM-063; until this screen exists those screens use 24 and 1 hours as defaults. Where in the sidebar this appears is not in the Figma (Open question 34).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Form with four numbers, view-only reasons, validation, optimistic concurrency, audit, consumption by other screens. Out: Super-admin portal shell (other FRD).

**Acceptance criteria**
- AC-1 Given the screen opens, Then the four numbers show the saved values (defaults 24, 1, 24, 30 when nothing was saved) and the four cancellation reasons are listed view-only.
- AC-2 Given any hours value is negative, empty or not a whole number, Then an inline error is shown and 'Save rules' is disabled.
- AC-3 Given 'How far ahead patients can book' is 0 or empty, Then it is refused (minimum 1).
- AC-4 Given 'Save rules', Then the ERP is called with the concurrency token and success is shown only after confirmation; a stale token shows the conflict message and reloads.
- AC-5 Given saved rules, Then new bookings and the 'Patient can change' texts use the new values after refetch.
- AC-6 Given a user without `booking.rules` (including Admin / Support), Then the screen is not reachable, the menu item is hidden and the server returns 403 on write.
- AC-7 Given the ERP fails to load, Then the shared error state with 'Try again' is shown and the form is not editable.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_RULES_TITLE | Booking rules | Page title |
| ADMIN_RULES_INPERSON_LABEL | Change or cancel — in-person visits (hours before) | Field |
| ADMIN_RULES_ONLINE_LABEL | Change or cancel — online visits (hours before) | Field |
| ADMIN_RULES_EARLIEST_LABEL | Earliest booking in the app (hours ahead) | Field |
| ADMIN_RULES_HORIZON_LABEL | How far ahead patients can book (days) | Field |
| ADMIN_RULES_REASONS_TITLE | Cancellation reasons | Section |
| ADMIN_RULES_REASONS_HELPER | These are the reasons shown in the app. They cannot be changed here. | Helper |
| ADMIN_RULES_NUMBER_ERROR | Enter a whole number, 0 or more. | Validation |
| ADMIN_RULES_HORIZON_ERROR | Enter at least 1 day. | Validation |
| ADMIN_RULES_SAVE_BUTTON | Save rules | Button |
| ADMIN_RULES_SAVED_TOAST | Booking rules saved | Toast after server OK |
| existing: ADMIN_CANCEL_REASON_CAME_UP | (ADM-065) | Reasons list |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-075-01 | E2E | P1 | Nothing saved | Open | Defaults 24/1/24/30; 4 reasons | AC-1 |
| TC-ADM-075-02 | Component | P0 | -1, empty, 1.5 | Type | Errors; Save disabled | AC-2 |
| TC-ADM-075-03 | Component | P1 | Days 0 | Type | Refused | AC-3 |
| TC-ADM-075-04 | API | P0 | Valid values; then stale token | Save twice | Saved after OK; conflict on stale | AC-4 |
| TC-ADM-075-05 | E2E | P2 | Rules 48/2 | Save; open booking summary | Texts use 48 / 2 | AC-5 |
| TC-ADM-075-06 | Authz | P0 | Clinic Admin | Open URL; replay save | Hidden/forbidden; 403 | AC-6 |
| TC-ADM-075-07 | Component | P1 | ERP 500 | Open | Error state; read-only | AC-7 |
| TC-ADM-075-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |
