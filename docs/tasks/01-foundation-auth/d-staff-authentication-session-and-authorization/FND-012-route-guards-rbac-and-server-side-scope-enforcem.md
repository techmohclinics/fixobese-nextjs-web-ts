# FND-012 — Route guards, RBAC and server-side scope enforcement

| Field | Value |
| ----- | ----- |
| Epic | D — Staff authentication, session and authorization |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (scope source of truth: ERPNext permission queries), OD-new-A (portal URLs) |
| Depends on | FND-011, FND-001 |
| FRD reference | DEVELOPMENT_PLAN.md sections 2 and 6; Endocrinologist FRD 11; Dietitian FRD permissions; Trainer FRD 1.2 |

**Roles and portals (2026-12-14).** ERP role ids: `FX Endocrinologist`, `FX Dietitian`, `FX Gym Trainer`; `FX Clinic Admin`, `FX Business Admin`, `FX Counsellor` map to the `admin` portal. An Endocrinologist who also has an admin role gets the Endocrinologist portal only; with several roles the order is Endocrinologist, Admin, Dietitian, Personal trainer (TC-FND-012-10 to 12). The sign-in no longer assumes a portal.

**Description** — A single authorization layer used by every page, route handler and adapter. Scope: role (Dietitian, Endocrinologist, Personal trainer), account active status, clinic, care team (Dietitian), trainer assignment (Trainer). Enforced server-side on reads and writes; hiding buttons is never authorization. Out-of-scope patients are not disclosed (same response as not found). Denied sensitive writes are audited.

**Scope**
- In: Next.js middleware (cheap checks: session present, role vs portal prefix) + `requireSession()`, `requireRole()`, `requireScope({ patientId, clinicId, action })` helpers for server components/route handlers; permission matrix as data (`permissions.ts`: action x role) shared with HRD-001 tests; scope resolution via adapter (care-team list, clinic list, trainer assignments) with short cache that is invalidated on session revocation; consistent denial responses; direct URL and replayed request handling; denied-write audit; no scope information in client-supplied params; deep-link rejection with redirect to own home; test hooks.
- Out: feature-specific business rules (each portal task states its own permissions); ERPNext-side enforcement implementation.

**Acceptance criteria**
- AC-1 Given an unauthenticated request to any portal page or API, then pages redirect to sign-in (with return path only if same-origin and in-portal) and APIs return 401; no page content is streamed first.
- AC-2 Given a signed-in Dietitian requesting an Endocrinologist- or Trainer-only page/API (for example Prescribe & titrate, Exercise library), then pages redirect to the Dietitian home (or show the forbidden page) and APIs return 403; the same for each role pair (cross-portal matrix in HRD-001).
- AC-3 Given a Dietitian requesting a patient not on any of their care teams/assigned clinics, an Endocrinologist requesting a patient outside assigned clinics, or a Trainer requesting a patient not assigned to them at an authorized clinic, then the response is identical to "not found" (same status, body and timing class as a non-existent ID) and does not reveal the patient exists.
- AC-4 Given a replayed mutation request (saved cURL with a valid cookie) for an out-of-scope or forbidden action (for example Dietitian POST to issue a prescription; Endocrinologist POST exercise plan; Trainer POST diet plan), then the server returns 403 and no data changes, regardless of UI state.
- AC-5 Given a read-only role for a surface (for example Dietitian on prescriptions, Endocrinologist on activity), then write endpoints for it return 403 even with valid payloads.
- AC-6 Given a deactivated account (see FND-011) or a wrong-role account, then all requests are refused.
- AC-7 Given a care-team reassignment, clinic change or trainer unassignment while a page is open, then the next read or write from that page is evaluated with current scope (no stale cached allow); the UI shows the not-found/forbidden state rather than stale data.
- AC-8 Given a denied write on a sensitive action (prescription, plan publish, targets, marking, master change, referral, package assignment, flag action), then an audit entry is written with actor, role, attempted action, target record id, outcome `denied`, UTC ISO timestamp; no payload contents; audit failure does not leak to the user but is logged (see HRD-002).
- AC-9 Given client-supplied `role`, `clinicId`, `portal` or `userId` in body/params/headers, then they are ignored for authorization (derived only from the session).
- AC-10 Given list/search endpoints, then results are filtered by scope server-side (a Dietitian cannot see another care team's patient by searching the ID; `total` counts only in-scope records).
- AC-11 Given navigation config, then items the role cannot use are not rendered (convenience only), and each item's route has a matching server guard.
- AC-12 Given a trainer with two authorized clinics, then data is limited to patients assigned to that trainer within the clinics in the session; there is no clinic picker (clinic context derived from session assignment).

**Checklist**
- [x] Dev · [ ] Labels · [ ] Authorization (this task) · [ ] Audit (denied writes) · [ ] Notifications: n/a · [ ] API adapter (scope resolution endpoint) · [ ] Accessibility (forbidden/not-found pages) · [ ] Responsive · [x] Tests written (authz matrix harness reused by HRD-001) · [ ] Docs (permission matrix table)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ERR_FORBIDDEN_TITLE | You don't have access to this page. (proposed) | Forbidden page |
| ERR_FORBIDDEN_DESCRIPTION | Go back to your home screen to continue. (proposed) | Forbidden page |
| ERR_FORBIDDEN_HOME_BUTTON | Back to home (proposed) | Forbidden page |
| existing: ERR_PAGE_NOT_FOUND_TITLE / ERR_PAGE_NOT_FOUND_DESCRIPTION (from PAGE_NOT_FOUND_*), ERR_NOT_FOUND | | Out-of-scope patient shows the not-found page, never a "forbidden" for patients |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-012-01 | Authz | P0 | No cookie | GET portal page; GET `/api/patients` | Redirect to sign-in; 401 | AC-1 |
| TC-FND-012-02 | Authz | P0 | Dietitian session | Request Endo prescribe page, Trainer exercise-library API | Redirect/forbidden; 403 | AC-2 |
| TC-FND-012-03 | Authz | P0 | Endocrinologist session | Request Dietitian macro-targets API | 403 | AC-2 |
| TC-FND-012-04 | Authz | P0 | Trainer session | Request Endo masters API | 403 | AC-2 |
| TC-FND-012-05 | Authz | P0 | Patient FXO-0099 outside Dietitian scope; FXO-9999 non-existent | GET both detail URLs | Identical status, body and headers | AC-3 |
| TC-FND-012-06 | Authz | P0 | Trainer, patient assigned to another trainer | GET patient workout page and API | Same as non-existent patient | AC-3 |
| TC-FND-012-07 | Authz | P0 | Dietitian cookie | Replay POST prescription issue | 403; prescription count unchanged | AC-4 |
| TC-FND-012-08 | Authz | P0 | Endocrinologist cookie | POST exercise plan; PUT activity log | 403; no change | AC-4, AC-5 |
| TC-FND-012-09 | Authz | P0 | Deactivated account cookie | Call any API | Refused `deactivated` | AC-6 |
| TC-FND-012-10 | Authz | P0 | Dietitian viewing patient P (care team) | Admin removes Dietitian from P; Dietitian saves macro targets | Rejected; UI shows not-found state; no write | AC-7 |
| TC-FND-012-11 | Authz | P1 | Audit spy | Perform denied prescription POST | Audit entry actor, role, action, record id, `denied`, UTC ISO; no payload text | AC-8 |
| TC-FND-012-12 | Authz | P0 | Dietitian cookie | Send `x-role: admin`, body `{role:"admin", clinicId:"other"}` | Ignored; scope from session; request treated normally or denied | AC-9 |
| TC-FND-012-13 | Authz | P0 | Dietitian with 30 in-scope and 5 out-of-scope patients | Search by an out-of-scope ID and by name | 0 results, `total` 0 for those; unscoped total never exposed | AC-10 |
| TC-FND-012-14 | Component | P2 | Role configs | Render nav per role | Items match; each route in config has a guard test | AC-11 |
| TC-FND-012-15 | Authz | P0 | Trainer with clinics A and B, patients assigned in A only | Request patient list; patient from B unassigned | Only assigned patients; no clinic picker rendered | AC-12 |
| TC-FND-012-LBL | Unit | P1 | Catalogue | Forbidden page keys exist; page with keys shows no English | Pass | All |

Update 2026-12-09 (built on the ERP v1 API):
- Decision: authorization uses `me.capabilities` from `portal.me.get` ("build the menu and buttons from capabilities, never from role names", ERP docs). The role x action matrix in the scope is therefore replaced by `can(me, capability)` and per-endpoint capability names from the ERP; HRD-001 tests should assert capabilities, not role names.
- `src/proxy.ts`: first gate for every page except sign-in, verify, password reset and invite activation (no role prefix in URLs); no token cookie means redirect to sign-in before any content.
- `src/lib/auth/guard.ts` `requireSession(portal)`: reads the ERP session on every request (no cross-request cache, so role, clinic or deactivation changes apply on the next request), wrong portal goes to the user's own home, unknown or non-portal roles are refused. Stale access token goes through `/api/auth/refresh?next=` (server components cannot set cookies); return paths are same-origin and in-portal only.
- `src/lib/auth/api-guard.ts` `guardApi({ portal, capability })`: 401 / 403 from the session only; client-supplied role, clinic or user id is never read. `OUT_OF_SCOPE` and `NOT_FOUND` from the ERP both become the same 404 (`isScopeDenied`, `notFoundResponse`).
- Layouts for the three portals wrap pages in the shell (with logout and cross-tab sign-out); each has a placeholder home page. The sign-in page redirects signed-in users to their home (FND-007 AC-14).
- Tests: TC-FND-012-01, 02, 03, 05, 06, 09 and the refresh route (TC-FND-011-08).
- Not done: server-side scope for lists (AC-10) and denied-write audit (AC-8) belong to each feature endpoint and the ERP (it returns `OUT_OF_SCOPE`); the audit sink is not connected (HRD-002). Portal URLs are still provisional (OD-new-A). The ERP role ids for Endocrinologist and Personal trainer are guesses (`FX Endocrinologist`, `FX Personal Trainer`); a wrong id means those users get no portal.
