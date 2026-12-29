# FND-006 — Portal shell (sidebar, top bar, route states, per-role navigation)

| Field | Value |
| ----- | ----- |
| Epic | C — Portal shell and notifications |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW (UI and navigation); session wiring and route guard WAITING on FND-012 |
| Blocked by | FND-012 (session/role in context); portal URL structure OD-new-A |
| Depends on | FND-003, FND-004, FND-012 |
| FRD reference | Dietitian 2.1-2.2; Endocrinologist 2.1-2.2; Trainer 2.1; DEVELOPMENT_PLAN.md 3.1, 5.A.7, 5.B.1, 5.C.9 |

**Admin / Support portal (decision 2026-12-14).** A fourth portal role `admin` ("Admin / Support", also Business Admin and Counsellor) now exists with the Figma "Admin home" menu (Today; Patients, Scheduling, Clinic groups), route `/home` and the navy theme shared with the Endocrinologist. Menus must move to `me.capabilities` (open item in PENDING.md). TC-FND-006-02 still holds: no route prefix is shared between roles.

**Description** — One shell component driven by a per-role navigation config. Sidebar: profile card (name, role, clinic open/closed status, assigned clinics), grouped menu, active highlight (patient details keep "My patients" highlighted), Log out at the bottom. Always visible on desktop; collapses behind a menu icon on smaller screens. Top bar: breadcrumb "{group} / {screen}", notifications bell with red unread dot (panel in FND-014), role chip, avatar with initials. Route-level loading, error and empty states. No role/clinic/workspace picker. Light mode only.


**Layout update (Figma Dashboard UI Samples)** — the shell now follows the three role layouts: full-width top bar (FX mark, FIXOBESE, breadcrumb, bell, role chip with dot, avatar) above a rounded sidebar card (profile card with clinic list, grouped nav with 10 px headings, Log out separated by a rule) and a rounded white content panel. Colours come from the role theme described in FND-004; the role comes from `user.role`. Keyboard order stays skip link, sidebar, top bar, content (DOM order kept, positions set by CSS grid). Clinic switcher (confirmed: staff can be assigned to several clinics): the profile card shows a select when there is more than one clinic and a plain row when there is one; the choice is kept per browser and reported through `onClinicChange` (TC-FND-006-12). Using the active clinic in data calls is tracked in PENDING.md. Still to confirm: the admin/front-desk "Today" dashboard content (KPI strip, schedule timeline, action queue) which belongs to the Endocrinologist module tasks, and the Dietitian/Gym "hamburger + page title" header inside the content panel.

**Scope**
- In: layout components; navigation config files `nav/dietitian.ts`, `nav/endocrinologist.ts`, `nav/personal-trainer.ts` (label keys + route + group + matching rule); active-state matching incl. child routes; breadcrumb builder; clinic open/closed indicator (data from session/clinic endpoint; timezone per OD-6); assigned-clinics list from session (no picker); Log out control calling FND-011 logout; `loading.tsx`, `error.tsx`, `not-found.tsx` per portal layout; mobile drawer; skip-to-content link; focus management on route change; page title via metadata label keys.
- Out: individual screens; notifications panel content (FND-014); logout implementation (FND-011); permissions evaluation (FND-012 supplies the allowed nav items).

**Per-role navigation (config)**

| Role | Items (group -> item) | Home |
| ---- | --------------------- | ---- |
| Dietitian | Diet tracking (home); My patients; Nutrition -> Consultations, Macro targets, Diet plans; Masters -> Diet templates | Diet tracking |
| Endocrinologist | My Patients (home); Clinical -> Consultations, Prescribe & titrate, Wellbeing flags, Referrals; Masters -> Medications, Dosage forms, Prescription dosage, Prescription duration, Lab tests | My Patients |
| Personal trainer | Today; My patients; Plan builder; Exercise library; Weekly availability; Session dates | Today |

**Acceptance criteria**
- AC-1 Given a signed-in Dietitian, when any portal page renders, then the sidebar shows profile card (name, "Dietitian", "clinic open" or "clinic closed"), the assigned clinics (for example "Clinic A · Surat", "Clinic B · Ahmedabad"), the groups exactly as in the table, and Log out at the bottom; no other role's items appear in the DOM.
- AC-2 Given a signed-in Endocrinologist or Personal trainer, then the menu matches the table for that role and the role chip reads "Endocrinologist" / "Personal trainer".
- AC-3 Given the user opens a patient details route, then "My patients" stays highlighted; given a nested route under a group, then that item is highlighted and the group header is not a link.
- AC-4 Given viewport width < 1024 px, then the sidebar is hidden and a menu icon (44 px target) opens it as a drawer with focus trap, Escape to close, and closes on navigation; at >= 1024 px it is always visible.
- AC-5 Given route "/macro-targets" under group Nutrition, then the breadcrumb reads "Nutrition / Macro targets"; for the Endocrinologist Prescribe screen it reads "Clinical / Prescribe & titrate"; a home screen shows only its own name.
- AC-6 Given unread notifications exist, then the bell shows a red dot with an `aria-label` that says unread; with none, no dot (panel behaviour in FND-014).
- AC-7 Given the avatar, then it shows initials from the name ("Priya Shah" -> "PS"; single name "Priya" -> "P"), with accessible name "Account: Priya Shah".
- AC-8 Given a slow route, then a loading skeleton shows within 100 ms of navigation; given a thrown error, then the route error state with "Try again" renders inside the shell (sidebar stays); given an empty-data route, then the shared `EmptyState` is used.
- AC-9 Given a user whose role does not match the portal route (for example Dietitian opening an Endocrinologist route), then the shell does not render; FND-012 redirects/denies (the shell is never shown for the wrong role).
- AC-10 Given the clinic status data fails to load, then the profile card shows no status text (never a false "open") and the rest of the shell works.
- AC-11 Given keyboard use, then Tab order is skip link -> sidebar -> top bar -> content, the current item has `aria-current="page"`, and every control has a visible focus ring.

**Checklist**
- [x] Dev (shell, nav configs, breadcrumb, initials, drawer, route states) · [x] Labels · [ ] Authorization (nav is chosen from the role it is given; the server-side role source and route guard are FND-012) · [x] Audit: n/a · [x] Notifications (bell slot with unread dot; panel is FND-014) · [ ] API adapter (profile, clinics and open/closed read: the shell takes them as props, nothing fetches them yet) · [x] Accessibility · [ ] Responsive (drawer below 1024 px built; needs a browser pass at 360/768/1280) · [x] Tests written · [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| SHELL_SIDEBAR_ARIA | Main navigation | Sidebar nav |
| SHELL_MENU_OPEN_ARIA | Open menu | Small-screen icon |
| SHELL_MENU_CLOSE_ARIA | Close menu | Drawer |
| SHELL_SKIP_LINK | Skip to main content (proposed) | Skip link |
| SHELL_CLINIC_OPEN_BADGE | clinic open | Profile card |
| SHELL_CLINIC_CLOSED_BADGE | clinic closed | Profile card |
| SHELL_CLINIC_ITEM | {clinic} · {city} | Assigned clinic row |
| SHELL_CLINICS_ARIA | Assigned clinics | Clinics list SR heading |
| SHELL_LOGOUT_BUTTON | Log out | Sidebar bottom |
| SHELL_BREADCRUMB_ARIA | Breadcrumb | Top bar |
| SHELL_BREADCRUMB_TRAIL | {group} / {screen} | Top bar breadcrumb |
| SHELL_BELL_ARIA | Notifications | Bell |
| SHELL_BELL_UNREAD_ARIA | Notifications, you have unread items | Bell with dot |
| SHELL_AVATAR_ARIA | Account: {name} | Avatar |
| SHELL_NAV_DIET_TRACKING | Diet tracking | Dietitian |
| SHELL_NAV_MY_PATIENTS | My patients | All three (Endo FRD writes "My Patients"; one key, OD-new-C) |
| SHELL_NAV_GROUP_NUTRITION | Nutrition | Dietitian |
| SHELL_NAV_CONSULTATIONS | Consultations | Dietitian, Endocrinologist |
| SHELL_NAV_MACRO_TARGETS | Macro targets | Dietitian |
| SHELL_NAV_DIET_PLANS | Diet plans | Dietitian |
| SHELL_NAV_GROUP_MASTERS | Masters | Dietitian, Endocrinologist |
| SHELL_NAV_DIET_TEMPLATES | Diet templates | Dietitian |
| SHELL_NAV_GROUP_CLINICAL | Clinical | Endocrinologist |
| SHELL_NAV_PRESCRIBE | Prescribe & titrate | Endocrinologist |
| SHELL_NAV_WELLBEING_FLAGS | Wellbeing flags | Endocrinologist |
| SHELL_NAV_REFERRALS | Referrals | Endocrinologist |
| SHELL_NAV_MEDICATIONS | Medications | Endocrinologist |
| SHELL_NAV_DOSAGE_FORMS | Dosage forms | Endocrinologist |
| SHELL_NAV_PRESCRIPTION_DOSAGE | Prescription dosage | Endocrinologist |
| SHELL_NAV_PRESCRIPTION_DURATION | Prescription duration | Endocrinologist |
| SHELL_NAV_LAB_TESTS | Lab tests | Endocrinologist |
| SHELL_NAV_TODAY | Today | Trainer |
| SHELL_NAV_PLAN_BUILDER | Plan builder | Trainer |
| SHELL_NAV_EXERCISE_LIBRARY | Exercise library | Trainer |
| SHELL_NAV_WEEKLY_AVAILABILITY | Weekly availability | Trainer |
| SHELL_NAV_SESSION_DATES | Session dates | Trainer |
| SHELL_ROUTE_LOADING_ARIA | Loading page | Route loading |
| existing: COMMON_ROLE_DIETITIAN, COMMON_ROLE_ENDOCRINOLOGIST, COMMON_ROLE_PERSONAL_TRAINER | (FND-003) | Role chip |
| existing: ERR_SERVER, COMMON_BUTTON_TRY_AGAIN | (FND-001/004) | Route error state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-006-01 | Component | P0 | Session Dietitian "Priya Shah", clinics Surat/Ahmedabad | Render shell | Profile "Priya Shah", "Dietitian", status text, 2 clinics, menu exactly Diet tracking, My patients, Nutrition(3), Masters(1) | AC-1 |
| TC-FND-006-02 | Component | P0 | Sessions for Endocrinologist and Trainer | Render each | Menus equal the table; no Dietitian-only items in DOM | AC-2, AC-9 |
| TC-FND-006-03 | Component | P1 | Route `/patients/FXO-0012` | Render | "My patients" has `aria-current`; other items not | AC-3 |
| TC-FND-006-04 | Component | P1 | Width 1280 then 800 | Resize; click menu icon; Escape | Visible at 1280; at 800 hidden, icon opens drawer with focus trap; Escape closes and returns focus to icon | AC-4 |
| TC-FND-006-05 | Unit | P1 | Breadcrumb builder | Build for macro targets, Endo prescribe, Dietitian home | "Nutrition / Macro targets", "Clinical / Prescribe & titrate", "Diet tracking" | AC-5 |
| TC-FND-006-06 | Component | P1 | unread true/false | Render bell | Dot + unread aria only when true | AC-6 |
| TC-FND-006-07 | Unit | P2 | Names "Priya Shah", "Priya", "  ", "Ravi Kumar Patel" | Initials util | "PS", "P", fallback icon, "RP" (first and last) | AC-7 |
| TC-FND-006-08 | Component | P1 | Route throws | Render route error | Error state inside shell with Try again; sidebar still present | AC-8 |
| TC-FND-006-09 | Authz | P0 | Dietitian session | Request an Endocrinologist route | Shell not rendered; 403/redirect per FND-012 | AC-9 |
| TC-FND-006-10 | Component | P2 | Clinic status API 503 | Render | No open/closed text; no crash | AC-10 |
| TC-FND-006-11 | A11y | P1 | Shell | Tab through; axe | Order skip -> sidebar -> top bar -> content; visible focus; 0 serious violations | AC-11 |
| TC-FND-006-12 | Manual | P2 | 360 px phone | Open menu, navigate | No horizontal scroll; drawer usable | AC-4 |
| TC-FND-006-LBL | Unit | P1 | Catalogue | Every SHELL_* key above exists in both files; shell rendered with keys shows no literal | Pass | All |

## Implementation notes

Status: READY FOR REVIEW for the UI and navigation. It is not wired to a session: AC-9 and TC-FND-006-09 (wrong-role route is never shown the shell) belong to FND-012, which does not exist yet.

- `src/components/shell/portal-shell.tsx` (`PortalShell`): props `user { name, role, clinics, clinicOpen }`, `unreadCount`, `onBellClick`, `onLogout`, `children`. Skip link, sticky sidebar at >= 1024 px (`hidden lg:block`), left-hand drawer below that (44 px menu icon, focus trap, Escape, closes on navigation, focus back to the icon), top bar with breadcrumb, bell with red dot and unread label, role chip, avatar with initials ("Account: {name}"), `<main id="main-content">` that takes focus on route change (not on first load). Unknown clinic status shows no open/closed text.
- `src/nav/{dietitian,endocrinologist,personal-trainer}.ts` + `getNavigation(role)`: label keys, route, group and "home" flag exactly as in the task table. `src/lib/portal-nav.ts`: grouping, longest-prefix active matching (patient details keep "My patients" active), `buildBreadcrumb`, `initialsOf`.
- `route-states.tsx`: `RouteLoading` and `RouteError` (ERR_SERVER + Try again) for each portal's `loading.tsx` / `error.tsx`.
- `Modal` gained `placement` ("left" | "right") for the drawer.
- Not done / for later: (1) route paths (`/dietitian/...`, `/endocrinologist/...`, `/trainer/...`) are provisional until the portal URL structure decision (OD-new-A); patient details are matched on `/patients` for now. (2) No `app/` route files, `loading.tsx` or `error.tsx` were added because there is no session to put the shell behind; they come with FND-012. (3) Clinic open/closed data and timezone (OD-6) are not fetched. (4) Page titles via metadata label keys are left to the screens. (5) `SHELL_SKIP_LINK` is "(proposed)" wording. (6) Showcase page does not include the shell.
- Tests: `src/components/shell/__tests__/portal-shell.test.tsx` (TC-FND-006-01..08, 10, 11, LBL; 09 and 12 are not automated). Verified: typecheck, lint (0 errors), labels:check, build, 160 tests pass.

## Update (2026-12-29)
- "Clinic open / closed" on the profile card now uses the ERP's `open_now` on each clinic (answer 72: live, an open day, not a holiday, between opening and closing time, in clinic time); the live flag is only the fallback when `open_now` is missing. The ERP works it out when it answers, so the card asks `me` again when the person returns to the tab or opens the menu (at most every 30 seconds; a failed refresh keeps what is shown; the call counts as activity for the idle timer, and it only runs on those two actions, never on a timer). Tests TC-FND-006-13, 14. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
