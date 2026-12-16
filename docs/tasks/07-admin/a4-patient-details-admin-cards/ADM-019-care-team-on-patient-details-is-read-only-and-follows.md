# ADM-019 — Care team on Patient details is read-only and follows the clinic

| Field | Value |
| ----- | ----- |
| Epic | A4 Patient details: admin cards and actions |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P3 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (per-patient care-team editing is a contradiction to settle, Open question 1) |
| Depends on | SHR-003, ADM-005, ADM-046 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 7.3 Doctors Linked to a Clinic (Who Can Edit; Effect on Patients) |

**Description** — SHR-003 already shows the Care team card read-only (Counsellor, Endocrinologist, Dietitian, Personal trainer from `portal.patient.overview` `care_team`, capability `care_team.view`). The FRD says the care-team selector on Patient details becomes read-only and shows the clinic's linked staff, because staff are linked to clinics (ADM-046), not picked per patient. Admin-specific part of this task: a helper line on the card 'The care team comes from the clinic. Change it in Staff & clinics.' with a link for users holding `masters.staff_clinics`; the trainer change action belongs to the Activity FRD (see the trainer tasks of the Activity & Exercise FRD (s6 epic), `trainer.assign`). Open question 1 (contradiction): the ERP appendix lists `patient.assign_care_team` ('Assign the care team', Business Admin and Clinic Admin) but the FRD removes per-patient assignment and the ERP guide has no endpoint for it; confirm that no per-patient assignment UI is built. Open question 2: whether the patient's clinic change (not in the FRDs as an Admin action; only described as an effect) is exposed anywhere.

**Scope** — In: helper line and link, absence of edit controls, tests. Out: The card itself, clinic linking (ADM-046).

**Acceptance criteria**
- AC-1 Given Patient details for any role, When the Care team card renders, Then it contains no edit, add or remove control for staff.
- AC-2 Given a user holding `masters.staff_clinics`, When the card renders, Then the line 'The care team comes from the clinic. Change it in Staff & clinics.' links to the clinic care-team settings; other users see the line without a link.
- AC-3 Given `care_team` is null (no `care_team.view`), When Patient details renders, Then the card is not drawn.
- AC-4 Given a role without staff linked in a group, When rendered, Then the role row shows '—' (existing: PATIENT_VALUE_NONE_LABEL).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CARE_TEAM_FROM_CLINIC_HELPER | The care team comes from the clinic. Change it in Staff & clinics. | Card helper |
| ADMIN_CARE_TEAM_FROM_CLINIC_LINK | Staff & clinics | Link text |
| existing: PATIENT_CARE_TEAM_TITLE | Care team | Card title |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-019-01 | Component | P2 | Any role | Render card | No edit control in DOM | AC-1 |
| TC-ADM-019-02 | Authz | P1 | With / without masters.staff_clinics | Render | Link / plain text | AC-2 |
| TC-ADM-019-03 | API | P2 | care_team null | Render | Card absent | AC-3 |
| TC-ADM-019-04 | Component | P3 | Empty Gym Trainer group | Render | '—' in that row | AC-4 |
| TC-ADM-019-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — The Care team card (SHR-003) already had no edit, add or remove control. Added the helper line 'The care team comes from the clinic. Change it in Staff & clinics.' for admin users (shown when the user can book, the admin marker on that page) and an optional link (`staffClinicsHref`), drawn only when an address is given. Not done: the link itself. This portal has no Staff & clinics screen (the Super-admin works in the ERP's portal and ADM-005 forbids one), so the patient page passes no address and the line shows as text for everybody, including users with `masters.staff_clinics`; AC-2's link needs the ERP portal's address from you. Open question 1 stands: no per-patient assignment UI was built. The empty-role dash and the absent card for a null `care_team` were already in place and are tested here and in SHR-003.
