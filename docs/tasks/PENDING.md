# Pending items: Foundation and Authentication (FND)

One place for everything still open after Epics A to E (FND-001..019). Tick an item here when it is done and also in its task file. Last reviewed: 2026-12-10.

How to read it: **Owner** says who has to act. Items marked *ERP* need the ERP team, *Design* needs Figma or UX confirmation, *BA* needs a business decision, *Dev* is ours to build. The **Source** column points to the task file that has the detail.

## 1. Needs the ERP team

| Done | Item | Source |
| ---- | ---- | ------ |
| [ ] | **ERP guide v2 (2026-12-15) read and applied.** 41 new endpoints (personal details, health data, wellbeing and flags, packages master, free slots, food log, diet plans, macro targets, comments and activity, assessment submit and history) and eight changed ones; digest in [ERP-ENDPOINTS-V2.md](ERP-ENDPOINTS-V2.md), effect in [ERP-API-V2-IMPACT.md](ERP-API-V2-IMPACT.md). Code fixed: new onboarding status `Skipped by patient`, the list `flag`, and real Comments and Activity. 17 tasks moved from WAITING EXTERNAL to TO DO. Items for the ERP team: (1) comments and activity paging (`next`) is not built in the portal yet; (2) the Gym Trainer has no `comment.view`, so the trainer sees no comments (SHR-007 trainer rule is moot unless the ERP grants it); (3) assigning packages and visits left (B16 to B18) is still missing for ADM-031, 078, 079 and END-012. | all |
| [ ] | **Decision of 2026-12-15: no role prefix in URLs, one menu for a person with several roles.** Pages live at `/home`, `/patients`, `/patients/[id]`, `/consultations`, `/prescribe`, `/medications`, `/appointments` and so on, with no `/admin`, `/endocrinologist`, `/dietitian` or `/trainer` in the path. Access comes from the session's roles and capabilities: each page is wrapped in `RouteGate route="<its own URL>"` (a test checks it), a URL another role owns shows the forbidden state, a URL no menu owns is not found. Source folders use Next.js route groups (`(shared)`, `(clinical)`, `(masters)`) that do not appear in the URL. A person with several roles (for example Endocrinologist and Clinic Admin or Counsellor) gets one menu: the first role's items, then the others' items they may open; the Endocrinologist who is also front desk therefore sees the admin items inside the Endocrinologist menu. The older text in task files that says "uses the Endocrinologist portal and gets admin items" means exactly this. | all |
| [ ] | **Decisions of 2026-12-14** (from the team and the updated ERP guide): (1) an Endocrinologist who also holds an admin role uses the Endocrinologist portal, admin items come from capabilities; (2) staff with only Clinic Admin, Business Admin or Counsellor use a new **Admin / Support (front desk) portal** (`/home`, Figma "Admin home"); (3) capability catalogue: 65 codes in the guide appendix; (4) body-fat/muscle and lab values go through `portal.assessment.save`; (5) booking has no free-slot list until ERP task B36, the user types the time and `SLOT_TAKEN` is the one refusal (a `details.reason` may come: Dhruv to decide); (6) patients under 18 are refused on purpose; (7) WhatsApp consent: "Agreed" = true, "Not asked" = false (stores nothing); (8) rate limits: an endpoint with no limit line has none; (9) notification feed is 11 fixed titles, `link` is a route path (`/appointments/<id>`, `/counselling-sessions`) or none; (10) OpenAPI files are in the ERP repo (`openapi/portal`, `openapi/auth`, `openapi/common`). Mark done after the team has read them | all |
| [ ] | **ERP needs for the booking wizard (2026-12-16):** (1) an endpoint listing the practitioners of a clinic for a service, with modes offered (ADM-059); (2) an endpoint listing appointment types per service with default minutes and online allowed, or the id of the one default type per service (ADM-060, 061, open question 15). Without them Steps 2 to 4 cannot be built on the real ERP. | ADM-058 to ADM-063 |
| [ ] | Open on the ERP side (Dhruv): whether free slots (B36) come earlier, `details.reason` on `SLOT_TAKEN`, links on more notifications, typing the ~40 untyped responses | ERP |
| [ ] | Admin portal scope (DONE 2026-12-14: 140 tasks ADM-001 to ADM-140 written from the six FRDs; Counsellor menu still open): six Admin FRDs in `D:ixobese\BA Docs` (Admin & Super-admin Portal, Home/Profile/Settings, Appointment Booking, Activity & Exercise, Medicines & Dose Titration, Records & Food) were not part of the three-portal plan. Read them and write the ADM epic. Does the Counsellor have a separate menu from Clinic Admin? | BA |
| [ ] | Menus and buttons must be built from `me.capabilities` (not role names); the nav config is still per role. Needed so an Endocrinologist with admin rights sees the admin items | FND-006, FND-012 |
| [ ] | Figma admin menu says "Gym coaches"; the label catalogue forbids "Gym coach", so it reads "Personal trainers". Confirm with design | FND-006 |
| [ ] | **Answered by the ERP guide of 2026-12-14** (kept here until reviewed): role ids are `FX Endocrinologist`, `FX Dietitian`, `FX Gym Trainer`; notification polling does not count as activity; 12 h limit and idle message confirmed; `Idempotency-Key` is supported on booking, move, cancel, call-backs, prescription issue, patient create; masters edits use `id` + `modified` (409 `CONFLICT`); notifications and file endpoints are documented | FND-010/011/014/016/017 |
| [ ] | Not built on the ERP side yet (tasks stay WAITING EXTERNAL): packages (B15 to B18, C25), workout plans, exercises and logs (B19 to B28), trainer session requests (B29), health data and comments (B31, B33, B34), nutrition and diet plans (C12, C15 to C22), wellbeing flags (C23, C26, C27), referrals (C24), records rename/move/delete (C29), free booking slots (B36) | see ERP-ENDPOINTS.md |
| [ ] | Real WhatsApp codes: MSG91 is not connected, so the sign-in and 2-step codes only work through `dev.sign_in_code` on a developer server | FND-008, FND-018 |
| [ ] | Audit of sign-in failures, lock-outs, timeouts and denied writes: the ERP returns no actor for failures; who writes the audit trail (ERP or portal)? | FND-007, FND-011, FND-012, FND-015 |
| [ ] | A shared test server (today only a developer machine/tunnel is available) | auth.md "Not ready yet" |

## 2. Needs design or BA sign-off

| Done | Item | Source |
| ---- | ---- | ------ |
| [ ] | **Admin / Support portal: 32 groups of open questions** from the six Admin FRDs (Counsellor capabilities, Admin views gated to Business Admin, missing endpoints, Today dashboard wording, prescribing by Admin, sidebar entries). See [07-admin/OPEN-QUESTIONS.md](07-admin/OPEN-QUESTIONS.md) | ADM-* |
| [ ] | Phone selector with country code is not built (Figma nodes not read in detail) | FND-004, FND-005 |
| [ ] | Password field: optional left icon and medium-weight hint text from Figma not applied | FND-004 |
| [ ] | Calendar month/year drop-downs built from the date card, not the Figma month and year variants: compare with the design | FND-004 |
| [ ] | Sidebar colour (dark green `#163100`) to confirm | FND-004, FND-005 |
| [ ] | Red and orange fail text contrast (documented deviation from Figma): get design to accept the darker shades | FND-004 |
| [ ] | Proposed wording needs sign-off: `COMMON_EMPTY_NO_RESULTS`, `COMMON_DIALOG_REQUIRED_NOTE`, `COMMON_DELETE_CONFIRM_*`, `NOTIF_*`, `COMMON_ACTIVITY_*`, `SHELL_SKIP_LINK`, the new `AUTH_TWO_STEP_*`, `SHELL_IDLE_*` and submit-safety labels | FND-013, FND-014, FND-015, FND-006, FND-017 |
| [ ] | Forgot-password confirmation: ERP docs say show the ERP `message` as it is; we show our own label. Agree the text | auth.md |
| [ ] | Portal URL structure and role-specific sign-in subtitle (OD-new-A); routes are provisional | FND-006, FND-007, FND-012 |
| [ ] | Clinic open/closed data and timezone (OD-6) are not fetched; the shell shows no status | FND-006 |
| [ ] | Where the 2-step settings link should live (today: a "Security" link in the sidebar) | FND-007 |

## 3. Still to build (Dev)

| Done | Item | Source |
| ---- | ---- | ------ |
| [ ] | Active clinic is chosen in the shell (kept in `localStorage`, `onClinicChange` callback) but no data call uses it yet; module screens must scope their requests by the active clinic. Confirm with the ERP team whether the API takes a clinic parameter or returns all assigned clinics | FND-006 |
| [ ] | Endocrinologists who also hold the admin role: how the admin flag arrives in `me` (role list or separate field) and which admin-only menu items it adds; the navy theme stays, there is no separate admin portal | FND-006, FND-012 |
| [ ] | Role dashboards from the design team: Endocrinologist/admin "Today" (KPI strip, schedule timeline, action queue), Dietitian "Diet tracking" (period tabs, patient table, follow-through table), Gym coach "Plan builder" (week tabs, day accordion). Build inside the module tasks 03/04/05 using the role theme | Figma nodes 1795:3053, 3346, 3907 |
| [x] | Retry `auth.logout` after a 401 (refresh once, call again) so the ERP session is closed. Done 2026-12-16: the logout route goes through `staffCall`. | FND-007, FND-011 |
| [x] | Re-read the refresh cookie on `REFRESH_INVALID` (another tab may have refreshed). Done 2026-12-16 in a different shape: the server cannot re-read a cookie inside one request, so a `REFRESH_INVALID` now answers 401 `refresh_invalid` without clearing the cookies, `apiRequest` retries once (the browser then sends the other tab's new cookie) and only a second refusal calls sign-out. | FND-011 |
| [x] | Route-level rate limit on our sign-in route (AC-12); the ERP also limits. Done 2026-12-16: 5 a minute per email hash, 10 per address, 429 `rate_limited` with Retry-After; the counter is in one server instance's memory, so with several instances the ERP's limit is the real ceiling. | FND-007 |
| [x] | Absolute-session (12 h) messaging. Done 2026-12-23: `SESSION_EXPIRED` redirects once with "Your sign-in has ended." | FND-011 |
| [ ] | Server-side scope for lists (AC-10) and denied-write audit (AC-8): built per feature endpoint | FND-012 |
| [ ] | Wire `useSafeSubmit`, `SubmitFeedback` and the unsaved guard into `FormDialog` (its close prompt and in-flight guard still use local code) | FND-013, FND-017 |
| [ ] | Unsaved guard does not intercept browser Back inside the app (Next.js has no hook) | FND-017 |
| [ ] | Contract placeholder fixtures per capability; `retryAfterSeconds` read from the header only | FND-001 |
| [ ] | Page titles through metadata label keys; `loading.tsx` / `error.tsx` per portal | FND-006 |
| [ ] | Render record links (`ActivityEvent.href`) in the activity timeline | FND-015 |
| [ ] | PDF proxy route with the scope check; PDF opened/downloaded audit if required | FND-016 |
| [ ] | Custom disabled-date lists for the date picker (native `DatePicker` kept) | FND-004 |
| [ ] | Use the Figma `Dropdown`, `DateField`, `Radio` in real screens when they are built (only on `/components` now) | FND-004 |
| [ ] | Virtualisation for large lists (2500 rows) once the real budget is known (HRD-004) | FND-013 |

## 4. Checks and tests not done

| Done | Item | Source |
| ---- | ---- | ------ |
| [ ] | Look at the built screens in a browser: sign-in, verify, forgot/reset, activate, Security, idle dialog, `/components` (checkbox tick, password eye, toast alignment were fixed but only checked by tests and one headless screenshot) | all |
| [ ] | Sign-in against the real ERP end to end in a browser (only direct API calls were run: login, 2-step on/off, verify) | FND-007, FND-008 |
| [ ] | Keep-signed-in across a browser restart (session cookies vs persistent cookies) | FND-011 |
| [ ] | Responsive pass at 360, 768 and 1280 px | FND-004, FND-016 |
| [ ] | Playwright end-to-end tests (browsers not installed): session expiry (TC-FND-017-08), real two-tab sign-out, route guards | FND-011, FND-012, FND-017 |
| [ ] | Manual look at the built `/components` page (noindex, absent from sitemap) | FND-004 |
| [ ] | Contract tests against the real ERP responses once a shared test server exists (an opt-in live test was declined while OTP is not real) | FND-018 |
| [ ] | Add a "Covered by" column to task test tables | process |

## 5. Housekeeping

| Done | Item | Notes |
| ---- | ---- | ----- |
| [ ] | Rotate the demo account password in `.env.local` | It appeared in an editor selection; keep the file out of git |
| [ ] | Rename `NEXT_PUBLIC_USER_EMAIL` / `NEXT_PUBLIC_USER_PASSWORD` to non-public names (for example `TEST_USER_*`) | `NEXT_PUBLIC_*` values are bundled into the browser |
| [ ] | Untracked `AGENTS.md` in the repo root: decide to commit or delete | not created by this work |
| [ ] | Full test run needs `--testTimeout=30000` on this machine; raise the default in the vitest config so `npm test` is stable | 5 to 6 different tests time out otherwise |
| [ ] | Line endings: git warns LF will become CRLF; add a `.gitattributes` | cosmetic |
| [x] | FND-011 moved to READY FOR REVIEW on 2026-12-23 (the browser-restart check above is still to do by hand) | FND-011 |
| [ ] | Branch `feature/platform-foundation` has nothing pushed; open a PR when ready | PR description ends with the Claude Code line |
| [ ] | CI is skipped by decision; revisit before release | FND-019 |

## Where later modules stand

Epics A to E are the Foundation. The next modules (shared patient, Endocrinologist, Dietitian, Personal trainer, hardening) are all still BACKLOG or TO DO in `TRACKER.md`.
