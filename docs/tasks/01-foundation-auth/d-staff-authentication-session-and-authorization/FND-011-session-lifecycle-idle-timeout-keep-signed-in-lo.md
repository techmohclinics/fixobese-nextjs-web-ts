# FND-011 — Session lifecycle (idle timeout, keep-signed-in, logout, revocation)

| Field | Value |
| ----- | ----- |
| Epic | D — Staff authentication, session and authorization |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-7 (session model: ERPNext session vs own signed cookie), OD-6 (idle-activity definition) |
| Depends on | FND-007, FND-001, FND-002 |
| FRD reference | Dietitian 1.5; Endocrinologist 1.5; DEVELOPMENT_PLAN.md section 4 and 6; Trainer FRD 1.2 (revocation, session replaced by standard deactivation) |

**Description** — Own the signed-in session after OTP: creation, renewal, idle expiry, persistence, logout and server-side invalidation. 30 minutes of inactivity ends the session regardless of "Keep me signed in" (which only makes the session survive browser close). Unsaved form data is discarded on timeout. Logout is immediate. Deactivation or role change during a session must take effect without waiting for natural expiry.

**Scope**
- In: session cookie (httpOnly, secure outside development, sameSite strict/lax per OD-7); server-side idle clock (`lastActivityAt`, 1800 s from `env`); client activity tracker (pointer, key, scroll, visible API calls count as activity; polling and background requests do not, per OD-6 proposal) that pings a lightweight `/api/auth/session` at most once per 60 s; cross-tab sync (BroadcastChannel/storage event: logout or timeout in one tab signs out all); timeout redirect to sign-in with "For security, you were signed out after 30 minutes of inactivity."; discard of unsaved data (no draft persisted to storage; forms unmount); keep-signed-in = persistent cookie (e.g. 30-day absolute max) vs session cookie; logout endpoint (POST, CSRF-safe) that invalidates server-side and clears cookies; revocation checks (active flag, role, assignment version) on every request; stale-session handling (401 on API -> single redirect, no loops); lockout behaviour interplay (locked account cannot create a session; reset clears lock); audit (login, logout, timeout, revocation).
- Out: OTP (FND-008), route RBAC (FND-012), shell logout button placement (FND-006).

**Acceptance criteria**
- AC-1 Given a signed-in user with no activity for 30 minutes (boundary: 29 min 59 s still valid, 30 min 00 s expired), then the next request returns 401 `expired`, the UI redirects to sign-in and shows "For security, you were signed out after 30 minutes of inactivity.".
- AC-2 Given "Keep me signed in" ticked, when the browser is closed and reopened within the persistence window and under 30 minutes since last activity, then the session is still valid; if idle > 30 minutes it is expired anyway; unticked sessions do not survive browser close.
- AC-3 Given unsaved form data (for example edited macro targets) when the session expires, then the data is discarded, no draft is written to localStorage/sessionStorage/IndexedDB, and after sign-in the form is empty (the timeout message states nothing is saved).
- AC-4 Given Log out in the sidebar, then the server invalidates the session immediately, cookies are cleared, the user lands on sign-in, and Back/refresh and any replay of the old cookie return 401.
- AC-5 Given two tabs, when one logs out or times out, then the other tab redirects to sign-in within 2 seconds of its next event/visibility change, without submitting pending writes.
- AC-6 Given an account deactivated by Admin while the user is signed in, then the next request (and at most within 60 s) is rejected with `deactivated`, the session is invalidated, an in-flight write is rejected server-side (no partial persist) and the UI shows the deactivated message; for a Trainer mid-marking the unsaved marking is not saved.
- AC-7 Given a role or clinic assignment change during a session, then the next request recomputes scope; role changed to a different portal role -> redirect to sign-in with a neutral "session ended" message (proposed), cleared client caches; clinic/care-team removal -> data from that scope stops being returned immediately.
- AC-8 Given a stale or tampered cookie, then every API returns 401 once, the client redirects once (no redirect loop), and no 500 is shown.
- AC-9 Given activity definition, then a click, key press or navigation resets the idle clock; a background poll (notifications refresh) does not.
- AC-10 Given lockout (5 consecutive failures, 15 minutes), then no session or challenge can be created for that email until the lock expires or a reset succeeds; during lock, the OTP step cannot be reached.
- AC-11 Given audit, then sign-in success, logout, idle timeout, revocation and forced sign-out are recorded with actor, role, action and UTC ISO timestamp.
- AC-12 Given an absolute session lifetime (proposal 12 hours for non-persistent, 30 days for persistent, subject to OD-7), then renewal does not extend beyond it.

**Checklist**
- [ ] Dev · [ ] Labels · [ ] Authorization (server-side session validity check on every request) · [ ] Audit · [ ] Notifications: n/a · [ ] API adapter (session read/renew/logout; revocation signal from ERPNext) · [ ] Accessibility (timeout message `role="alert"`, focus on message) · [ ] Responsive · [ ] Tests written (fake clock) · [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| AUTH_SESSION_TIMEOUT | For security, you were signed out after 30 minutes of inactivity. | Sign-in banner (FRD exact) |
| AUTH_SESSION_REVOKED | Your session has ended. Please sign in again. (proposed) | Revoked/role change/stale |
| AUTH_SESSION_LOGGED_OUT_ELSEWHERE | You were signed out in another tab. (proposed) | Cross-tab |
| existing: SHELL_LOGOUT_BUTTON, AUTH_ACCOUNT_DEACTIVATED, AUTH_ACCOUNT_LOCKED | | |

Open question (OD-new-B): no idle warning is specified in the FRDs; none is built. If the BA wants a "You will be signed out in 1 minute" warning, add keys and an AC.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-011-01 | Unit | P0 | Fake clock, session at T0 | Request at T0+29:59; at T0+30:00 | OK; then 401 `expired` | AC-1 |
| TC-FND-011-02 | E2E | P0 | Dietitian signed in, 30 min idle (fake clock) | Click any link | Redirect to sign-in; text "For security, you were signed out after 30 minutes of inactivity." | AC-1 |
| TC-FND-011-03 | E2E | P1 | Keep-signed-in ticked vs not | Close/reopen browser context after 10 min | Ticked: still signed in; unticked: sign-in screen; after 31 min idle both expired | AC-2 |
| TC-FND-011-04 | E2E | P0 | Macro-targets-style form edited, not saved | Advance clock 30 min; sign in again; open form | Edited values gone; storage dumps contain no draft | AC-3 |
| TC-FND-011-05 | API | P0 | Session cookie C | Log out; replay C on `/api/...` | 401 for every call | AC-4 |
| TC-FND-011-06 | E2E | P1 | Two tabs | Log out in tab 1; focus tab 2 | Tab 2 redirects within 2 s; pending write not sent | AC-5 |
| TC-FND-011-07 | API | P0 | Trainer marking page open | Admin deactivates account; trainer saves marking | Save rejected `deactivated` (no mark persisted); UI deactivated message | AC-6 |
| TC-FND-011-08 | Authz | P0 | Endocrinologist assigned to clinic A | Remove assignment; reload patient list | Patients of clinic A no longer returned (empty or 403 as per FND-012); no stale cache | AC-7 |
| TC-FND-011-09 | API | P1 | Tampered cookie | Call 3 APIs in parallel | One redirect; no loop; no 500 | AC-8 |
| TC-FND-011-10 | Component | P1 | Fake timers | Poll runs for 40 min with no user events | Session expires at 30 min; with a click at 29 min it continues | AC-9 |
| TC-FND-011-11 | API | P0 | Locked account | Attempt sign-in then reach `/verify` | Cannot create challenge; after reset or 15 min, sign-in works | AC-10 |
| TC-FND-011-12 | API | P1 | Audit spy | Sign-in, logout, timeout, revoke | 4 entries with action/role/UTC ISO time | AC-11 |
| TC-FND-011-13 | API | P2 | Absolute limit config | Keep refreshing session past limit | Session ends at absolute limit | AC-12 |
| TC-FND-011-LBL | Unit | P1 | Catalogue | Keys exist; banners with keys show no English | Pass | All |

## Implementation notes

Decision: tokens live in httpOnly cookies (not localStorage), so the cross-tab rules from auth.md (Web Locks, BroadcastChannel) are not needed. Done: `GET /api/auth/session` (me, refreshes once on UNAUTHENTICATED, clears cookies on SESSION_IDLE / SESSION_EXPIRED / REFRESH_INVALID), `POST /api/auth/logout`. The 30 minute idle rule is enforced by the ERP; refresh is not activity. Not done: idle warning, timeout banner, cross-tab logout, route guard.

Update 2026-12-09: logout button in the shell now calls `POST /api/auth/logout`, clears cookies and signs out other tabs through BroadcastChannel; a stale session redirects once through `/api/auth/refresh` (idle gives `?reason=timeout`, anything else `?reason=session`); the sign-in page shows the matching banner. Still open: the idle warning before 30 minutes (the ERP counts only normal signed-in calls, so the portal must warn, not ping), absolute-session messaging, audit of timeouts (ERP side), and a manual check of keep-signed-in across a browser restart (session cookies for unticked, persistent for ticked).

## Idle warning (2026-12-10)

- `IdleWarning` (in `PortalFrame`) shows a dialog 5 minutes before the ERP's 30-minute idle sign-out, with a countdown and "Stay signed in". That button makes one real call (`/api/auth/session` → `portal.me.get`), which the ERP counts as activity; nothing runs on a timer to keep a session alive (auth.md "Staff activity").
- The idle clock (`src/lib/idle.ts`) restarts on every successful call made through `apiRequest`, except `/api/notifications` polling. At zero it checks once: still signed in resets the clock, otherwise it goes to sign-in with `?reason=timeout`.
- Tests TC-FND-011-21..23. Open: whether the ERP counts the notification poll as activity (assumed not); full-page navigations are not tracked (the warning may show slightly early).

## Completed (2026-12-23)

- **One redirect when the session is over:** `apiRequest` now sends the browser to sign-in once (`src/lib/api/session-end.ts`) when a screen call fails with `session_idle` (`?reason=timeout`), `session_expired`, `unauthenticated` or `refresh_invalid` (`?reason=session`), or `account_deactivated` (`?reason=deactivated`, banner "This account has been deactivated. Contact your super-admin."). Several failing calls cause a single redirect (AC-1, 6, 8). The `/api/auth/*` calls and the sign-in page handle their own errors.
- **Absolute limit (12 h):** the ERP ends the session with `SESSION_EXPIRED`; the portal shows "Your sign-in has ended. Please sign in again." (AC-12).
- **Keep signed in:** tested that a ticked box gives a refresh cookie with the ERP's lifetime and an unticked one gives a session cookie (AC-2). TC-FND-011-26 to 30.
- **Not ours or not done:** audit of sign-in, logout, timeout and revocation is written by the ERP (open question in PENDING.md); a real browser-restart check and the Playwright two-tab test need a browser; no idle warning wording was specified beyond the dialog built on 2026-12-10.

