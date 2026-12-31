# FND-009 — Forgot password and reset password

| Field | Value |
| ----- | ----- |
| Epic | D — Staff authentication, session and authorization |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | FND-018 (reset request/consume endpoints, OD-1, OD-7) |
| Depends on | FND-007, FND-018 |
| FRD reference | Dietitian 1.3; Endocrinologist 1.3; DEVELOPMENT_PLAN.md section 4 |

**Description** — Two screens: Forgot Password (enter work email, get a reset link) and Reset your password (opened from the link: New Password + Confirm Password). The sign-in form already links to `/forgot-password`; the page does not exist yet.

**Scope**
- In: `/forgot-password`, `/reset-password?token=…` pages; non-enumerating response; token single use, 30-minute expiry (server-enforced); password policy (8+, letter, number); success clears any account lock and returns to sign in with the banner; token never logged; rate limiting; audit.
- Out: email delivery of the link (ERPNext/mail provider, FND-018); sign-in banner display (FND-007).

**Acceptance criteria**
- AC-1 Given Work Email is empty or invalid, then "This field is required." / "Enter a valid email address." show and no request is sent.
- AC-2 Given any valid-format email (registered or not), when Send Reset Link is pressed, then the identical message "If an account exists for <email>, a reset link is on its way. It expires in 30 minutes." shows with the email as typed (trimmed, lower-cased), with identical status and similar response time (no enumeration).
- AC-3 Given a valid link, then the Reset your password screen shows New Password and Confirm Password (masked with show/hide), both mandatory; New Password follows the policy (min 8, letter, number); Confirm must match ("Passwords do not match.").
- AC-4 Given a valid token, when Update Password is pressed with a valid new password, then the password is saved, the account lock (5-failure/15-minute) is cleared, existing sessions are revoked (proposal; confirm OD-7), the user returns to sign in and sees "Password updated — sign in with your new password.".
- AC-5 Given a token already used, older than 30 minutes (boundary: 29 min 59 s ok, 30 min 01 s fails), malformed, or revoked by a newer request, then the screen shows the expired message (proposed copy) with a link to request a new one; a used token never works twice (concurrent double submit succeeds once).
- AC-6 Given the password equals the previous password or is breached, then behaviour is per backend (OD-7); not specified in FRD, so no client rule is added.
- AC-7 Given more than 5 reset requests per hour per email hash or 20 per IP, then 429 `rate_limited` while still not revealing existence (the generic confirmation is shown for rate-limited known/unknown addresses alike, or the UI shows `ERR_RATE_LIMITED` uniformly).
- AC-8 Given audit, then reset requested, reset completed and reset failed are recorded with UTC ISO time; neither the token nor the password appears in any log or URL history after the page loads (token removed from the address bar after read).
- AC-9 Given keyboard and SR use, then both screens have labels, inline errors with `role="alert"`, and focus on the first invalid field.

**Checklist**
- [x] Dev · [x] Labels · [ ] Authorization (token binding, no existence leak) · [ ] Audit · [ ] Notifications: n/a (email by backend) · [ ] API adapter (`identity.requestReset`, `identity.consumeReset`) · [x] Accessibility · [ ] Responsive · [x] Tests written · [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| AUTH_FORGOT_TITLE | Forgot password | Heading (proposed) |
| AUTH_FORGOT_SUBTITLE | Enter your work email to receive a password-reset link. | Subtitle (FRD wording) |
| AUTH_FORGOT_BUTTON | Send Reset Link | Button |
| AUTH_FORGOT_CONFIRMATION | If an account exists for {email}, a reset link is on its way. It expires in 30 minutes. | Result (FRD exact) |
| AUTH_RESET_TITLE | Reset your password | Heading (FRD) |
| AUTH_NEW_PASSWORD_LABEL | New Password | Field |
| AUTH_CONFIRM_PASSWORD_LABEL | Confirm Password | Field |
| AUTH_PASSWORD_MISMATCH_ERROR | Passwords do not match. (proposed) | Validation |
| AUTH_RESET_BUTTON | Update Password | Button |
| AUTH_PASSWORD_UPDATED | Password updated — sign in with your new password. | Sign-in banner (FRD exact) |
| AUTH_RESET_LINK_EXPIRED | This reset link has expired or was already used. Request a new one. (proposed) | Error |
| AUTH_RESET_REQUEST_NEW_LINK | Request a new link | Link (proposed) |
| existing: AUTH_BACK_TO_SIGN_IN, AUTH_WORK_EMAIL_LABEL, AUTH_PASSWORD_LETTER_REQUIRED, AUTH_PASSWORD_NUMBER_REQUIRED, COMMON_VALIDATION_* , ERR_RATE_LIMITED | | |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-009-01 | Component | P0 | none | Submit empty, then "abc" | "This field is required." then "Enter a valid email address."; no request | AC-1 |
| TC-FND-009-02 | API | P0 | Known "priya.shah@fixobese.in", unknown "ghost@fixobese.in" | Submit each (mixed case " Priya.Shah@Fixobese.in ") | Same text "If an account exists for priya.shah@fixobese.in, a reset link is on its way. It expires in 30 minutes."; equal HTTP status; response times within 150 ms of each other | AC-2 |
| TC-FND-009-03 | Component | P0 | Valid token | Enter "Pass1" / "Passw0rd1" and confirm "Passw0rd2" | Policy message for "Pass1"; "Passwords do not match." for mismatch; no request | AC-3 |
| TC-FND-009-04 | E2E | P0 | Account locked after 5 bad attempts | Reset via valid token, then sign in with new password | Returns to sign in with "Password updated — sign in with your new password."; sign-in works (lock cleared) | AC-4 |
| TC-FND-009-05 | API | P0 | Fake clock | Consume token at +29:59, new token at +30:01, used token again | First OK; second `expired`; third `expired` | AC-5 |
| TC-FND-009-06 | API | P1 | Same token | Submit twice concurrently | Exactly one 200 and one `expired` | AC-5 |
| TC-FND-009-07 | API | P1 | Two tokens issued for one account | Use older after newer | Older fails | AC-5 |
| TC-FND-009-08 | API | P1 | Rate limit | 6 requests/hour same email | 6th limited without revealing existence (compare known vs unknown) | AC-7 |
| TC-FND-009-09 | API | P0 | Log/audit spy | Request, complete, fail | Audit entries with UTC ISO time; token and password absent from logs; URL token cleared from address bar | AC-8 |
| TC-FND-009-10 | A11y | P1 | Screen reader | Fill both screens with errors | Labels, alerts, focus order correct | AC-9 |
| TC-FND-009-LBL | Unit | P1 | Catalogue | Keys exist; both screens with keys show no English | Pass | All |

## Implementation notes

Server side done: `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` (password 8-128, letter and number). Pages `/forgot-password` and `/reset-password?token=` still to build; the ERP email links to `/reset-password`, so the route must be exactly that. `RESET_LINK_INVALID` (410) is only known after submit.

Update 2026-12-09: `/forgot-password` and `/reset-password` built. Same confirmation for every address; token read once, removed from the address bar and kept in memory; `RESET_LINK_INVALID` shows the expired message with "Request a new link"; success returns to sign-in with the banner. Password rules from the ERP docs: 8 to 128 characters, letter and number. Tests TC-FND-009-01..05, 08, 09. Open: rate-limit wording check, audit (ERP side).
