# FND-007 — Staff sign-in screen (role-parameterised)

| Field | Value |
| ----- | ----- |
| Epic | D — Staff authentication, session and authorization |
| Portal | Dietitian, Endocrinologist, Personal trainer (same flow) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none for UI; OD-new-A (portal entry URLs) |
| Depends on | FND-001, FND-003, FND-004 |
| FRD reference | Dietitian 1.1; Endocrinologist 1.1; Gym Trainer 1 (overridden by plan section 4); DEVELOPMENT_PLAN.md section 4 |

**Description** — Finish the existing sign-in.

Already implemented (do not rebuild): title/subtitle, Work Email field (placeholder `name@fixobese.in`, `autoComplete="username"`), Password field with show/hide button, optional unticked "Keep me signed in on this device", client zod validation (email format; password min 8 + letter + number), `email.trim().toLowerCase()` before submit, loading and disabled submit, error mapping for `invalid_credentials` (attempts left from `details.attemptsLeft`), `locked`, `deactivated`, `role_forbidden`, generic error, links to Forgot Password and Activate an Invite, and the route `/api/auth/sign-in` (zod request, ERPNext method call, challenge cookie, 401/423/403 mapping).

Remaining: (1) role parameterisation via FND-003 labels and the portal the page belongs to (the form must send the portal role so the server can return `role_forbidden`); (2) use the shared password input (FND-004); (3) banners for other flows (password updated, session timeout, session revoked); (4) wire `keepSignedIn` to session persistence (FND-011); (5) challenge cookie expiry and single use; (6) failure/lock audit (server side, FND-015 + FND-018); (7) rate limiting at the route; (8) never log email/password; (9) focus management (first invalid field, error region); (10) tests.

**Scope**
- In: sign-in page per role (route per OD-new-A), form behaviour above, banners, role in request, server route hardening (rate limit by IP and email hash; same response for unknown email and wrong password), redirect to `/verify` (FND-008), challenge cookie `Max-Age` 600 s (OTP window), clearing stale cookies.
- Out: OTP screen (FND-008), forgot/reset (FND-009), invite (FND-010), session (FND-011), ERPNext identity methods (FND-018).

**Acceptance criteria**
- AC-1 Given the Dietitian entry route, then the title reads "Login to FIXOBESE" and the subtitle "Signing in to the Dietitian portal"; for Endocrinologist "Signing in to the Endocrinologist portal"; for Personal trainer "Signing in to the Personal trainer portal". (Partly exists: subtitle currently hard-coded to Endocrinologist.)
- AC-2 Given Work Email, then it is mandatory ("This field is required."), must be a valid email ("Enter a valid email address."), has placeholder "name@fixobese.in", and comparison is case-insensitive: "Priya.Shah@Fixobese.in" is submitted as "priya.shah@fixobese.in". (Implemented; add tests.)
- AC-3 Given Password, then it is mandatory, min 8 chars, with at least one letter and one number, masked with a show/hide toggle. (Implemented; messages "Password must be at least 8 characters.", "Password must include at least one letter.", "Password must include at least one number.")
- AC-4 Given "Keep me signed in on this device", then it is optional and unticked by default; when ticked the value is sent and a persistent session is created after OTP (FND-011); the 30-minute idle timeout still applies.
- AC-5 Given valid credentials, when Sign In is pressed, then the button shows loading and is disabled until the response, and on `verification_required` the user is routed to the OTP screen; the challenge id lives only in an httpOnly cookie, never in JS-readable storage or the URL.
- AC-6 Given wrong credentials with 4 attempts left, then "Email or password is incorrect. 4 attempts left." shows (N from the server). After the 5th consecutive failure the response is `locked` and "Too many attempts — this account is locked for 15 minutes. Reset your password to unlock it now." shows. The same wrong-credentials message and status are returned for an unknown email (no account enumeration); how attempts-left is shown for unknown accounts is decided with OD-7 (proposal: server keeps a counter keyed by email hash).
- AC-7 Given a deactivated account, then "This account has been deactivated. Contact your super-admin." shows.
- AC-8 Given an account whose role does not match the portal, then "This account doesn't have Dietitian access." (or Endocrinologist / Personal trainer) shows, no session or challenge is created, and the failure is audited.
- AC-9 Given every failed attempt and every lock, then an audit entry is written server-side with actor (email as entered), role requested, action `sign_in_failed|account_locked|sign_in_role_denied|sign_in_deactivated` and UTC ISO timestamp; passwords are never logged.
- AC-10 Given network failure or 5xx, then "We could not sign you in. Please try again." shows (existing `AUTH_GENERIC_ERROR`) and the email value is preserved.
- AC-11 Given the route is opened with a banner reason (after reset, timeout or revoke), then the matching message shows above the form once and not after reload.
- AC-12 Given more than 5 sign-in POSTs per minute for one email hash (or 10 per minute from one IP), then the route responds 429 with normalised `rate_limited` and the UI shows `ERR_RATE_LIMITED`.
- AC-13 Given keyboard use, then Enter submits, errors are announced (`role="alert"`), focus moves to the first invalid field on client validation failure, and all controls have labels.
- AC-14 Given an already authenticated user opening the sign-in route, then they are redirected to their own portal home (FND-012).

**Checklist**
- [x] Dev (remaining items 1-10 above) · [x] Labels · [x] Authorization (role claim verified server-side, never trusted from client) · [ ] Audit (failures/locks) · [ ] Notifications: n/a · [ ] API adapter (identity adapter in FND-018) · [ ] Accessibility · [ ] Responsive (360 px card) · [ ] Tests written · [ ] Docs

**UI labels** (existing keys kept; renamed ones per FND-003)

| Key | English value | Where used |
| --- | ------------- | ---------- |
| AUTH_SIGN_IN_TITLE | Login to FIXOBESE | Heading (existing) |
| AUTH_SIGN_IN_SUBTITLE | Signing in to the {role} portal | Subtitle (changed by FND-003) |
| AUTH_WORK_EMAIL_LABEL | Work Email | Field (existing) |
| AUTH_WORK_EMAIL_PLACEHOLDER | name@fixobese.in | Field (existing) |
| AUTH_PASSWORD_LABEL | Password | Field (existing) |
| AUTH_PASSWORD_PLACEHOLDER | Enter your password | Field (existing) |
| AUTH_PASSWORD_LETTER_REQUIRED | Password must include at least one letter. | Validation (existing) |
| AUTH_PASSWORD_NUMBER_REQUIRED | Password must include at least one number. | Validation (existing) |
| AUTH_SHOW_PASSWORD / AUTH_HIDE_PASSWORD | Show password / Hide password | Toggle (existing; superseded by COMMON_PASSWORD_* in FND-004) |
| AUTH_KEEP_SIGNED_IN | Keep me signed in on this device | Checkbox (existing) |
| AUTH_SIGN_IN_BUTTON | Sign In | Button (existing) |
| AUTH_FORGOT_PASSWORD | Forgot Password? | Link (existing) |
| AUTH_ACTIVATE_INVITE | Activate an Invite Link | Link (existing) |
| AUTH_INVALID_CREDENTIALS | Email or password is incorrect. {count} attempts left. | Error (existing; FRD "N attempts left.", OD-new-D) |
| AUTH_ACCOUNT_LOCKED | Too many attempts — this account is locked for 15 minutes. Reset your password to unlock it now. | Error (existing) |
| AUTH_ACCOUNT_DEACTIVATED | This account has been deactivated. Contact your super-admin. | Error (existing) |
| AUTH_ROLE_FORBIDDEN | This account doesn't have {role} access. | Error (FND-003) |
| AUTH_GENERIC_ERROR | We could not sign you in. Please try again. | Error (existing) |
| AUTH_VERIFICATION_REQUIRED | Sign-in successful. Continue to verification. | Transitional (existing; remove if unused after redirect) |
| existing: ERR_RATE_LIMITED, COMMON_VALIDATION_REQUIRED, COMMON_VALIDATION_EMAIL_ERROR, COMMON_VALIDATION_PASSWORD_MIN_ERROR | | |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-007-01 | Component | P0 | Dietitian route | Render (repeat for other two roles) | Title "Login to FIXOBESE"; subtitle "Signing in to the Dietitian portal" (and Endocrinologist / Personal trainer) | AC-1 |
| TC-FND-007-02 | Component | P0 | Mock API success | Enter " Priya.Shah@Fixobese.in ", "Passw0rd1", Sign In | POST body email "priya.shah@fixobese.in", keepSignedIn false; routed to /verify | AC-2, AC-5 |
| TC-FND-007-03 | Component | P0 | none | Submit empty | "This field is required." under both fields; focus on Work Email; no request sent | AC-2, AC-3, AC-13 |
| TC-FND-007-04 | Unit | P0 | Schema | Passwords "Pass1" (5), "Passw0r" (7), "12345678", "abcdefgh", "Passw0rd" (8, valid), "Passw0rd1" | 5 and 7 chars: min-length message; "12345678": letter message; "abcdefgh": number message; 8-char valid passes | AC-3 |
| TC-FND-007-05 | Component | P1 | none | Check default; tick; submit | Unticked by default; body `keepSignedIn:true` after tick | AC-4 |
| TC-FND-007-06 | Component | P0 | Mock 401 attemptsLeft 4, then 1 | Submit wrong password twice | "Email or password is incorrect. 4 attempts left." then "… 1 attempts left." | AC-6 |
| TC-FND-007-07 | API | P0 | ERPNext mock | Five wrong attempts, same email, then correct password | 5th is `locked` (423) with exact lock message; correct password during lock still `locked` | AC-6 |
| TC-FND-007-08 | API | P0 | Unknown email "ghost@fixobese.in" and known email with wrong password | Submit both | Same message wording and status 401; response never reveals existence | AC-6 |
| TC-FND-007-09 | Component | P1 | Mock `deactivated` | Submit | "This account has been deactivated. Contact your super-admin." | AC-7 |
| TC-FND-007-10 | Authz | P0 | Endocrinologist account on Dietitian portal | Submit valid credentials | 403 `role_forbidden`; "This account doesn't have Dietitian access."; no challenge cookie | AC-8 |
| TC-FND-007-11 | API | P0 | Audit sink mock | Failed, locked and wrong-role attempts | 3 audit entries with action, role requested, `YYYY-MM-DDTHH:MM:SS.SSSZ`; no password in any | AC-9 |
| TC-FND-007-12 | Component | P1 | Network error | Submit | "We could not sign you in. Please try again."; email retained | AC-10 |
| TC-FND-007-13 | Component | P2 | `?reason=timeout` | Render, reload | Banner shown once; absent after reload | AC-11 |
| TC-FND-007-14 | API | P1 | Rate limit 5/min per email | 6 POSTs in 30 s | 6th returns 429 `rate_limited`; UI "Too many requests. Please wait a moment and try again." | AC-12 |
| TC-FND-007-15 | A11y | P1 | Screen reader/axe | Tab, submit invalid, toggle password | Labels present, `role=alert`, focus on first invalid, toggle name changes | AC-13 |
| TC-FND-007-16 | Authz | P1 | Valid Trainer session cookie | Open Dietitian sign-in route | Redirected to Trainer home | AC-14 |
| TC-FND-007-17 | API | P1 | Success response | Inspect Set-Cookie | `fixobese_auth_challenge` httpOnly, sameSite=strict, secure (non-dev), Max-Age 600; not in body | AC-5 |
| TC-FND-007-LBL | Unit | P1 | Catalogue | Every key above exists; sign-in rendered with keys shows no English | Pass | All |

## Implementation notes

Server side done against the real ERP API: `POST /api/auth/sign-in` calls `auth.staff_login` with the portal role from the form, stores the challenge in httpOnly cookies (Max-Age from `expires_in`), and maps `INVALID_CREDENTIALS` (attempts left), `ACCOUNT_LOCKED`, `ACCOUNT_DEACTIVATED`, `NO_PORTAL_ACCESS` and the rate-limit codes. The wrong-portal check happens after the code step (the ERP role list only arrives with `staff_verify_otp`); that session is ended with `auth.logout`. The form sends `portal`.
Not done: banners (AC-11), route-level rate limit (AC-12, the ERP also limits), role-specific subtitle per portal URL (OD-new-A), redirect of signed-in users (needs FND-012), audit of failures (the ERP does not return an actor for failures; to confirm).

Update 2026-12-09: sign-in banners done (`?reason=password-reset|timeout|session`, shown once then removed from the address bar), form sends `portal`, ERP error codes mapped, "Activate an Invite" link now points to `/activate` (the ERP email link). Open: portal-specific subtitle (OD-new-A), route rate limit, audit of failures, redirect of signed-in users (FND-012).

Update 2026-12-09: AC-14 done (signed-in users are redirected to their portal home). Remaining and external: portal-specific subtitle and entry URLs (OD-new-A; today one sign-in page sends `portal=endocrinologist` by default), route-level rate limit (the ERP also limits), audit of failures (ERP side to confirm).

## Validation against auth.md / auth-flow.md (2026-12-10)

- The staff 2-step code is optional and off by default (decision 0043): `staff_login` and `invite_activate` return tokens with `code_required: false`. Fixed: the sign-in and invite routes now handle both answers through one `completeSignIn` step (wrong-portal check, logout, cookies); `keep_signed_in` is sent to `staff_login`; the invite is inspected before it is activated.
- Fixed: `/api/auth/refresh` now signs out only on `SESSION_IDLE`, `SESSION_EXPIRED` and `REFRESH_INVALID`; 429 and 5xx keep the tokens.
- Built 2026-12-10: 2-step settings screen at `/settings/security` (link in the sidebar), route `POST /api/auth/two-step` (`start` also serves resend, `enable`, `disable`), signed-in call helper `staffCall` (refresh once on 401). Tests TC-FND-007-22..26.
- Not built yet: idle warning, retrying `auth.logout` after a refresh, re-reading the refresh cookie on `REFRESH_INVALID`.
