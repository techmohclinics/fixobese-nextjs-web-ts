# ADM-077 — Package builder form and validations

| Field | Value |
| ----- | ----- |
| Epic | S5 Packages and visits left |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B15 to B18 (packages) not built |
| Depends on | ADM-076, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 9.1 |

**ERP guide v2 (2026-12-15)** — `portal.packages.package_options` and `portal.packages.save_package` exist (`modified` always sent, CONFLICT on a stale one). A Clinic Admin can change a package only when all its clinics are theirs.

**Description** — Builder for '+ New package' and edit. Fields: Package name (mandatory, unique, max 60; shown in the app header e.g. 'Basic package'), Clinics (mandatory; Admin / Support can choose only their assigned clinics), Duration (months; mandatory whole number 1-24; shown in the app as '<name> · N months'), Services (one row per service: Endocrinologist, Dietitian, Personal trainer, each with Sessions 0-50 and Free trial 0-3; at least one row with 1 or more sessions or trials; each service once; a service can be added only if at least one practitioner of that role is linked to the selected clinics, Admin & Super-admin FRD 7.3, other FRD), Status Active / Inactive (Inactive packages cannot be assigned to new patients). Free trial is booked separately and counted apart. Optimistic concurrency per ERP masters pattern (send the token; stale = conflict) to be confirmed with B15-B18.

**Scope** — In: Form, row editor, validations, save, concurrency, inactive rule. Out: List (ADM-076), assigning to patients (ADM-078).

**Acceptance criteria**
- AC-1 Given the form, Then Package name is mandatory, unique and limited to 60 characters; duplicates show an inline error from the server field error.
- AC-2 Given Clinics, Then at least one is required and Admin / Support can pick only their assigned clinics.
- AC-3 Given Duration, Then a whole number from 1 to 24 is required.
- AC-4 Given Services, Then each service can be added once, Sessions accept 0-50 and Free trial 0-3, and at least one row must have 1 or more sessions or trials.
- AC-5 Given a service with no practitioner of that role linked to the selected clinics, Then it cannot be added and the reason is shown.
- AC-6 Given Save, Then success is shown only after the ERP confirms; a stale token shows the conflict message and reloads.
- AC-7 Given Status is Inactive, Then the package stays listed but is not offered when assigning (ADM-078).
- AC-8 Given a user without `package.edit` or a clinic outside scope, Then the server refuses with 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PACKAGE_FORM_TITLE_NEW | New package | Dialog/page title |
| ADMIN_PACKAGE_FORM_TITLE_EDIT | Edit package | Title |
| ADMIN_PACKAGE_NAME_LABEL | Package name | Field |
| ADMIN_PACKAGE_NAME_ERROR | Enter a unique package name of up to 60 characters. | Validation |
| ADMIN_PACKAGE_CLINICS_LABEL | Clinics | Field |
| ADMIN_PACKAGE_CLINICS_ERROR | Choose at least one clinic. | Validation |
| ADMIN_PACKAGE_DURATION_LABEL | Duration (months) | Field |
| ADMIN_PACKAGE_DURATION_ERROR | Enter a whole number from 1 to 24. | Validation |
| ADMIN_PACKAGE_SERVICES_LABEL | Services | Section |
| ADMIN_PACKAGE_SESSIONS_LABEL | Sessions | Field |
| ADMIN_PACKAGE_TRIAL_LABEL | Free trial | Field |
| ADMIN_PACKAGE_SERVICES_ERROR | Add at least one service with 1 or more sessions or trials. | Validation |
| ADMIN_PACKAGE_SERVICE_NO_PRACTITIONER | No practitioner of this role is linked to the selected clinics. | Helper |
| ADMIN_PACKAGE_STATUS_LABEL | Status | Field |
| ADMIN_PACKAGE_SAVED_TOAST | Package saved | Toast after server OK |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-077-01 | Component | P0 | Empty/long/duplicate name | Type | Errors | AC-1 |
| TC-ADM-077-02 | Authz | P0 | Clinic Admin with 1 clinic | Open clinics | Only own clinic | AC-2, AC-8 |
| TC-ADM-077-03 | Component | P1 | 0, 25, 1.5 | Type duration | Errors for 0/25/1.5 | AC-3 |
| TC-ADM-077-04 | Component | P1 | Sessions 51; trial 4; both 0 | Type | Errors; at least one row rule | AC-4 |
| TC-ADM-077-05 | Component | P1 | Clinic without dietitian | Add dietitian | Refused with reason | AC-5 |
| TC-ADM-077-06 | API | P0 | Valid; then stale token | Save twice | Saved after OK; conflict on stale | AC-6 |
| TC-ADM-077-07 | E2E | P2 | Inactive package | Open assign dialog | Not offered | AC-7 |
| TC-ADM-077-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Builder dialog on the same page: name (required, 60), clinics (check boxes from `package_options`, so a Clinic Admin sees only their own), duration 1-24 whole months, one row per service (Endocrinologist, Dietitian, Personal trainer) with Sessions 0-50 and Free trial 0-3, Status Active / Inactive. A service row is disabled with the reason when none of the chosen clinics has staff for it. At least one row needs a session or trial. Save sends all three rows (the ERP drops empty ones) and `modified` on an edit; the ERP's messages (duplicate name, clinic outside scope, staff check) come back on the field or the form; 409 for a stale token. A package that also belongs to clinics the user does not manage (`can_edit` false) opens read only with an explanation. The success toast of the task is the dialog closing and the list reloading (the shared master page has no toast). Not tried against the real ERP (it writes packages). Assigning a package (ADM-078) and the in-use rule of the app stay with the ERP (B16 to B18).

## Update (2026-12-30)
- Package rows are sent with the service `dietitian` and read from `nutritionist` or `dietitian` (guide v6). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
