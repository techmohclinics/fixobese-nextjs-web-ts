# TRN-001 — Personal trainer portal configuration

| Field | Value |
| ----- | ----- |
| Epic | T1 Setup and access |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | FND-003 (labels), FND-006 (shell), FND-007 (sign-in), FND-012 (route guards) |
| FRD reference | Gym_Trainer.txt 2.1; DEVELOPMENT_PLAN 4 (Personal Trainer), 5.C.9 |

**Description** — Register the Personal trainer role in the portal shell: sidebar menu, role chip, post-login landing route, role-parameterised sign-in subtitle, wrong-role handling and route placeholders for every trainer screen. No location or clinic picker exists. This is configuration on top of FND-006/FND-007, not a new shell.

**Scope**
- In: role config object (`personal_trainer`) holding menu items, landing route `/today`, role chip label key, sign-in subtitle parameter; route group `/trainer/*` with guard; empty placeholder pages with titles for later tasks; browser tab titles via label keys.
- Out: sign-in screens themselves (FND-007..FND-010), Today content (TRN-004), the two links' target screens (TRN-028).

**Acceptance criteria**
- AC-1 Given a valid Personal trainer completes email, password and WhatsApp OTP, When sign-in succeeds, Then the browser lands on `/today` with no clinic or location prompt.
- AC-2 Given the trainer is signed in, Then the sidebar shows exactly six items in this order: Today, My patients, Plan builder, Exercise library, Weekly availability, Session dates, each with the FRD description as tooltip/secondary text, and the role chip reads "Personal trainer".
- AC-3 Given the sign-in page is opened for the trainer role entry, Then the subtitle reads "Signing in to the Personal trainer portal" produced from the shared role-parameterised label with the role name label as parameter (no hard-coded role in the string).
- AC-4 Given a Dietitian or Endocrinologist account signs in through the trainer entry (or the reverse), Then the shared wrong-role message (existing FND-007 key) is shown and no session for the other portal is created.
- AC-5 Given a signed-in trainer opens `/dietitian/...` or `/endocrinologist/...` by URL, Then access is denied via FND-012 and the trainer is redirected to `/today`; no data of the other portal is fetched.
- AC-6 Given the trainer menu is rendered at 375 px (phone) and 768 px (tablet) width, Then the menu is reachable (drawer or collapsed sidebar), every item is at least 44 px tall and the active item is announced with `aria-current="page"`.
- AC-7 Given any screen in the trainer portal, Then no element offers choosing a clinic, location or workspace.

**Checklist**
- [ ] Dev: role config, routes, guards, placeholder pages
- [ ] Labels: all keys below added to `uiLabels.ts` and `ui-labels-en.json`
- [ ] Authorization: route group allowed only for role `personal_trainer` (server middleware plus client guard)
- [ ] Audit: N/A (no mutation); wrong-role attempt audit is owned by FND-007
- [ ] Notifications: N/A
- [ ] API adapter: N/A (profile data comes from FND-011 session)
- [ ] Accessibility: nav landmark, `aria-current`, focus order, drawer focus trap on phone
- [ ] Responsive: phone and tablet drawer behaviour verified
- [ ] Tests written (below)
- [ ] Docs: role config documented in the portal README section

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_ROLE_NAME | Personal trainer | role chip, sign-in subtitle parameter (maps FRD "Gym trainer") |
| TRAINER_ROLE_CHIP | Personal trainer | existing role chip slot in shell (FND-006 parameter) |
| TRAINER_NAV_TODAY | Today | sidebar |
| TRAINER_NAV_TODAY_DESC | Today's patients, sessions and marking. | sidebar tooltip |
| TRAINER_NAV_MY_PATIENTS | My patients | sidebar |
| TRAINER_NAV_MY_PATIENTS_DESC | All patients assigned to the trainer. | sidebar tooltip |
| TRAINER_NAV_PLAN_BUILDER | Plan builder | sidebar |
| TRAINER_NAV_PLAN_BUILDER_DESC | Create and edit exercise plans. | sidebar tooltip |
| TRAINER_NAV_EXERCISE_LIBRARY | Exercise library | sidebar |
| TRAINER_NAV_EXERCISE_LIBRARY_DESC | View exercises and add new ones. | sidebar tooltip |
| TRAINER_NAV_WEEKLY_AVAILABILITY | Weekly availability | sidebar |
| TRAINER_NAV_WEEKLY_AVAILABILITY_DESC | Existing screen (case E1), unchanged. | sidebar tooltip (FRD text; product may reword) |
| TRAINER_NAV_SESSION_DATES | Session dates | sidebar |
| TRAINER_NAV_SESSION_DATES_DESC | Existing screen (case E2), unchanged. | sidebar tooltip |
| TRAINER_NAV_ARIA | Personal trainer navigation | nav landmark aria-label |
| TRAINER_META_TODAY_TITLE | Today – {appName} | tab title (one META key per page, same pattern) |
| existing: AUTH_SIGN_IN_SUBTITLE (FND-007, value "Signing in to the {role} portal"), AUTH_ROLE_FORBIDDEN (FND-007) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-001-01 | E2E | P0 | Active trainer `trainer.a@clinic.test`, WhatsApp OTP stub `123456` | Sign in with email, password, OTP | URL is `/today`; no picker shown | AC-1, AC-7 |
| TC-TRN-001-02 | Component | P0 | Trainer session | Render shell | Six menu items in listed order; chip "Personal trainer" | AC-2 |
| TC-TRN-001-03 | Component | P1 | Trainer sign-in entry | Render subtitle with role param | Text equals "Signing in to the Personal trainer portal" | AC-3 |
| TC-TRN-001-04 | E2E | P0 | Dietitian account | Sign in via trainer entry | Wrong-role message shown; no session cookie set | AC-4 |
| TC-TRN-001-05 | Authz | P0 | Trainer session | GET `/patients` | 403 or redirect to `/today`; no patient API call made | AC-5 |
| TC-TRN-001-06 | Authz | P0 | No session | GET `/today` | Redirect to sign-in | AC-5 |
| TC-TRN-001-07 | Component | P1 | Viewport 375x667 | Open menu | Drawer opens, focus trapped, Esc closes and returns focus to menu button | AC-6 |
| TC-TRN-001-08 | Component | P1 | Viewport 768x1024 (tablet) | Render menu | Items >= 44 px; active has `aria-current="page"` | AC-6 |
| TC-TRN-001-09 | Component | P2 | Trainer with 2 authorized clinics | Scan every trainer page for select/picker of clinic | None found | AC-7 |
| TC-TRN-001-LBL | Unit | P1 | none | Run label check | Every key above exists in `uiLabels.ts` and `ui-labels-en.json`; rendering with labels replaced by keys shows no hard-coded English | all |

**Status transition notes** — none.

## Progress (2026-12-24)
- Built (on the shared shell, no new shell): the trainer menu is Today, My patients, Plan builder, Exercise library, Weekly availability, Session dates in that order with Today as the landing item, the role chip uses the shared Personal trainer label, and the other portals' screens are refused to a trainer and the trainer's screens to the other roles (test TC-TRN-001-02, 05, 06 and TC-TRN-031-06). Every screen has a page and a RouteGate. Deviations: URLs are flat (`/home`, `/patients`, `/plan-builder`, `/exercise-library`, `/weekly-availability`, `/session-dates`), with no `/trainer/*` group and no `/today`; the menu has no descriptive tooltip text (the shared menu items have no description field). Not re-checked for the trainer role: the sign-in subtitle, the 375/768 px drawer and `aria-current`, which belong to the shared shell tests. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
