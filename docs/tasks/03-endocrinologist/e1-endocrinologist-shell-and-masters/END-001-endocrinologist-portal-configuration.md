# END-001 — Endocrinologist portal configuration

| Field | Value |
| ----- | ----- |
| Epic | E1 Endocrinologist shell and masters |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-004 (shell), FND-007 (sign-in), FND-011 (session), FND-012 (route guards) |
| FRD reference | Endocrinologist.txt 1.1, 1.5, 2.1, 2.2; DEVELOPMENT_PLAN 4, 5.B.1 |

**Progress (2026-12-15)** — The shell, sidebar, role chip, avatar, clinic switcher, route guard and home route already existed from FND-004/006/007/012; this task completed the rest. Added the breadcrumb child "My Patients / Patient details" (`detailLabelKey` on a nav item), the Endocrinologist document title ("Endocrinologist | Fixobese" through the root template), the route table and nav tree in the header of `src/nav/endocrinologist.ts`, and a test file (TC-END-001-04, 05, 06, 10). **Differences:** sign-in is one shared page for all roles, so there is no portal-specific subtitle or wrong-role message (AC-2, AC-3; the existing `AUTH_ROLE_FORBIDDEN` applies); another role opening an Endocrinologist URL is redirected to its own home (FND-012) instead of a forbidden page (AC-8); the nav keeps the shared `SHELL_NAV_*` labels, so the `ENDO_NAV_*` / `ENDO_BREADCRUMB_*` duplicates were not added; the clinic list shows as the switcher, without open/closed status because the session profile does not carry it (AC-7); unknown paths are Next's not-found page. Not checked in a browser.

**Description** — Provide the typed portal configuration that plugs the Endocrinologist into the shared shell: sidebar groups and items, breadcrumb mapping, role chip text, sign-in subtitle, wrong-role message, home route and post-login routing. No role, workspace or clinic picker exists. The profile card lists the clinics assigned to the user and the clinic open/closed status (rendering owned by FND-004; data wired here).

**Scope**
- In: navigation tree, group headings, active-item rules, breadcrumb text per screen, role chip, sign-in subtitle, wrong-role error, post-login redirect to My Patients, route table with role guard (`Endocrinologist` only), deep-link rejection, assigned-clinics list in the profile card, document titles.
- Out: shell components themselves (FND-004), sign-in form (FND-007), OTP (FND-008), screen content (later tasks).

**Acceptance criteria**
- AC-1 Given an active account whose role is Endocrinologist and who completes email, password and OTP, When verification succeeds, Then the user lands on My Patients (home) with no role, workspace or clinic picker shown.
- AC-2 Given the sign-in screen of this portal, When it renders, Then it shows the title 'Login to FIXOBESE' (existing AUTH_SIGN_IN_TITLE) and the subtitle 'Signing in to the Endocrinologist portal'.
- AC-3 Given valid credentials for an account without the Endocrinologist role (for example a Dietitian), When the user signs in on this portal, Then no session is established for this portal and the message "This account doesn't have Endocrinologist access." is shown; the attempt is written to the audit trail.
- AC-4 Given the sidebar, When it renders, Then it shows, in order: My Patients; group Clinical with Consultations, Prescribe & titrate, Wellbeing flags, Referrals; group Masters with Medications, Dosage forms, Prescription dosage, Prescription duration, Lab tests; Log Out at the bottom (existing FND label).
- AC-5 Given the user is on Patient details (any tab), When the sidebar renders, Then 'My Patients' is highlighted; on Prescribe the item 'Prescribe & titrate' is highlighted; the active item has aria-current="page".
- AC-6 Given any screen, When the top bar renders, Then the breadcrumb shows '<group> / <screen>' (for example 'Clinical / Prescribe', 'Masters / Medications', 'My Patients / Patient details'), the role chip shows 'Endocrinologist' and the avatar shows the user's initials.
- AC-7 Given an Endocrinologist who is assigned to two clinics ('Clinic A · Surat', 'Clinic B · Ahmedabad'), When the profile card renders, Then both clinics are listed with the open/closed status from the session profile.
- AC-8 Given a signed-in user of another role, When they open an Endocrinologist route directly, Then the route guard rejects it with the generic forbidden state (existing ERR_FORBIDDEN) and no Endocrinologist data is requested.
- AC-9 Given the viewport is below the desktop breakpoint, When the page renders, Then the sidebar collapses behind a menu icon whose accessible name comes from a label key.
- AC-10 Given a master or any route not in the table (for example Admin 'Practitioners'), When opened by URL, Then the portal returns the not-found state and never renders the screen.

**Status transition notes** — none.

**Checklist**
- [ ] Dev: typed `endocrinologistPortalConfig` (nav items, groups, breadcrumbs, home route, allowed role) consumed by the FND-004 shell
- [ ] Labels: all keys below in `uiLabels.ts` and `ui-labels-en.json`; move `AUTH_SIGN_IN_SUBTITLE` hard-wired Endocrinologist text to the portal-keyed key
- [ ] Authorization: role guard server-side on every route/data call; wrong-role sign-in rejected before any token is issued
- [ ] Audit: wrong-role sign-in attempt recorded (FND-015)
- [ ] Notifications: n/a (bell wiring is END-028)
- [ ] API adapter: session profile (name, role, clinics, clinic status) via FND-011; no new endpoint
- [ ] Accessibility: nav landmarks, aria-current, menu-icon name, focus order
- [ ] Responsive: collapse behaviour at tablet/mobile widths
- [ ] Tests written
- [ ] Docs: route table and nav tree documented in the portal config file header

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_AUTH_SIGN_IN_SUBTITLE | Signing in to the Endocrinologist portal | Sign-in subtitle |
| ENDO_AUTH_WRONG_ROLE_ERROR | This account doesn't have Endocrinologist access. | Sign-in error |
| ENDO_ROLE_CHIP | Endocrinologist | Top-bar role chip, profile card |
| ENDO_NAV_MY_PATIENTS | My Patients | Sidebar home item |
| ENDO_NAV_GROUP_CLINICAL | Clinical | Sidebar group |
| ENDO_NAV_GROUP_MASTERS | Masters | Sidebar group |
| ENDO_NAV_CONSULTATIONS | Consultations | Sidebar item |
| ENDO_NAV_PRESCRIBE | Prescribe & titrate | Sidebar item |
| ENDO_NAV_WELLBEING_FLAGS | Wellbeing flags | Sidebar item |
| ENDO_NAV_REFERRALS | Referrals | Sidebar item |
| ENDO_NAV_MEDICATIONS | Medications | Sidebar item |
| ENDO_NAV_DOSAGE_FORMS | Dosage forms | Sidebar item |
| ENDO_NAV_PRESCRIPTION_DOSAGE | Prescription dosage | Sidebar item |
| ENDO_NAV_PRESCRIPTION_DURATION | Prescription duration | Sidebar item |
| ENDO_NAV_LAB_TESTS | Lab tests | Sidebar item |
| ENDO_BREADCRUMB_MY_PATIENTS | My Patients | Breadcrumb |
| ENDO_BREADCRUMB_PATIENT_DETAILS | Patient details | Breadcrumb |
| ENDO_BREADCRUMB_CONSULTATIONS | Consultations | Breadcrumb |
| ENDO_BREADCRUMB_PRESCRIBE | Prescribe | Breadcrumb ('Clinical / Prescribe') |
| ENDO_BREADCRUMB_WELLBEING_FLAGS | Wellbeing flags | Breadcrumb |
| ENDO_BREADCRUMB_REFERRALS | Referrals | Breadcrumb |
| ENDO_BREADCRUMB_MEDICATIONS | Medications | Breadcrumb |
| ENDO_BREADCRUMB_DOSAGE_FORMS | Dosage forms | Breadcrumb |
| ENDO_BREADCRUMB_PRESCRIPTION_DOSAGE | Prescription dosage | Breadcrumb |
| ENDO_BREADCRUMB_PRESCRIPTION_DURATION | Prescription duration | Breadcrumb |
| ENDO_BREADCRUMB_LAB_TESTS | Lab tests | Breadcrumb |
| ENDO_NAV_MENU_ARIA | Open navigation menu | Menu icon on small screens |
| ENDO_PROFILE_CLINICS_ARIA | Assigned clinics | Profile card list |
| ENDO_META_TITLE | {screen} \| Endocrinologist \| {appName} | Document title template |
| existing | AUTH_SIGN_IN_TITLE, ERR_FORBIDDEN, ERR_NOT_FOUND, SHELL_* (log out, clinic open/closed, notifications bell) | Shell |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-001-01 | E2E | P0 | Active Endocrinologist `dr.mehta@fixobese.in`, correct OTP fixture | Sign in, verify OTP | Lands on My Patients; no picker screen; breadcrumb 'My Patients' | AC-1, AC-6 |
| TC-END-001-02 | Component | P1 | Sign-in screen rendered for this portal | Read title and subtitle | 'Login to FIXOBESE' and 'Signing in to the Endocrinologist portal' | AC-2 |
| TC-END-001-03 | Authz | P0 | Active Dietitian account | Enter its valid email/password on the Endocrinologist portal | Message "This account doesn't have Endocrinologist access."; no OTP sent; no session cookie; audit row with email, role Dietitian, result denied | AC-3 |
| TC-END-001-04 | Component | P1 | Shell with portal config | Render sidebar | Exactly the 3 groups/items in AC-4 order; Log Out last | AC-4 |
| TC-END-001-05 | Component | P1 | Route /patients/FXO-0012 | Render | 'My Patients' has aria-current; route /prescribe highlights 'Prescribe & titrate' | AC-5 |
| TC-END-001-06 | Unit | P1 | Breadcrumb mapper | Map every route | 'Clinical / Prescribe', 'Masters / Lab tests', 'My Patients / Patient details' | AC-6 |
| TC-END-001-07 | Component | P2 | Session with clinics A and B | Render profile card | Both clinics listed with status; user with 1 clinic lists 1 | AC-7 |
| TC-END-001-08 | Authz | P0 | Signed in as Dietitian | GET Endocrinologist route /masters/medications and its data endpoint | Forbidden state; API returns 403; no data | AC-8 |
| TC-END-001-09 | Component | P2 | Width 768 px | Render | Sidebar hidden; menu button accessible name 'Open navigation menu'; opens drawer, Esc closes, focus returns | AC-9 |
| TC-END-001-10 | E2E | P2 | Signed in | Open /masters/practitioners | Not-found state, no Admin screen | AC-10 |
| TC-END-001-11 | A11y | P2 | Shell | Tab through sidebar | Visible focus, landmarks `nav`, groups labelled | AC-4, AC-5 |
| TC-END-001-LBL | Component | P1 | Labels table | Run label check; render shell with keys visible | All keys present in both files; no hard-coded English | all |
