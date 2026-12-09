# FND-018 — Staff identity data contract (ERPNext adapters)

| Field | Value |
| ----- | ----- |
| Epic | A — Platform foundation |
| Portal | All three |
| Type | Spike + Feature |
| Priority | P0 |
| Initial status | WAITING EXTERNAL |
| Blocked by | OD-1 (ERPNext contracts and error envelope), OD-2 (WhatsApp OTP delivery), OD-7 (identity/OTP ownership) |
| Depends on | FND-001 |
| FRD reference | DEVELOPMENT_PLAN.md section 7 "Identity" row, section 4, section 10 |

**Description** — Typed adapters and a documented contract for: sign-in (credential check + role and active status + lockout counter), OTP send/verify/resend (WhatsApp), password reset request/consume, invite lookup/activate, session read/renew/revoke, deactivation/role-change signal, audit of identity events. Today `src/app/api/auth/sign-in/route.ts` calls `ERPNEXT_AUTH_SIGN_IN_METHOD` (default `fixobese.api.auth.sign_in`) and expects a discriminated result (`verification_required` with `challengeId` | `invalid_credentials` with `attemptsLeft` 0-4 | `locked` | `deactivated` | `role_forbidden`); this is an assumed shape, not an agreed one.

**Questions to close (spike output)**
1. Who owns identity: ERPNext users or another identity service (OD-7)? Who stores lockout counters, OTP state and invite/reset tokens?
2. Request/response for each operation, status codes and error envelope; rate limits; idempotency of OTP send/resend.
3. Session model: ERPNext cookie/session, API token per user, or signed JWT issued by the portal; revocation signal and latency; clinic/care-team/trainer assignment claims.
4. WhatsApp: provider, approved template, delivery receipts, fallback channel, failure codes (OD-2).
5. Where audit events for sign-in failures/locks are written (ERPNext or portal) and retention.
6. Behaviour for unknown email (attempts-left, constant response).
7. Password policy enforcement location; password history; reset effects on sessions.
8. Sandbox accounts for each role: active, deactivated, wrong-role, locked, expired invite, expired reset.

**Scope**
- In: contract document table (URL/method/auth/request/response/errors/rate limit/idempotency/audit/sandbox fixtures) written into the PR description when received; adapters `identity.signIn`, `identity.otpVerify`, `identity.otpResend`, `identity.requestReset`, `identity.consumeReset`, `identity.getInvite`, `identity.activateInvite`, `identity.getSession`, `identity.revokeSession`, `identity.logout`; zod schemas; mapping to FND-001 error kinds; stub implementation (in-memory fixtures) used by FND-007..FND-011 until the contract arrives; contract tests (HRD-008).
- Out: building identity in ERPNext.

**Acceptance criteria**
- AC-1 Given the agreed contract, then each adapter validates request and response with zod and returns domain results (not transport documents); unknown fields are ignored, unknown statuses fail closed.
- AC-2 Given the stub mode (env flag, never in production), then all sign-in/OTP/reset/invite scenarios (success, wrong password N attempts left, locked, deactivated, wrong role, expired OTP, resend, expired reset, used invite) are reproducible with fixed clock and OTP `123456`.
- AC-3 Given a production build, then the stub cannot be enabled (build or startup fails if the flag is set with `NEXT_PUBLIC_ENV=production`).
- AC-4 Given provider errors (401/403/409/429/5xx/network) from identity endpoints, then they normalise to FND-001 kinds and never expose backend text; `locked` includes `lockedUntil` (UTC ISO) when provided.
- AC-5 Given the contract questions above, then each has a recorded answer (or an explicit assumption approved by the product owner) before the task moves to TO DO.
- AC-6 Given audit requirements (OD-1), then the adapter either triggers backend audit or calls the FND-015 helper for portal-owned events, matching the agreed owner.

**Checklist**
- [ ] Dev (after contract) · [ ] Labels: n/a (no UI) · [ ] Authorization (role claim from backend only) · [ ] Audit · [ ] Notifications: OTP delivery (WhatsApp) per OD-2 · [ ] API adapter (this task) · [ ] Accessibility: n/a · [ ] Responsive: n/a · [ ] Tests written (contract + stub) · [ ] Docs (contract table)

**UI labels** — none (adapter layer). Error text uses FND-001 keys.

**Status transition notes** — Moves WAITING EXTERNAL -> TO DO only when OD-1, OD-2 and OD-7 each have a written answer.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-018-01 | API | P0 | Sandbox active Dietitian account | `identity.signIn` valid credentials | `verification_required` with challenge; role Dietitian | AC-1 |
| TC-FND-018-02 | API | P0 | Sandbox responses with extra field and unknown status "weird" | Parse | Extra ignored; "weird" fails closed as kind `server` | AC-1 |
| TC-FND-018-03 | Unit | P0 | Stub mode, fixed clock | Run scenario script: wrong x4 (attemptsLeft 4..1), 5th locked, reset clears, OTP 123456 ok | Matches AC-2 table | AC-2 |
| TC-FND-018-04 | Unit | P0 | `NEXT_PUBLIC_ENV=production` + stub flag | Start | Fails to start | AC-3 |
| TC-FND-018-05 | API | P1 | Sandbox returns 429, 503, timeout | Call each adapter | Normalised kinds; no backend text | AC-4 |
| TC-FND-018-06 | API | P1 | Locked sandbox account | Sign in | `locked` with `lockedUntil` ISO UTC (if contract supplies) | AC-4 |
| TC-FND-018-07 | Manual | P0 | Contract workshop | Review the 8 questions with ERPNext owner | Each has recorded answer/assumption | AC-5 |
| TC-FND-018-08 | API | P1 | Audit sink | Failed sign-in through adapter | One audit event by the agreed owner | AC-6 |
| TC-FND-018-LBL | Unit | P3 | n/a | Confirm task adds no user-visible strings | No new keys | All |

## Implementation notes

Deferred by product decision: staff identity work is skipped for now. Status stays WAITING EXTERNAL (OD-1, OD-2, OD-7 unanswered). Related: FND-002 actor propagation exists but is not to be built upon.
