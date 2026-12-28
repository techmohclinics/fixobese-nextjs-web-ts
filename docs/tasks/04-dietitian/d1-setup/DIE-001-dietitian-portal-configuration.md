# DIE-001 — Dietitian portal configuration

| Field | Value |
| ----- | ----- |
| Epic | D1 Setup |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | FND-003 (labels), FND-006 (shell), FND-007 (sign-in), FND-008 (OTP), FND-011 (session), FND-012 (route guards) |
| FRD reference | Dietitian.txt 1, 1.1, 2.1, 2.2 |

**Description** — Provide the Dietitian role configuration consumed by the shared shell and sign-in: sidebar structure, profile card, breadcrumb composition, post-login landing route, sign-in subtitle, wrong-role message, route table with role guards, and page metadata. There is no role, workspace or clinic picker: after OTP the dietitian lands on Diet Tracking.

**Scope**
- In: role config object (nav groups, items, routes, landing route), profile-card data wiring (name, role, clinic open/closed, assigned clinics), breadcrumb pattern, sign-in subtitle and wrong-role message keys, route guard registration for the 8 dietitian routes, page metadata labels, 404/forbidden for other-role routes, labels for all of the above.
- Out: sign-in/OTP mechanics (FND-007/008), shell layout (FND-006), notification bell panel (DIE-028 supplies triggers; panel is FND-014), clinic open/closed computation source (read from ERPNext clinic hours - adapter in DIE-009 contract; stubbed here).

**Acceptance criteria**
- AC-1 Given an active account with role Dietitian and correct email, password and OTP, When verification succeeds, Then the user lands on `/diet-tracking` (Diet tracking) and no role, workspace or clinic selection step is shown.
- AC-2 Given the sidebar, When rendered for a Dietitian, Then it shows in order: "Diet tracking" (home), "My patients", group "Nutrition" with "Consultations", "Macro targets", "Diet plans", group "Masters" with "Diet templates", and "Log out" at the bottom; no item for prescribing, wellbeing, referrals, schedules, staff, finance or other masters.
- AC-3 Given the user is on Patient details, When the sidebar renders, Then "My patients" stays highlighted. Given the user opens "Macro targets", Then that item is highlighted and the breadcrumb reads "Nutrition / Macro targets".
- AC-4 Given the profile card, When rendered, Then it shows the dietitian name, role "Dietitian", a clinic status of "clinic open" or "clinic closed", and one line per assigned clinic (for example "Clinic A · Surat", "Clinic B · Ahmedabad"). A dietitian with no assigned clinic shows no clinic lines (no placeholder invented).
- AC-5 Given the sign-in screen for the Dietitian portal, Then the subtitle is "Signing in to the Dietitian portal".
- AC-6 Given valid credentials of an account whose role is not Dietitian (for example Endocrinologist), When signing in on the Dietitian portal, Then the message "This account doesn't have Dietitian access." is shown, no OTP is sent and the attempt is audited (FND-015).
- AC-7 Given a Dietitian session, When a dietitian route is opened by an Endocrinologist or Personal trainer session, Then access is denied server-side with the generic forbidden state (ERR_FORBIDDEN existing) and nothing of the page data is returned.
- AC-8 Given the top bar, Then it shows the role chip "Dietitian" and avatar initials of the signed-in user (for example "RC" for Raj Chauhan; single-word name shows one initial).
- AC-9 Given each dietitian route, Then the document title uses the META_DIET_* label with the app name, never a hard-coded English string.

**Checklist**
- [ ] Dev: role config, route table, landing redirect
- [ ] Labels: all keys below in `uiLabels.ts` and `ui-labels-en.json`
- [ ] Authorization: route guards plus server-side role check on first data call
- [ ] Audit: wrong-role sign-in attempt audited (uses FND-015)
- [ ] Notifications: N/A (bell panel is FND-014; triggers in DIE-028)
- [ ] API adapter: clinic open/closed and assigned clinics read via FND-001 client (contract stubbed, OD-1)
- [ ] Accessibility: nav landmarks, `aria-current="page"` on active item, collapsed-menu button label
- [ ] Responsive: sidebar collapses behind menu icon below desktop breakpoint
- [ ] Tests written
- [ ] Docs: role config described in the shell README

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_AUTH_SIGN_IN_SUBTITLE | Signing in to the Dietitian portal | Sign-in subtitle (consumed by FND-007) |
| DIET_AUTH_WRONG_ROLE_ERROR | This account doesn't have Dietitian access. | Sign-in error |
| DIET_ROLE_CHIP | Dietitian | Top bar chip, profile card role |
| DIET_NAV_DIET_TRACKING_LABEL | Diet tracking | Sidebar home item |
| DIET_NAV_MY_PATIENTS_LABEL | My patients | Sidebar item |
| DIET_NAV_GROUP_NUTRITION_LABEL | Nutrition | Sidebar group, breadcrumb |
| DIET_NAV_CONSULTATIONS_LABEL | Consultations | Sidebar item |
| DIET_NAV_MACRO_TARGETS_LABEL | Macro targets | Sidebar item, breadcrumb |
| DIET_NAV_DIET_PLANS_LABEL | Diet plans | Sidebar item |
| DIET_NAV_GROUP_MASTERS_LABEL | Masters | Sidebar group |
| DIET_NAV_DIET_TEMPLATES_LABEL | Diet templates | Sidebar item |
| DIET_BREADCRUMB_PATTERN | {group} / {screen} | Breadcrumb ("Nutrition / Macro targets") |
| DIET_PROFILE_CLINIC_OPEN_BADGE | clinic open | Profile card |
| DIET_PROFILE_CLINIC_CLOSED_BADGE | clinic closed | Profile card |
| DIET_PROFILE_CLINIC_ITEM | {clinic} · {city} | Profile card assigned clinic line |
| DIET_PROFILE_ASSIGNED_CLINICS_ARIA | Assigned clinics | Profile card list aria-label |
| META_DIET_TRACKING_TITLE | Diet tracking | Document title |
| META_DIET_PATIENTS_TITLE | My patients | Document title |
| META_DIET_CONSULTATIONS_TITLE | Consultations | Document title |
| META_DIET_MACRO_TARGETS_TITLE | Macro targets | Document title |
| META_DIET_PLANS_TITLE | Diet plans | Document title |
| META_DIET_PLAN_BUILDER_TITLE | Diet plan · {patient} | Document title |
| META_DIET_TEMPLATES_TITLE | Diet templates | Document title |
| existing: SHELL_LOGOUT_BUTTON / SHELL_* (FND-006) | — | Log out, notification bell, menu button |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-001-01 | E2E | P0 | Active Dietitian "Raj Chauhan" with OTP | Sign in, verify OTP | Lands on /diet-tracking; no picker page appeared | AC-1 |
| TC-DIE-001-02 | Component | P1 | Dietitian session | Render shell | Items exactly: Diet tracking, My patients, Nutrition > Consultations/Macro targets/Diet plans, Masters > Diet templates, Log out; no other items | AC-2 |
| TC-DIE-001-03 | Component | P1 | Open /patients/FXO-0042 | Inspect sidebar | "My patients" has aria-current=page; Open /macro-targets: breadcrumb "Nutrition / Macro targets" | AC-3 |
| TC-DIE-001-04 | Component | P1 | Dietitian with clinics A Surat and B Ahmedabad; clinic A open | Render profile card | Name, "Dietitian", "clinic open", lines "Clinic A · Surat" and "Clinic B · Ahmedabad" | AC-4 |
| TC-DIE-001-05 | Component | P2 | Dietitian with zero clinics | Render profile card | No clinic lines, no crash | AC-4 |
| TC-DIE-001-06 | Component | P1 | Sign-in page, Dietitian portal | Read subtitle | "Signing in to the Dietitian portal" | AC-5 |
| TC-DIE-001-07 | API | P0 | Valid Endocrinologist credentials | Submit on Dietitian portal | Message "This account doesn't have Dietitian access."; no OTP sent; audit entry written | AC-6 |
| TC-DIE-001-08 | Authz | P0 | Personal trainer session | GET /diet-tracking and call the tracking API directly | 403 generic forbidden; no patient data in response | AC-7 |
| TC-DIE-001-09 | Component | P2 | User "Raj Chauhan"; user "Madonna" | Render avatar | "RC"; "M" | AC-8 |
| TC-DIE-001-10 | Component | P2 | Each of 7 routes | Read document title | Matches META_DIET_* values, with app name | AC-9 |
| TC-DIE-001-LBL | Component | P1 | All keys above | Replace labels with key names; render shell and sign-in | Every key exists in both files; no hard-coded English visible | all |

## Progress (2026-12-28)
- The dietitian menu already existed on the shared shell; this adds tests for it (TC-DIE-001-02, 03, 08, 11): the order Diet tracking, My patients, Nutrition (Consultations, Macro targets, Diet plans), Masters (Diet templates); My patients stays active on patient details; the breadcrumb for Macro targets is "Nutrition / Macro targets"; the dietitian's screens are refused to the Personal trainer and the Endocrinologist; no prescribing, wellbeing, referral, schedule, staff, finance or other master items. Log out, the role chip, avatar initials and the profile card are the shared shell's and have their own tests.
- Deviations: URLs are flat and the landing is `/home` (not `/diet-tracking`); there is one shared sign-in for all staff, so there is no per-portal subtitle ("Signing in to the Dietitian portal") and no per-portal wrong-role message or audit (AC-5, AC-6; the shared "This account doesn't have portal access." applies); labels are the existing SHELL_NAV_* keys, not DIET_NAV_*; document titles are not per-screen META_DIET_* labels (AC-9).
- Not checked: the profile card's clinic open/closed and assigned-clinic lines for a dietitian (AC-4), and the sign-in with a real dietitian account.
- Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
