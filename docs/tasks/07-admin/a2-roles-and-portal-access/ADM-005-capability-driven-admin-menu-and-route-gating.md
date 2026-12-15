# ADM-005 — Capability-driven Admin menu and route gating

| Field | Value |
| ----- | ----- |
| Epic | A2 Roles, capabilities and portal access |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-006, FND-012, FND-018 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 1.4 Who Does What; FRD_Fixobese_Admin_Home_Profile_Settings 1.4 Who Can Do What; ERP guide portal.me.get and capability appendix |

**Progress (2026-12-15)** — Built. `NavItem.capability` (any-of codes) in `src/lib/portal-nav.ts`; `getNavigation(role, capabilities)` drops items the user lacks a capability for, and a group with no item disappears; the Admin shell gets `me.capabilities` from the layout (read from the ERP on every request, so a changed list shows on the next load). Route gate: `requireRoute(portal, pathname)` in `src/lib/auth/route-access.ts`, and `src/app/admin/[...slug]/page.tsx` covers every menu route that has no screen yet (forbidden state without the capability, 404 with it). A screen that is built must call `requireRoute` first (test TC-ADM-005-08 fails otherwise). Added the Administration group with Staff & clinics (`masters.staff_clinics`) and Privacy & consent (`settings.privacy`). Open question 4 applies: "Reminders & content" and "Clinic details" have no capability code, so they are shown to every Admin-portal user for now. Tests: `src/nav/admin.test.ts`, `src/components/shell/__tests__/admin-gating.test.tsx`. Not checked in a browser: the test account is an Endocrinologist, so the Admin portal could not be opened.

**Scope change (2026-12-15)** — The Administration group (Staff & clinics, Privacy & consent) was removed: those screens are Super-admin only, and the Super-admin uses the ERP's portal.

**Description** — Turns the Admin sidebar (src/nav/admin.ts: Today; Patients: Patients, Counselling sessions, Diet gaps monthly, Patient requests; Scheduling: Appointments, Online visit links, Practitioner schedules, Gym coaches; Clinic: Reminders & content, Flags, Activity settings, Medication settings, Clinic details, Masters - Prescriptions) from per-role into per-capability. Each item declares the capability code(s) it needs and is drawn only when `me.capabilities` holds one; the route guard applies the same rule and the server re-checks. Proposed mapping (to be confirmed, Open question 1): Patients = `patient.view`; Counselling sessions = `callback.work`; Diet gaps monthly = `food_log.view`; Patient requests = `request.work`; Appointments and Online visit links = `appointment.view`; Practitioner schedules = `masters.practitioners`; Gym coaches (label to read 'Personal trainers', PENDING.md) = `trainer.assign`; Reminders & content = no matching capability in the 65-code catalogue (Open question 2); Flags = `wellbeing_flag.escalate`; Activity settings = `settings.activity`; Medication settings = `settings.medication`; Clinic details = no matching code (Open question 3); Masters - Prescriptions = `masters.medications`. Super-admin-only items from the FRD (Staff & clinics, Privacy & consent) = `masters.staff_clinics`, `settings.privacy`. A group with no visible item is hidden. Where the FRD conflicts with the ERP, the ERP wins: the FRD talks about roles, the ERP gives capabilities.

**Scope** — In: capability map for the Admin nav, group hiding, route guard for /admin/*, forbidden state, tests for each role bundle (Business Admin, Clinic Admin, Counsellor). Out: Contents of each screen; Endocrinologist-with-admin-rights menu (FND-006/FND-012 follow-up).

**Acceptance criteria**
- AC-1 Given a Business Admin, When the sidebar renders, Then every item whose capability is held is drawn, including the Super-admin items (Staff & clinics, Privacy & consent), in the Figma order with group headings.
- AC-2 Given a Clinic Admin (no `masters.staff_clinics`, no `settings.privacy`), When the sidebar renders, Then the Super-admin items are not drawn and a direct visit to their route shows the forbidden state (existing: ERR_FORBIDDEN).
- AC-3 Given a menu item whose capability is missing, When the user types its URL, Then the route guard blocks it before any data request and the server would also answer 403 (hiding is not authorization).
- AC-4 Given a group where no item is visible, When the sidebar renders, Then the group heading is not drawn.
- AC-5 Given `me.capabilities` changes after a role change (reload of `portal.me.get`), When the shell refreshes, Then the menu follows the new list without signing out (role map cached up to 60 s on the server).
- AC-6 Given the item 'Gym coaches' from Figma, When rendered, Then the visible text is 'Personal trainers' (label catalogue rule) pending design confirmation.
- AC-7 Given the sidebar, When rendered, Then no menu or button is chosen by comparing a role name; only capability codes are used.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [x] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_NAV_STAFF_CLINICS | Staff & clinics | Sidebar item (Super-admin) |
| ADMIN_NAV_PRIVACY_CONSENT | Privacy & consent | Sidebar item (Super-admin) |
| ADMIN_NAV_GROUP_ADMINISTRATION | Administration | Sidebar group (Super-admin) |
| existing: SHELL_NAV_TODAY, SHELL_NAV_PATIENTS, SHELL_NAV_GYM_COACHES ... | from src/nav/admin.ts (SHELL_NAV_GYM_COACHES value becomes 'Personal trainers') | Other Admin items |
| existing: ERR_FORBIDDEN | from FND | Forbidden route state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-005-01 | Component | P0 | me with all 65 caps | Render nav | All items + Administration group in order | AC-1 |
| TC-ADM-005-02 | Authz | P0 | Clinic Admin caps | Render nav; open /admin/staff-clinics | Super-admin items absent; forbidden state | AC-2 |
| TC-ADM-005-03 | Authz | P0 | User without patient.view | Open /admin/patients directly | Guard blocks; no data call; API 403 | AC-3 |
| TC-ADM-005-04 | Component | P1 | Caps only for Today and Clinic group | Render nav | Empty groups hidden | AC-4 |
| TC-ADM-005-05 | Component | P1 | Mock me refresh adds settings.privacy | Refresh me | Privacy item appears without re-login | AC-5 |
| TC-ADM-005-06 | Component | P2 | Default nav | Render | Text 'Personal trainers', not 'Gym coaches' | AC-6 |
| TC-ADM-005-07 | Unit | P1 | Source scan | Lint rule for role-name comparisons in src/nav and guards | None found | AC-7 |
| TC-ADM-005-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
