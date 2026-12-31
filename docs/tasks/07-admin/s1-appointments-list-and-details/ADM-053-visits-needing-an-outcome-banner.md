# ADM-053 — Visits needing an outcome banner

| Field | Value |
| ----- | ----- |
| Epic | S1 Appointments list and details |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-051 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 3.5, 1.3 |

**Description** — Banner on the Appointments page when `needing_outcome` is above zero: '<n> past appointments need an outcome — open it and mark Completed or Didn't attend' with a 'Show' button that opens the Past tab. Status 'Awaiting Outcome' is the derived status for a Booked or Moved visit whose time has passed.

Open question 7: ERP guide says the relationship between the Past tab and 'Awaiting Outcome' is not fully explained; we assume the Past tab lists Awaiting Outcome rows first. BA/ERP to confirm. The FRD spells 'Didn't attend' in the banner and 'Didn't Attend' as the status; the label table keeps both exact strings.

**Scope** — In: Banner, Show button switching to Past tab, banner count refresh after an outcome is saved. Out: Recording the outcome (ADM-056).

**Acceptance criteria**
- AC-1 Given `needing_outcome` is 3, Then the banner reads '3 past appointments need an outcome — open it and mark Completed or Didn't attend'.
- AC-2 Given `needing_outcome` is 1, Then the singular wording '1 past appointment needs an outcome — open it and mark Completed or Didn't attend' is used.
- AC-3 Given the user selects 'Show', Then the Past tab opens and the Awaiting Outcome rows are visible without extra filtering.
- AC-4 Given `needing_outcome` is 0, Then no banner is rendered.
- AC-5 Given an outcome is saved from the details dialog, Then the banner count refreshes from the server and never goes below zero locally.
- AC-6 Given a user without `appointment.view`, Then the banner and its data are not reachable.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_APPOINTMENTS_OUTCOME_BANNER | {count} past appointments need an outcome — open it and mark Completed or Didn't attend | Banner (plural) |
| ADMIN_APPOINTMENTS_OUTCOME_BANNER_ONE | 1 past appointment needs an outcome — open it and mark Completed or Didn't attend | Banner (singular) |
| ADMIN_APPOINTMENTS_OUTCOME_SHOW_BUTTON | Show | Banner button |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-053-01 | Component | P0 | needing_outcome 3 | Render | Banner plural text | AC-1 |
| TC-ADM-053-02 | Component | P1 | needing_outcome 1 | Render | Singular text | AC-2 |
| TC-ADM-053-03 | E2E | P1 | Banner visible | Click Show | Past tab active, Awaiting Outcome rows listed | AC-3 |
| TC-ADM-053-04 | Component | P1 | needing_outcome 0 | Render | No banner | AC-4 |
| TC-ADM-053-05 | E2E | P1 | Banner 1 | Save an outcome | Banner disappears after refetch | AC-5 |
| TC-ADM-053-06 | Authz | P0 | No appointment.view | Call list | 403, no banner | AC-6 |
| TC-ADM-053-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Banner above the tabs from the ERP's `needing_outcome` ('N past appointments need an outcome — open it and mark Completed or Didn't attend', singular for one, nothing for zero). Show opens the Past tab. After an outcome is saved the list is read again, so the count comes from the server. Not checked in a browser.
