# ADM-074 — Practitioner master fields for the app (experience, sees patients, bookable in app)

| Field | Value |
| ----- | ----- |
| Epic | S4 Online visit links, practitioner schedules and booking rules |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: no portal endpoint for the practitioners and appointment types masters (capability `masters.practitioners`, Business Admin); ERP task id to be assigned |
| Depends on | ADM-050, FND-006 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 10.1, 10.2, 10.3 |

**Description** — Three fields are added to the Healthcare Practitioner master for the app's 'Choose your doctor' card: Years of experience (optional whole number 0-60, shown '<Service> · 12 yrs'), Sees patients (In person & online, In person only, Online only; default In person & online; drives the In person / Online options in booking Step 4) and Bookable in the app (off = not shown to patients but the clinic can still book; default on for endocrinologists and dietitians, off for the counsellor and the psychologist). Appointment types stay unchanged (default duration, Online allowed, Who can book). Clinic address (mandatory for live clinics) and Live belong to Super-admin > Staff & clinics: see ADM-0xx (other FRD, Admin & Super-admin Portal).

The screen is the practitioner master form (Masters > Practitioners, not in the Admin sidebar of the Figma; Open question 32: where is it reached from?). Visible only with `masters.practitioners`.

**Scope** — In: Three fields in the practitioner form, defaults per role, validation, read-only display for roles without the capability, effect on Step 3 and Step 4 of booking. Out: Rest of the practitioner master; clinic address.

**Acceptance criteria**
- AC-1 Given the practitioner form, Then Years of experience accepts a whole number from 0 to 60 or empty; other values show an inline error.
- AC-2 Given Sees patients, Then the options are 'In person & online', 'In person only', 'Online only' with 'In person & online' as the default for new practitioners.
- AC-3 Given Bookable in the app, Then a new endocrinologist or dietitian defaults to on and a new counsellor or psychologist defaults to off.
- AC-4 Given the form is saved, Then the ERP is called with the optimistic-concurrency token and success is shown only after confirmation; a stale token shows the conflict message.
- AC-5 Given a practitioner with 'Online only', Then booking Step 4 (ADM-060) disables 'In person' for that practitioner.
- AC-6 Given a practitioner with Bookable in the app off, Then Step 3 (ADM-059) shows 'front desk only'.
- AC-7 Given a user without `masters.practitioners`, Then the form is not reachable and the server refuses writes.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PRACTITIONER_EXPERIENCE_LABEL | Years of experience | Field |
| ADMIN_PRACTITIONER_EXPERIENCE_ERROR | Enter a whole number from 0 to 60. | Validation |
| ADMIN_PRACTITIONER_SEES_LABEL | Sees patients | Field |
| ADMIN_PRACTITIONER_SEES_BOTH | In person & online | Option |
| ADMIN_PRACTITIONER_SEES_IN_PERSON | In person only | Option |
| ADMIN_PRACTITIONER_SEES_ONLINE | Online only | Option |
| ADMIN_PRACTITIONER_BOOKABLE_LABEL | Bookable in the app | Switch |
| ADMIN_PRACTITIONER_BOOKABLE_HELPER | When off, the practitioner is not shown to patients but the clinic can still book them. | Helper |
| ADMIN_PRACTITIONER_SAVED_TOAST | Practitioner saved | Toast |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-074-01 | Component | P1 | Values -1, 61, 12, empty | Type | Errors for -1/61; 12 and empty accepted | AC-1 |
| TC-ADM-074-02 | Component | P1 | New practitioner | Open form | Default 'In person & online' | AC-2 |
| TC-ADM-074-03 | Component | P1 | Role endocrinologist / counsellor | Create | Bookable on / off | AC-3 |
| TC-ADM-074-04 | API | P0 | Stale modified | Save | Conflict message; nothing shown as saved | AC-4 |
| TC-ADM-074-05 | E2E | P2 | Online-only practitioner | Book | In person disabled | AC-5 |
| TC-ADM-074-06 | E2E | P2 | Not bookable in app | Step 3 | 'front desk only' | AC-6 |
| TC-ADM-074-07 | Authz | P0 | Clinic Admin without masters.practitioners | Open form; replay save | Hidden; 403 | AC-7 |
| TC-ADM-074-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |
