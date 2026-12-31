# ADM-100 — Medicines tab for Admin: capabilities, scope and Prescribe visibility

| Field | Value |
| ----- | ----- |
| Epic | Patient medicines (Admin view) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (endpoints documented: portal.medicines.summary/card/day/history) |
| Depends on | SHR-002, SHR-009, SHR-009b, SHR-009c, SHR-011, FND-006, FND-012 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 1.3, 2, 2.1, 2.4, 3 |

**Description** — Mounts the shared Medicines tab (SHR-009 summary and schedule, SHR-009b dose history) in the patient details shell (SHR-002) for staff who hold only admin roles (Clinic Admin, Business Admin). The tab content is NOT re-specified here. This task only specifies what is admin-specific: the tab is shown when `me.capabilities` contains `prescription.view`; data scope is the role's scope (Clinic Admin = linked clinics, Business Admin = all clinics); the 'Prescribe' action slot is shown only when the server says `can_prescribe` = true. FRD 2.1 and 3 say Admin / Support and Super-admin can prescribe 'when needed'; the ERP guide gives `prescription.issue` to the Endocrinologist only and `prescriptions.issue` answers 403 FORBIDDEN 'Only a doctor can issue a prescription.' The ERP guide wins: for admin roles `can_prescribe` is false and no Prescribe button is drawn (see ADM-101). Open question 1: does the BA want admin roles to prescribe (ERP change) or is the FRD sentence dropped?

**Scope** — In: tab visibility from capability, scope behaviour, Prescribe slot gating by `can_prescribe`, out-of-scope handling, empty and error states, URL `?tab=medicines`. Out: tab bodies (SHR-009, SHR-009b), prescribing (END-013..END-019, ADM-101), PDF (ADM-102).

**Acceptance criteria**
- AC-1 Given a signed-in user whose `me.capabilities` contains `prescription.view` (Clinic Admin or Business Admin), When they open Patients > patient details, Then the tab 'Medicines' is shown next to Overview, Records, Food log and Activity and `?tab=medicines` opens it.
- AC-2 Given a user without `prescription.view`, When they request `?tab=medicines`, Then the tab is not rendered, the page falls back to Overview without an error, and a direct call to `portal.medicines.summary` is refused by the server with 403.
- AC-3 Given a Clinic Admin, When they open a patient of a clinic that is not one of their linked clinics (or an unknown id), Then the page shows the same not-found state for both cases (server answers 403 OUT_OF_SCOPE for both) and no medicine data is shown.
- AC-4 Given a Business Admin, When they open a patient of any clinic, Then the Medicines tab loads.
- AC-5 Given `portal.medicines.summary` returns `can_prescribe` = false (every admin role today), Then no 'Prescribe' button is rendered anywhere on the tab; given it returns true, Then the shared Prescribe slot is rendered (END-013 entry point).
- AC-6 Given the patient has no medicines at all, Then the tab shows 'No medicines have been prescribed for this patient yet.' (existing: MEDICINE_EMPTY).
- AC-7 Given the server call fails (network or 5xx), Then an inline retry state is shown for the tab, other tabs keep working, and no stale data is presented as current.
- AC-8 Given the same patient is opened by a Dietitian, Then the tab is view-only exactly as for Admin (no Prescribe) because it is driven by `can_prescribe`, not by a role name.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| existing: PATIENT_DETAIL_TAB_MEDICINES | Medicines | Tab label (SHR-002) |
| existing: MEDICINE_EMPTY | No medicines have been prescribed for this patient yet. | Empty state (SHR-009) |
| ADMIN_MEDICINES_LOAD_ERROR | Medicines can't be loaded right now. | Inline error |
| ADMIN_MEDICINES_RETRY_BUTTON | Try again | Retry button |
| ADMIN_MEDICINES_NOT_FOUND_TITLE | Patient not found | Out-of-scope / unknown patient state (same for both) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-100-01 | Component | P0 | Admin with prescription.view | Open Medicines tab of an in-scope patient | Tab shown, summary and schedule render (SHR-009) | AC-1 |
| TC-ADM-100-02 | Authz | P0 | User without prescription.view | Open ?tab=medicines; call medicines.summary directly | Tab hidden, falls back to Overview; server 403 | AC-2 |
| TC-ADM-100-03 | Authz | P0 | Clinic Admin of clinic A | Open a clinic B patient and a random id | Identical not-found state; no data leaked | AC-3 |
| TC-ADM-100-04 | API | P1 | Business Admin | Open patients from two clinics | Both load | AC-4 |
| TC-ADM-100-05 | Component | P0 | Mock can_prescribe false then true | Render the tab twice | No Prescribe button, then the slot is rendered | AC-5, AC-8 |
| TC-ADM-100-06 | Component | P1 | Patient with no medicines | Open tab | Empty message shown once | AC-6 |
| TC-ADM-100-07 | Component | P1 | Medicines endpoint returns 500 | Open tab; press Try again with success | Inline error, other tabs fine, retry loads data | AC-7 |
| TC-ADM-100-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — The shared Medicines tab (SHR-009, SHR-009b) was already in the patient details for every portal; what this task added: the tab is now offered only with `prescription.view` (server page, so a `?tab=medicines` without it falls back to Overview), and the Prescribe link shows only when the ERP's `can_prescribe` is true (goes to `/prescribe?patient=<id>`; false for every admin role today, so no button for them; a portal's own slot passed as `medicinesTabActions` still wins). Out-of-scope and unknown patients already give the same not-found state, and a failed load shows Try again (existing behaviour, covered by the SHR-009 tests). Open question 1 (should admin roles prescribe) is unchanged: the ERP says no.
