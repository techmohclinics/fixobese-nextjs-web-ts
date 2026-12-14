# ADM-090 — Personal trainers screen: specification spike and trainer list

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Spike |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | BA: screen 'Personal trainers' (existing agreed design) is not described in the two FRDs; ERP: no list of trainers, availability or trial booking endpoint (only per-patient `trainer_options`); OD-10 specs E1/E2 missing |
| Depends on | ADM-082, TRN-028 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 3.1, 4.2 and FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.2, 9.5 (references only) |

**Description** — The sidebar has 'Personal trainers' (`/admin/gym-coaches`, existing SHELL_NAV_GYM_COACHES; UI role name Personal trainer). The FRDs only reference it: 'Only trainers marked Active in Personal trainers are listed' (assign dialog), the booking Step 2 button 'Open Personal trainers', the personal-trainer free trial 'is booked by the clinic through Personal trainers', and 'Session dates' (existing screen opened by 'Book session'). The spike records what the screen contains (list of trainers with Active flag, clinic, patients count, availability, session dates, trial booking), who edits Active, and the endpoint contract. A read-only skeleton is delivered.

Open question 51: who marks a trainer Active/Inactive (Super-admin via `masters.staff_clinics`, other FRD)? Open question 52: how is a trial session booked without a booking service for personal trainers in `scheduling.book`? Open question 53: shared model with weekly availability and session dates (TRN-028, OD-10)?

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Specification, contract request to ERP, skeleton page with 'not available yet' state, deep link from booking Step 2. Out: Real screen until contract exists.

**Acceptance criteria**
- AC-1 Given the spike is finished, Then a written specification exists with the list columns, the Active flag owner, availability, session dates and trial booking flows.
- AC-2 Given the specification, Then the endpoints and capabilities needed are listed and sent to the ERP team with an ERP task id recorded here.
- AC-3 Given the answers to Open questions 51 to 53, Then build tasks are added to this epic.
- AC-4 Given the menu item is opened before the contract exists, Then a read-only skeleton shows the shared 'not available yet' state and no data call is made; 'Open Personal trainers' from booking Step 2 lands on it.
- AC-5 Given a user without the guarding capability, Then the menu item is hidden and a direct visit shows the forbidden state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_GYMCOACHES_TITLE | Personal trainers | Page title (existing nav: SHELL_NAV_GYM_COACHES shows the Figma wording) |
| ADMIN_GYMCOACHES_UNAVAILABLE_TITLE | This screen is not available yet | Skeleton |
| ADMIN_GYMCOACHES_UNAVAILABLE_BODY | Personal trainers will be managed here. | Skeleton |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-090-01 | Manual/UAT | P1 | Spike finished | Review with BA/ERP | Answers recorded; contract listed | AC-1, AC-2, AC-3 |
| TC-ADM-090-02 | Component | P2 | Open the menu item | Render | Skeleton; no API call | AC-4 |
| TC-ADM-090-03 | Authz | P1 | User without guarding capability | Open URL | Forbidden state | AC-5 |
| TC-ADM-090-04 | Component | P2 | Flag off / error | Open | No crash | AC-4 |
| TC-ADM-090-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |
