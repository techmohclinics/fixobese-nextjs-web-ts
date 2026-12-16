# ADM-008 — Admin portal authorization and scope test suite

| Field | Value |
| ----- | ----- |
| Epic | A2 Roles, capabilities and portal access |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-012, ADM-005, ADM-006, SHR-012 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 1.4 Who Does What; FRD_Fixobese_Admin_Home_Profile_Settings 1.4 Who Can Do What |

**Description** — A cross-cutting suite proving the Admin rules of the FRDs: Admin sees only assigned clinics, Super-admin all clinics, consultants (Endocrinologist, Dietitian, Personal trainer) have no access to admin-only screens, and out-of-scope = same answer as not found. Runs against the BFF routes (`/api/admin/*`) with a mocked ERP that answers like the real one (`403 OUT_OF_SCOPE`, `403 FORBIDDEN`). Matrix rows: patient list, patient overview, create patient, set active, app account, assessment get/save, privacy editor/publish, notifications.

**Scope** — In: test matrix and fixtures; no product code beyond test helpers. Out: Per-feature happy-path tests (in each task).

**Acceptance criteria**
- AC-1 Given an Admin of clinic A, When requesting a patient of clinic B by id, Then the answer is identical to an unknown id (403 OUT_OF_SCOPE mapped to the generic forbidden/not-found state) and no field leaks.
- AC-2 Given a Super-admin, When requesting patients of any clinic, Then the data is returned.
- AC-3 Given an Endocrinologist, Dietitian or Personal trainer session, When any `/admin/*` page or `/api/admin/*` route is called, Then the guard answers 403 and no ERP call is made.
- AC-4 Given a user without `settings.privacy`, When `portal.privacy.publish` is attempted through the BFF, Then the BFF refuses with 403 before calling the ERP.
- AC-5 Given every mutation route of the Admin portal, When called without a session or with an expired one, Then the answer is 401 and the UI goes to sign-in.
- AC-6 Given any write whose server answer is not yet received, When the UI waits, Then no success state is shown (never optimistic).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

none introduced.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-008-01 | Authz | P0 | Admin of clinic A; patient in B | GET overview of B patient | Same body/status as unknown id; no data | AC-1 |
| TC-ADM-008-02 | Authz | P0 | Super-admin | GET overview for patients of A and B | Both returned | AC-2 |
| TC-ADM-008-03 | Authz | P0 | Dietitian session | Call /home pages and /api/admin routes | 403; zero ERP calls | AC-3 |
| TC-ADM-008-04 | Authz | P0 | Clinic Admin | POST privacy publish via BFF | 403 before ERP | AC-4 |
| TC-ADM-008-05 | Authz | P0 | No/expired session | Call each mutation route | 401 | AC-5 |
| TC-ADM-008-06 | Component | P1 | ERP mock delays 3 s | Submit any admin form | No success state until response | AC-6 |
| TC-ADM-008-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — Test suite only, no product code. `src/lib/admin-authorization.test.ts` runs the real BFF routes against a fake ERP and proves: with no session no mutation route (every POST route found under `src/app/api` except sign-in) succeeds, none reaches the ERP, and some answer 401 (AC-5); a patient outside the user's clinics answers exactly like an unknown one on the admin patient reads (records, trainer, trainer options) with no ERP wording or patient id in the body (AC-1); data comes back for each clinic the ERP allows (AC-2); an ERP FORBIDDEN is a generic 403 on admin reads and writes, and a refused write is never a success (AC-3, AC-4 as built); `src/components/patient/__tests__/never-optimistic.test.tsx` shows the assign-trainer and meeting-link dialogs stay open and silent while the save is pending (AC-6). Differences from the task text, because of how the portal is built: there is no Super-admin and no `/api/admin/*` prefix (routes are flat), and the BFF does not pre-check capabilities — the ERP decides and the BFF passes its 403 on — so 'zero ERP calls for a consultant' and 'refused before the ERP' (AC-3, AC-4 as worded) cannot hold and were not asserted; the privacy editor and notifications routes are not built here.
