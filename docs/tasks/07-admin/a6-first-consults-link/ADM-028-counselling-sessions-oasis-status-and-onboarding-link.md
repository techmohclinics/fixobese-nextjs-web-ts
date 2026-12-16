# ADM-028 — Counselling sessions: OASIS status and onboarding link

| Field | Value |
| ----- | ----- |
| Epic | A6 First consults link to onboarding |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: onboarding status on `portal.scheduling.consultations` / counsellor consult rows is not documented (no ERP task id stated; ask the ERP team); the call-back request list part is buildable now |
| Depends on | ADM-005, ADM-009, ADM-020, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 6 First Consults, 6.1 Requests & Enquiries, 6.2 Counsellor Consults; ERP guide scheduling.callbacks_list, scheduling.consultations |

**Description** — The Counselling sessions screen already exists in the Appointment Booking FRD (see ADM-066 to ADM-070, other FRD); this task adds only its link to onboarding. Counsellor Consults table columns When, Patient, Mode · join, OASIS, Status: the OASIS column shows the patient's onboarding status badge (same as the list) so staff see before the call whether the assessment is finished. A first consult can be booked even when onboarding is pending. Requests & Enquiries (call-backs from the app form, WhatsApp, phone): Patient (name and topic, e.g. 'Weight loss'), Source (App, WhatsApp or Phone call), Preference (e.g. 'Evenings'), Status, Schedule (opens the existing first-consult booking with the patient preselected). FRD vs ERP: FRD statuses are 'New / Scheduled'; the ERP statuses are New, Called, Call later, Not reachable, Session booked, Closed: follow the ERP. Source in the ERP is 'App call-back' / 'WhatsApp' / 'Phone call'. Open question: the ERP does not return the patient's onboarding status on consultation rows; needed from the ERP (or the portal must call `patient.overview` per row, which is rejected as too chatty).

**Scope** — In: OASIS column and its badge, row action to the assessment record, status and source wording. Out: The screen and booking flows (Appointment Booking FRD).

**Acceptance criteria**
- AC-1 Given a consult row with an onboarding status, When the table renders, Then the OASIS column shows the matching badge ('Awaiting patient (N/5)', 'Pending clinic · 6–7' or 'Onboarding complete').
- AC-2 Given the user presses the OASIS badge, When the user holds `patient.view`, Then the assessment record (ADM-020) of that patient opens.
- AC-3 Given onboarding is pending, When a first consult is booked, Then booking is allowed and the row still shows the pending badge.
- AC-4 Given call-back rows, When rendered, Then Source shows App call-back, WhatsApp or Phone call and Status shows the ERP status (New, Called, Call later, Not reachable, Session booked, Closed).
- AC-5 Given the ERP does not return onboarding status for a row, When the table renders, Then the OASIS cell shows '—' and no per-row overview request is made.
- AC-6 Given the user lacks `appointment.view` / `callback.work`, When the screen is requested, Then the server refuses and no rows are shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CONSULTS_COLUMN_OASIS | OASIS | Column |
| ADMIN_CONSULTS_OASIS_OPEN_ARIA | Open the onboarding assessment of {patient} | Badge link aria-label |
| ADMIN_CALLBACKS_STATUS_NEW | New | Status chip |
| ADMIN_CALLBACKS_STATUS_CALLED | Called | Status chip |
| ADMIN_CALLBACKS_STATUS_CALL_LATER | Call later | Status chip |
| ADMIN_CALLBACKS_STATUS_NOT_REACHABLE | Not reachable | Status chip |
| ADMIN_CALLBACKS_STATUS_SESSION_BOOKED | Session booked | Status chip |
| ADMIN_CALLBACKS_STATUS_CLOSED | Closed | Status chip |
| existing: PATIENT_ONBOARDING_*_BADGE | from SHR-013 | OASIS cell |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-028-01 | API | P1 | Consult rows with 3 statuses | Render | Matching badges | AC-1 |
| TC-ADM-028-02 | E2E | P2 | Row with pending badge | Click badge | Assessment record opens | AC-2 |
| TC-ADM-028-03 | E2E | P1 | Pending patient | Book first consult | Booked; badge unchanged | AC-3 |
| TC-ADM-028-04 | API | P1 | callbacks_list items | Render | ERP statuses and sources | AC-4 |
| TC-ADM-028-05 | Component | P1 | Rows without onboarding field | Render | '—'; zero overview calls | AC-5 |
| TC-ADM-028-06 | Authz | P0 | No callback.work | Open screen | Server 403; no rows | AC-6 |
| TC-ADM-028-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Not started, left WAITING EXTERNAL. The ERP guide v2 returns no onboarding status on consultation or call-back rows, so the OASIS column could only ever show a dash (AC-5), and the call-back list and the Counselling sessions screen (ADM-066 to ADM-070, other FRD) do not exist in the portal yet. Needs from the ERP team: onboarding status on consultation rows. Building the column before that adds an always-empty column.
