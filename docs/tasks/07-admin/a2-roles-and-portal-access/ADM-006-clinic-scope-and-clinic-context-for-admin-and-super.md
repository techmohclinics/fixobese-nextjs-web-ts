# ADM-006 — Clinic scope and clinic context for Admin and Super-admin

| Field | Value |
| ----- | ----- |
| Epic | A2 Roles, capabilities and portal access |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-006, FND-018, ADM-005 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 1.4 Who Does What; FRD_Fixobese_Admin_Home_Profile_Settings 1.4 Who Can Do What; ERP guide portal.me.get (clinics, scope), portal.patient.clinics |

**Progress (2026-12-15)** — Built. `src/lib/clinic-context.ts` (selection rules: stored choice kept only if still allowed, default = first linked clinic for an Admin and All clinics for a Super-admin, `clinicFilter` gives the `clinic` argument or none), `AdminClinicSelect` in the sidebar profile card (one clinic = plain name; several = selector with "All my clinics" / "All clinics"), and `useClinicContext()` for screens (`clinicId`, `noClinic`). The Admin layout passes `me.clinics` and `me.scope.all_patients`; a Super-admin frame loads every clinic from `GET /api/clinics` (`portal.patient.clinics`, needs `patient.create`) and shows the linked ones until it arrives. No linked clinic: the message replaces the screen, so nothing clinic-scoped is requested. The choice is stored per browser under `fixobese-clinic-context` (clinic id or `*`, no personal data). Differences: a clinic that is not live shows "· Not live" in the selector text (a native select cannot hold a badge) and a badge when it is the only clinic; the selector sits in the sidebar profile card like the other portals, not the top bar. No screen sends the `clinic` argument yet: each Admin list that supports it must read `useClinicContext()` when it is built (ADM-009 onward). Open question 1 stands: a Super-admin without `patient.create` keeps the linked clinics only. Tests: `src/lib/clinic-context.test.ts`, `src/lib/clinics-route.test.ts`, `src/components/shell/__tests__/admin-clinic.test.tsx`. Not checked in a browser (no Admin test account).

**Scope change (2026-12-15)** — Super-admin path removed: the clinic context lists the clinics linked to the staff record only (`me.clinics`); there is no 'All clinics' option and no `GET /api/clinics`. The Business Admin role gives no access to this portal.

**Description** — Admin / Support sees data of the clinics linked to the staff record (`me.clinics`, scope `linked_clinics`); Super-admin sees all clinics (`all_clinics`). This task builds the 'clinic context': a selector in the Admin top bar listing the user's clinics (Admin) or all clinics from `portal.patient.clinics` (Super-admin, needs `patient.create`; Open question 1: which endpoint lists all clinics for a Super-admin without `patient.create`?), with an 'All clinics' option when the user has more than one. The selection is a UI filter only: it is sent as the `clinic` argument where an endpoint supports it, and defaults the Clinic field of Add patient (ADM-011). It never widens access; the server decides scope on every call. Non-live clinics are shown with a 'Not live' badge (`is_live: false`). Open question 2: should the selection persist across sessions (assumed: per browser, localStorage key without personal data).

**Scope** — In: selector, persistence, default selection, 'All clinics', no-clinic state, header integration. Out: Scope enforcement (ERP) and staff-clinic linking (ADM-046).

**Acceptance criteria**
- AC-1 Given an Admin linked to one clinic, When the shell renders, Then the clinic name is shown without a selector and is the context everywhere.
- AC-2 Given an Admin linked to several clinics, When the shell renders, Then a selector lists those clinics plus 'All my clinics' and defaults to the first clinic of `me.clinics`.
- AC-3 Given a Super-admin, When the shell renders, Then the selector lists every clinic from the ERP and 'All clinics'.
- AC-4 Given a clinic is not live (`is_live: false`), When listed, Then it shows a 'Not live' badge.
- AC-5 Given the user changes the selection, When screens refetch, Then the `clinic` filter is sent where supported and the choice is remembered for the next visit.
- AC-6 Given `me.clinics` is empty (Admin with no linked clinic), When the shell renders, Then a message says 'No clinic is linked to your account. Ask your Super-admin.' and no clinic-scoped data is requested.
- AC-7 Given a stored selection that is no longer in the user's clinics, When the shell loads, Then it falls back to the default and never sends the stale clinic id.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [ ] Audit  [ ] Notifications  [x] API adapter  [ ] Accessibility  [ ] Responsive  [x] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CLINIC_SELECTOR_ARIA | Choose clinic | Selector aria-label |
| ADMIN_CLINIC_ALL_OPTION | All clinics | Selector option (Super-admin) |
| ADMIN_CLINIC_ALL_MINE_OPTION | All my clinics | Selector option (Admin) |
| ADMIN_CLINIC_NOT_LIVE_BADGE | Not live | Badge on a non-live clinic |
| ADMIN_CLINIC_NONE_LINKED_EMPTY | No clinic is linked to your account. Ask your Super-admin. | Empty state |
| existing: SHELL_CLINICS_ARIA | from FND-006 | Clinic list aria |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-006-01 | Component | P1 | me.clinics=[SUR] | Render shell | Name only, no selector | AC-1 |
| TC-ADM-006-02 | Component | P1 | me.clinics=[SUR,AMD] | Render shell | Selector with 3 options; SUR selected | AC-2 |
| TC-ADM-006-03 | API | P1 | Super-admin; clinics endpoint returns 5 | Render shell | 5 clinics + All clinics | AC-3 |
| TC-ADM-006-04 | Component | P2 | One clinic is_live=false | Open selector | 'Not live' badge | AC-4 |
| TC-ADM-006-05 | E2E | P1 | Two clinics | Pick AMD; reload | clinic=AMD sent; selection kept | AC-5 |
| TC-ADM-006-06 | Component | P1 | me.clinics=[] | Render shell | Message shown; no clinic-scoped call | AC-6 |
| TC-ADM-006-07 | Unit | P1 | Stored clinic 'XYZ' not in list | Load | Default used; XYZ never sent | AC-7 |
| TC-ADM-006-08 | Authz | P0 | Admin of SUR sends clinic=AMD via devtools | Call a list endpoint | Server answers OUT_OF_SCOPE/empty; UI never shows AMD data | AC-5 |
| TC-ADM-006-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
