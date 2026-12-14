# SHR-002 — Patient Details page shell, header and tab framework

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (Endocrinologist, Dietitian; Trainer sections reusable) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW (shell; sections mount in SHR-003 onward) |
| Blocked by | none |
| Depends on | SHR-013, SHR-011 (patient header read model), FND UI primitives (tabs, shell, skeleton), FND-001/FND-004 |
| FRD reference | Endo §4, §4.1, §11; Dietitian §5, §5.1; Gym Trainer §4.1 |

**Progress (2026-12-14)** — Built: `src/components/patient/patient-details.tsx` (header with initials avatar, name, Active badge, identity line, subtitle, "← Patients", tabs from the role, `?tab=` in the URL, loading skeleton, generic not-found for missing and not-yours, error with Try again), route `GET /api/patients/<id>` (`portal.patient.overview`, header only; `OUT_OF_SCOPE` and `NOT_FOUND` give the same 404), pages `/endocrinologist/patients/<id>` and `/dietitian/patients/<id>`. Tests TC-SHR-002-01, 03, 04, 07, 09 and TC-SHR-011-06. Open: tab bodies are empty until SHR-003 onward; header-action and extras slots (AC-5) not built; sidebar highlight relies on `alsoActiveFor`; age comes from the ERP; page title is the static "Patient details" (AC-11); not checked in a browser; the trainer's patient details route is not added.

**Description.** The shell every patient-details section sits in: header (avatar, name, Active/Inactive badge, identity line, '← Patients'), the tab framework, the page subtitle, a role-specific header-button slot, per-section loading/error isolation and the out-of-scope / not-found handling that never reveals whether a patient exists. Sections (SHR-003..SHR-008, SHR-009) are separate components mounted into the Overview tab in FRD order.

**Scope**
- In: route `/patients/[patientId]` (portal wraps it), header, tabs (Overview / Activity / Medicines for Endocrinologist), `PatientSurfaceContext` provider (see "Shared composition model"), slots (`headerActions`, `overviewExtras`, `activityTab`), section skeleton/error boundaries, URL-synced tab (`?tab=`), not-found / out-of-scope page, sidebar highlight contract ('My Patients' / 'My patients' stays active while details are open).
- Out: section bodies, Prescribe & Titrate button (END), Adjust plan / Diet plan buttons (DIE), Package card (END), Activity tab content (END/TRN), Admin edit actions (none exist for these roles).

**Acceptance criteria**
- AC-1 Given an in-scope patient, When the page loads, Then the header shows an initials avatar, the full name, an 'Active' (green) or 'Inactive' (grey) badge and the identity line 'FXO-NNNN · F/M · NN yrs · <clinic>', plus '← Patients'.
- AC-2 Given the page, Then the subtitle 'The same view for every role — actions depend on who you are.' is displayed.
- AC-3 Given an Endocrinologist, Then tabs 'Overview', 'Activity' and 'Medicines' are shown and the page opens on Overview. Given a Dietitian, Then 'Overview' and 'Medicines' are shown (Activity hidden, OD-new-SHR-1) and Medicines is view-only (SHR-009). Tab visibility comes from `PatientSurfaceContext.tabs`, not from inline role checks.
- AC-4 Given `?tab=medicines` in the URL for a role that has that tab, Then it opens that tab; for a tab the role does not have (e.g. `?tab=activity` as Dietitian), Then it falls back to Overview without an error and without rendering Activity content.
- AC-5 Given the header slot, Then Endocrinologist renders 'Prescribe & Titrate' (owned by END), Dietitian renders 'Adjust plan' (owned by DIE); the shell renders slot content only and never a hard-coded role button; when no slot is supplied nothing is rendered.
- AC-6 Given '← Patients' is clicked, Then the user returns to the previous list URL including filter/search/page (SHR-001 AC-15); if there is no history entry it navigates to the portal's patient list.
- AC-7 Given the patient is out of the user's scope (other clinic, not on the care team) or does not exist, When the URL is opened, Then the page shows the generic not-found state (existing ERR not-found labels) and a link back to the list. The response, status code, copy and layout are identical for both cases; no patient name, ID echo or clinic is shown.
- AC-8 Given a patient page is open and the care team or clinic is changed so the user loses access, When any section refetches or any action is submitted, Then the next 403/404 switches the whole page to the not-found state and purges already cached patient data from memory; no stale PHI stays on screen.
- AC-9 Given one section request fails (for example Records), Then only that section shows its inline error with 'Try again'; header and other sections stay usable. Given the header request fails with a network error, Then the page shows the generic error state, not the not-found state.
- AC-10 Given the page is loading, Then a skeleton is shown per section (no layout jump > 8 px when data arrives).
- AC-11 Given the browser tab title and breadcrumb, Then they use the generic label 'Patient details' and never include the patient's name or ID (browser history/PHI).
- AC-12 Given the sidebar, Then the patient list entry ('My Patients' / 'My patients') remains highlighted while details are open (shell receives `activeNav`).
- AC-13 Given the identity line, Then age is computed from date of birth in the clinic timezone (SHR-013); a missing clinic or sex drops that segment cleanly.

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (server 403/404 parity; client has no second source of truth)  [ ] Audit (N/A: no mutation; access logging is OD-new-SHR-8, see SHR-011)  [ ] Notifications (deep link target for patient notifications)  [ ] API adapter (`getPatientHeader`)  [ ] Accessibility (tabs ARIA pattern, focus moves to tab panel heading on switch, skip link, page h1 = patient name)  [ ] Responsive (header wraps; tabs scroll horizontally <768 px)  [ ] Tests written  [ ] Docs (slot contract table)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_DETAIL_PAGE_TITLE | Patient details | Browser title, breadcrumb |
| PATIENT_DETAIL_SUBTITLE | The same view for every role — actions depend on who you are. | Subtitle |
| PATIENT_DETAIL_BACK_BUTTON | ← Patients | Back link |
| PATIENT_DETAIL_BACK_ARIA | Back to patients | Back link aria-label |
| PATIENT_DETAIL_AVATAR_ARIA | Initials of {name} | Avatar |
| PATIENT_DETAIL_TAB_OVERVIEW | Overview | Tab |
| PATIENT_DETAIL_TAB_ACTIVITY | Activity | Tab |
| PATIENT_DETAIL_TAB_MEDICINES | Medicines | Tab |
| PATIENT_DETAIL_TABS_ARIA | Patient details sections | Tablist aria-label |
| PATIENT_DETAIL_NOT_FOUND_TITLE (proposed) | Patient not found | Not-found state (if no generic ERR_PAGE_NOT_FOUND_TITLE exists, else existing) |
| PATIENT_DETAIL_NOT_FOUND_BODY (proposed) | This patient doesn't exist or you don't have access to them. | Not-found state (identical for both cases) |
| PATIENT_DETAIL_SECTION_ERROR (proposed) | This section couldn't be loaded. | Section error |
| existing: COMMON_BUTTON_TRY_AGAIN / ERR_* | retry, generic network/server/not-found | Errors |
| existing: PATIENT_STATUS_ACTIVE_BADGE, PATIENT_STATUS_INACTIVE_BADGE, PATIENT_IDENTITY_LINE_LABEL (SHR-013) | | Header |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-002-01 | E2E | P0 | Endo E1, patient FXO-0042 (F, 34, Clinic A · Surat, Active) in scope | Open details | Header 'Active' green badge, 'FXO-0042 · F · 34 yrs · Clinic A · Surat', '← Patients', subtitle exact | AC-1, AC-2 |
| TC-SHR-002-02 | Component | P1 | Patient Inactive | Render header | Grey 'Inactive' badge | AC-1 |
| TC-SHR-002-03 | Component | P0 | Contexts for Endo and Dietitian | Render shell | Endo tabs Overview/Activity/Medicines; Dietitian Overview/Medicines; opens on Overview | AC-3 |
| TC-SHR-002-04 | Component | P1 | Dietitian | Open `?tab=activity`, `?tab=medicines`, `?tab=bogus` | Overview (no Activity content in DOM); Medicines; Overview | AC-4 |
| TC-SHR-002-05 | Component | P1 | Slots provided for Endo / none provided | Render | Endo shows slot button; with no slot no button and no empty wrapper | AC-5 |
| TC-SHR-002-06 | E2E | P1 | Came from list with chip 'Active', page 2 | Click '← Patients'; also open details by direct URL then '← Patients' | Returns to same list URL; second case goes to default list | AC-6 |
| TC-SHR-002-07 | Authz | P0 | FXO-0999 exists in Clinic C (out of scope), FXO-7777 does not exist | E1 opens both URLs | Both show the identical not-found page and same HTTP status; no name/ID/clinic leaks; response bodies identical apart from timing | AC-7 |
| TC-SHR-002-08 | Authz | P0 | Page open for patient in Clinic A; admin removes dietitian from care team | Trigger refetch of Records; submit a comment | 403/404 -> whole page becomes not-found; React Query/cache entries for the patient cleared | AC-8 |
| TC-SHR-002-09 | Component | P1 | Records returns 500, others OK | Load | Only Records shows error + Try again; header and other sections visible; retry works | AC-9 |
| TC-SHR-002-10 | Component | P2 | Header request network error | Load | Generic error state, not 'Patient not found' | AC-9 |
| TC-SHR-002-11 | Unit | P2 | none | Check document title/breadcrumb for patient 'Asha Sharma' | 'Patient details' only; name absent | AC-11 |
| TC-SHR-002-12 | E2E | P2 | Sidebar present | Open details from list | 'My Patients' stays highlighted | AC-12 |
| TC-SHR-002-13 | A11y | P1 | Rendered page | Keyboard: arrow keys across tabs, Enter; screen reader | Tab pattern per WAI-ARIA; focus lands on panel; h1 is patient name; skip link works | AC-3 |
| TC-SHR-002-14 | Unit | P2 | DOB 2000-12-08, today 2026-12-07 | Compute age | 25 yrs (not yet birthday); on 2026-12-08 -> 26 yrs | AC-13 |
| TC-SHR-002-LBL | Unit | P1 | none | Label check | All keys exist; no hard-coded text; breadcrumbs/title from labels | all |
