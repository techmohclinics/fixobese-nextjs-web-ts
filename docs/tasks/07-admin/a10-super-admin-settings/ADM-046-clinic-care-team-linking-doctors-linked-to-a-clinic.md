# ADM-046 — Clinic care-team linking (doctors linked to a clinic)

| Field | Value |
| ----- | ----- |
| Epic | A10 Super-admin settings: privacy, terms, clinics, care team, staff |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); the care team can be read in `portal.patient.overview` but no endpoint links staff to clinics |
| Depends on | ADM-045, FND-015, FND-017, SHR-003 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 7.3 Doctors Linked to a Clinic, 8 Notifications & Audit Trail |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Staff & clinics > Clinics > Configure > Care team. Care staff are linked to a clinic and every patient of that clinic gets them by default; staff are not picked per patient. Role Groups: one group per role (Endocrinologist, Dietitian, Personal trainer (FRD: Gym trainer), Counsellor); new roles added later (for example Psychologist) appear as new groups without other change. For each group a multi-select of active staff with that role; a staff member can be linked to several clinics. Validation: a live clinic must have at least one endocrinologist linked. Effects: a new patient of the clinic gets all linked staff in their care team; linking a new staff member adds them to the care teams of the clinic's existing patients, unlinking removes them (past consultations, notes and history stay); when a patient's clinic changes the care team switches to the new clinic's staff. Effect on packages: only services whose role has at least one linked staff member can be added to a package for this clinic (Appointment Booking FRD 9.1, see ADM-076 and ADM-077, other FRD). Who edits: Admin / Support their assigned clinics; Super-admin all clinics. Conflict: the capability `masters.staff_clinics` ('Manage staff and clinics') is Business Admin only in the ERP appendix, so Clinic Admin cannot edit unless the ERP grants it (Open question 1); the appendix also lists `patient.assign_care_team` for per-patient assignment, which this FRD removes (see ADM-019). Linking/unlinking and the resulting care-team changes are audited with user, role, clinic, staff member and timestamp. Open question 2: consequence when unlinking the last endocrinologist of a live clinic with existing patients.

**Scope** — In: role-group multi-selects, validation, save, effect preview ('N patients affected'), audit expectations. Out: Patient details care-team card (SHR-003, ADM-019).

**Acceptance criteria**
- AC-1 Given Configure > Care team, When it opens, Then one group per role is shown (Endocrinologist, Dietitian, Personal trainer, Counsellor, and any other role the server returns) each with a multi-select of active staff of that role.
- AC-2 Given a role the server returns that has no predefined label, When rendered, Then a group with the role's name appears without code changes.
- AC-3 Given a live clinic with no endocrinologist selected, When the user saves, Then the error 'A live clinic must have at least one endocrinologist linked.' shows and nothing is saved.
- AC-4 Given the user links or unlinks staff and confirms, When the server confirms, Then the group shows the new state and a notice states how many existing patients' care teams change; before the answer nothing changes.
- AC-5 Given an Admin of clinic A, When the dialog for clinic B is requested or saved, Then the server answers 403 OUT_OF_SCOPE and no staff names of clinic B are shown.
- AC-6 Given inactive or deactivated staff, When the multi-select loads, Then they are not offered.
- AC-7 Given the audit rule, When linking changes, Then user, role, clinic, staff member and time are recorded server-side (contract test).
- AC-8 Given a user without the managing capability, When the tab renders, Then it is read-only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CARE_TEAM_LINK_TITLE | Care team | Tab / section title |
| ADMIN_CARE_TEAM_LINK_SUBTITLE | Doctors and other care staff linked to this clinic. Every patient of the clinic gets them by default. | Subtitle |
| ADMIN_CARE_TEAM_GROUP_ENDOCRINOLOGIST | Endocrinologist | Group heading |
| ADMIN_CARE_TEAM_GROUP_DIETITIAN | Dietitian | Group heading |
| ADMIN_CARE_TEAM_GROUP_TRAINER | Personal trainer | Group heading |
| ADMIN_CARE_TEAM_GROUP_COUNSELLOR | Counsellor | Group heading |
| ADMIN_CARE_TEAM_SELECT_PLACEHOLDER | Select staff | Multi-select placeholder |
| ADMIN_CARE_TEAM_ENDO_REQUIRED_ERROR | A live clinic must have at least one endocrinologist linked. | Error |
| ADMIN_CARE_TEAM_EFFECT_NOTICE | This changes the care team of {count} existing patients. | Notice |
| ADMIN_CARE_TEAM_SAVED_TOAST | Care team saved. | Toast |
| ADMIN_CARE_TEAM_SAVE_ERROR | We could not save the care team. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-046-01 | API | P1 | Mock 4 roles + Psychologist | Open | 5 groups incl. new role | AC-1 |
| TC-ADM-046-02 | Component | P2 | Unknown role 'Psychologist' | Render | Group with that name | AC-2 |
| TC-ADM-046-03 | Component | P0 | Live clinic, none selected | Save | Error; no request | AC-3 |
| TC-ADM-046-04 | API | P1 | Mock 120 affected patients | Save; confirm | Notice with 120; change after response | AC-4 |
| TC-ADM-046-05 | Authz | P0 | Admin of A; clinic B | Open/POST | 403; no B staff names | AC-5 |
| TC-ADM-046-06 | API | P2 | Staff list with a deactivated person | Open | Not offered | AC-6 |
| TC-ADM-046-07 | API | P1 | ERP contract test | Link then unlink | Two audit entries with required fields | AC-7 |
| TC-ADM-046-08 | Authz | P0 | Read-only user | Open | No editing controls | AC-8 |
| TC-ADM-046-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
