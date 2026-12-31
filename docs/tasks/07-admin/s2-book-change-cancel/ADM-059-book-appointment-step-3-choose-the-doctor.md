# ADM-059 — Book appointment Step 3: choose the doctor

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: no practitioner list endpoint for a clinic and service, no 'next free' (B36 free slots); ERP task id for practitioner list to be assigned |
| Depends on | ADM-058, ADM-074 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.3, 10.1 |

**Description** — Practitioner cards for the chosen service at the chosen clinic. Header '<Service> · <left> of <total> visits left'. Each card: name, '<Service> · <n> yrs', 'Next free <date> · in person & online / online only / in person only'; practitioners not bookable in the app are marked 'front desk only' but remain bookable by the clinic. Note for Endocrinologist & Dietitian: 'The dietitian is assigned automatically — whoever is free right after the doctor.' Exactly one practitioner must be chosen.

Waiting on ERP: the 74 documented endpoints give practitioners only inside `day_view` columns and appointment rows; there is no 'list practitioners of a clinic and service' and no 'next free date' (B36). Open question 14: ERP to provide a practitioner list (with years of experience, sees patients, bookable in app, FRD 10.1) and next free date. Fallback if the ERP will not: derive practitioners from `day_view` columns (no experience/next-free text).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Cards, selection, note, 'front desk only' marker, active practitioners only. Out: Practitioner master (ADM-074).

**Acceptance criteria**
- AC-1 Given Step 3, Then only active practitioners of the service's department at the chosen clinic are shown as cards.
- AC-2 Given a card, Then it shows the name, '<Service> · <n> yrs' (hidden when not set) and 'Next free <date> · in person & online', 'online only' or 'in person only'.
- AC-3 Given a practitioner is not bookable in the app, Then the card has the 'front desk only' marker and can still be selected.
- AC-4 Given the service is Endocrinologist & Dietitian, Then the note 'The dietitian is assigned automatically — whoever is free right after the doctor.' is shown.
- AC-5 Given no practitioner is selected, Then 'Continue' is disabled; selecting one enables it.
- AC-6 Given the clinic has no active practitioner for the service, Then 'No practitioners available for this service at this clinic' is shown and Continue stays disabled.
- AC-7 Given a practitioner id outside the clinic is replayed to `scheduling.book`, Then the ERP answers SLOT_TAKEN or OUT_OF_SCOPE and the UI shows the mapped message.
- AC-8 Given the user lacks `appointment.book`, Then the step is not reachable.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BOOK_STEP3_TITLE | Choose the doctor | Step 3 heading |
| ADMIN_BOOK_STEP3_HEADER | {service} · {left} of {total} visits left | Step 3 header |
| ADMIN_BOOK_DOCTOR_EXPERIENCE | {service} · {years} yrs | Card |
| ADMIN_BOOK_DOCTOR_NEXT_FREE_BOTH | Next free {date} · in person & online | Card |
| ADMIN_BOOK_DOCTOR_NEXT_FREE_ONLINE | Next free {date} · online only | Card |
| ADMIN_BOOK_DOCTOR_NEXT_FREE_IN_PERSON | Next free {date} · in person only | Card |
| ADMIN_BOOK_DOCTOR_FRONT_DESK_BADGE | front desk only | Card |
| ADMIN_BOOK_DOCTOR_AUTO_NUTRITIONIST_NOTE | The dietitian is assigned automatically — whoever is free right after the doctor. | Note |
| ADMIN_BOOK_DOCTOR_EMPTY | No practitioners available for this service at this clinic | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-059-01 | E2E | P1 | Clinic with 2 endocrinologists, 1 inactive | Open Step 3 | Two active cards only | AC-1 |
| TC-ADM-059-02 | Component | P1 | Card fixtures with 3 modes | Render | Next free text variants | AC-2 |
| TC-ADM-059-03 | Component | P1 | Not bookable in app | Render and select | Marker; selectable | AC-3 |
| TC-ADM-059-04 | Component | P2 | Combined service | Render | Note shown | AC-4 |
| TC-ADM-059-05 | Component | P0 | No selection | Check Continue | Disabled then enabled | AC-5 |
| TC-ADM-059-06 | Component | P1 | Clinic with no practitioner | Render | Empty text | AC-6 |
| TC-ADM-059-07 | API | P1 | Foreign practitioner id | Replay book | Mapped error | AC-7 |
| TC-ADM-059-08 | Authz | P0 | Without appointment.book | Open | 403 | AC-8 |
| TC-ADM-059-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**ERP questions (2026-12-16)** — Checked the v2 guide: there is no endpoint that lists the practitioners of a clinic for a service (with the modes they offer), so Step 3 cannot be built on the real ERP. Needed from the ERP team: a practitioner list per clinic and service, with id, name, role, service and modes.

**Update 2026-12-16 (ERP guide v3)** — Still waiting: no practitioner list for a clinic and service.

**Progress notes (2026-12-18)** — Step 3 built on the contract the ERP promised on 2026-12-17 (`portal.scheduling.practitioners`: id, name, years, sees, bookable_in_app, next_free). It is not in guide v4, so the route answers an error today and the step shows 'The doctors can't be loaded right now.' with Try again. As the ERP asked, practitioners are not guessed from `day_view`. Status stays WAITING EXTERNAL until the endpoint ships; then only the route's mapping may need a touch. Tests: TC-ADM-059-01 to 07.
