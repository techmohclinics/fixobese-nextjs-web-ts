# ADM-045 — Staff & clinics: Clinics list and Configure dialog (live clinics for the app)

| Field | Value |
| ----- | ----- |
| Epic | A10 Super-admin settings: privacy, terms, clinics, care team, staff |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); only the read-only `portal.patient.clinics` exists; capability `masters.staff_clinics` (Business Admin) |
| Depends on | FND-013, FND-017, ADM-005, ADM-038 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 7.1 Clinics Shown in the App |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Super-admin screen Administration > Staff & clinics > Clinics, with the existing Configure dialog. Onboarding effect (FRD 7.1): Clinic Phone (shown in the app; mandatory), Clinic Number (printed on prescriptions; optional), Working Hours (mandatory), 'Live — Patients Can Choose This Clinic' checkbox (only live clinics appear in the app's 'Your clinic' dropdown on 'Tell us about yourself'; at least one clinic must stay live). The dialog also has an 'Edit app contact details' button opening the Clinic details form (ADM-038), a 'Care team' sub-tab (ADM-046) and keeps its existing fields. Clinic Phone is kept in step with the Reception Phone of Clinic details. Conflict to settle: the FRD describes the dialog as 'existing', but no portal screen exists yet in this app and the ERP offers only a read-only clinic list (`id`, `code`, `name`, `is_live`). Open question 1: clinic create/edit endpoints and the clinic code rule; Open question 2: Working Hours format (free text vs structured with ADM-038 opening hours).

**Scope** — In: clinics table, Configure dialog, live rule, entry points to Clinic details and Care team. Out: Care team linking (ADM-046), contact details form (ADM-038).

**Acceptance criteria**
- AC-1 Given a Business Admin, When Staff & clinics > Clinics opens, Then every clinic is listed with name, code, 'Live' state and a Configure action.
- AC-2 Given the Configure dialog, When Clinic Phone or Working Hours is empty, Then a field error shows and Save is disabled; Clinic Number is optional.
- AC-3 Given the Live checkbox, When it is the last live clinic and the user unticks it, Then the change is blocked with 'At least one clinic must stay live.'
- AC-4 Given the dialog, When 'Edit app contact details' is pressed, Then the Clinic details form (ADM-038) opens for the same clinic.
- AC-5 Given Save, When the server confirms, Then the dialog closes and the list shows the new state; nothing shows as saved earlier.
- AC-6 Given a user without `masters.staff_clinics`, When the route is opened, Then the forbidden state shows and writes are refused by the server with 403.
- AC-7 Given the audit rule, When a clinic is changed, Then user, role, clinic and time are recorded server-side.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CLINICS_TITLE | Clinics | Page title |
| ADMIN_CLINICS_COLUMN_NAME | Clinic | Column |
| ADMIN_CLINICS_COLUMN_CODE | Code | Column |
| ADMIN_CLINICS_COLUMN_LIVE | Live | Column |
| ADMIN_CLINICS_CONFIGURE_BUTTON | Configure | Row action |
| ADMIN_CLINICS_CONFIGURE_TITLE | Configure {clinic} | Dialog title |
| ADMIN_CLINICS_PHONE_LABEL | Clinic Phone (shown in the app) | Field |
| ADMIN_CLINICS_NUMBER_LABEL | Clinic Number (printed on prescriptions) | Field |
| ADMIN_CLINICS_HOURS_LABEL | Working Hours | Field |
| ADMIN_CLINICS_LIVE_LABEL | Live — Patients Can Choose This Clinic | Checkbox |
| ADMIN_CLINICS_LAST_LIVE_ERROR | At least one clinic must stay live. | Error |
| ADMIN_CLINICS_EDIT_CONTACT_BUTTON | Edit app contact details | Button |
| ADMIN_CLINICS_SAVED_TOAST | Clinic saved. | Toast |
| ADMIN_CLINICS_REQUIRED_ERROR | This field is required. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-045-01 | API | P1 | 5 clinics | Open | All listed with live state | AC-1 |
| TC-ADM-045-02 | Unit | P1 | Empty phone/hours | Save | Errors | AC-2 |
| TC-ADM-045-03 | Component | P0 | Only one live clinic | Untick Live | Blocked with message | AC-3 |
| TC-ADM-045-04 | E2E | P2 | Dialog open | Click Edit app contact details | Clinic details form opens | AC-4 |
| TC-ADM-045-05 | API | P0 | Delayed success | Save | Update after response | AC-5 |
| TC-ADM-045-06 | Authz | P0 | Clinic Admin | Open route; POST | Forbidden; 403 | AC-6 |
| TC-ADM-045-07 | API | P1 | ERP contract test | Save | Audit entry | AC-7 |
| TC-ADM-045-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
