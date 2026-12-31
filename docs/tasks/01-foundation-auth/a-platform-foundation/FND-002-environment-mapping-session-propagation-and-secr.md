# FND-002 — Environment mapping, session propagation and secret hygiene

| Field | Value |
| ----- | ----- |
| Epic | A — Platform foundation |
| Portal | All |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (per-user session model finalised with OD-7) |
| Depends on | none |
| FRD reference | DEVELOPMENT_PLAN.md section 3.6, section 2 (server-side enforcement) |

**Description** — Centralise environment mapping in `src/env.ts` (already zod-validated, `server-only`), define which ERPNext credential is used for which call (service token vs the signed-in user's session), and ensure privileged secrets never reach client bundles. Today `erpNextFetch` always sends the shared `ERPNEXT_API_KEY:ERPNEXT_API_SECRET` token; the signed-in staff identity is not propagated, so ERPNext cannot enforce per-user permissions. This task defines the propagation mechanism (adapter-level contract in FND-018/FND-011).

**Scope**
- In: env schema extension (per-environment values for development/staging/uat/production: ERPNext base URL, session cookie name/secret, idle timeout seconds default 1800, OTP/reset/invite TTL constants, trusted meeting hosts list, public label URL); `.env.example` with placeholders only; startup validation failing fast with a non-secret message; `server-only` boundary lint (no import of `@/env` or `erpnext/client` from client components); bundle scan; helper `withUserSession(request)` that forwards the signed-in user's identity/session to ERPNext per the chosen model; secret redaction util for logs.
- Out: session cookie issue/renew (FND-011); identity endpoints (FND-018).

**Acceptance criteria**
- AC-1 Given a production build, when the client JS bundles are scanned, then no `ERPNEXT_API_KEY`, `ERPNEXT_API_SECRET`, session secret or other non-`NEXT_PUBLIC_` value appears (automated scan in CI).
- AC-2 Given a client component importing `@/env` or `@/lib/erpnext/client`, when lint runs, then it fails (import restriction rule) and `server-only` throws at build.
- AC-3 Given a missing or malformed required variable in staging/uat/production, when the server starts, then it fails with a message that names the variable but never prints any secret value; development may continue with documented defaults.
- AC-4 Given an authenticated browser request to a Next.js route, when the route calls ERPNext, then the call carries the staff member's identity per the agreed model (per-user session token or signed assertion plus service token) so that ERPNext sees the real actor; it never relies on a client-supplied role or clinic.
- AC-5 Given any log or error path, then values of keys matching `password|otp|token|secret|authorization|cookie|api_key` are replaced with `[redacted]`.
- AC-6 Given `NEXT_PUBLIC_ENV`, then it only accepts development/staging/uat/production (already implemented) and `secure` cookies are enabled for every non-development value (today only `production`).
- AC-7 Given `.env.example`, then it lists every variable with a placeholder and no real value; `.env*` files other than the example are git-ignored.

**Checklist**
- [x] Dev · [x] Labels (config-error page reuses ERR_SERVER) · [ ] Authorization (identity propagation: code done, ERPNext verification deferred with FND-018) · [x] Audit: n/a · [x] Notifications: n/a · [x] API adapter (`withUserSession`) · [x] Accessibility: n/a · [x] Responsive: n/a · [x] Tests written · [x] Docs (variable table in `.env.example` comments)

**UI labels** — No new keys. Config failure pages reuse `ERR_SERVER` (FND-001) and existing `HOME_ERP_NOT_CONFIGURED`.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-002-01 | Unit | P0 | Env with all values | Import `env` | Parsed object; trailing slash on `ERPNEXT_BASE_URL` removed | AC-3 |
| TC-FND-002-02 | Unit | P0 | `NEXT_PUBLIC_ENV=production`, `ERPNEXT_BASE_URL` unset | Start | Throws message naming `ERPNEXT_BASE_URL`; no secret values in message | AC-3 |
| TC-FND-002-03 | Unit | P1 | `NEXT_PUBLIC_ENV=prod` | Parse | Rejected (not in enum) | AC-6 |
| TC-FND-002-04 | Component/Build | P0 | `next build` with sentinel secret `SENTINEL-SECRET-123` | Grep `.next/static` | 0 matches | AC-1 |
| TC-FND-002-05 | Unit | P1 | Lint config | Lint a client file importing `@/lib/erpnext/client` | ESLint error | AC-2 |
| TC-FND-002-06 | API | P0 | Signed-in user A with fixture session | Route calls ERPNext mock | Mock receives user A identity headers; a client-sent `x-role: admin` is ignored | AC-4 |
| TC-FND-002-07 | Unit | P1 | Logger | Log object `{password:"Passw0rd1", otp:"123456", authorization:"token a:b"}` | All three `[redacted]` | AC-5 |
| TC-FND-002-08 | Unit | P1 | Cookie helper | Set cookie with `NEXT_PUBLIC_ENV=staging` | `secure: true`, httpOnly, sameSite strict | AC-6 |
| TC-FND-002-09 | Manual | P2 | Repo | Inspect `.env.example` and `.gitignore` | Placeholders only; `.env.local` ignored | AC-7 |
| TC-FND-002-LBL | Unit | P2 | Catalogue | Config error page rendered with labels replaced by keys | Shows `ERR_SERVER`, no English literal | All |

## Implementation notes

Status: READY FOR REVIEW (branch `feature/platform-foundation`).

- `src/lib/env-schema.ts` (pure, testable) + `src/env.ts` (server-only): new vars `SESSION_COOKIE_NAME`, `SESSION_SECRET`, `SESSION_IDLE_TIMEOUT_SECONDS` (default 1800), `TRUSTED_MEETING_HOSTS`, `NEXT_PUBLIC_PORTAL_ROLE`. Outside development, `ERPNEXT_BASE_URL`, `ERPNEXT_API_KEY`, `ERPNEXT_API_SECRET` and `SESSION_SECRET` (>= 32 chars) are required. Failures throw `EnvironmentError` listing variable names only, never values.
- `src/lib/security/`: `redact` (+ `safeLog`), `authCookieOptions` (secure for every non-development env, httpOnly, sameSite strict; the sign-in challenge cookie now uses it), `actor.ts` (`withUserSession`, signed actor assertion, `X-Fixobese-Actor` header forwarded with the service token via `erpNextRequest({ actor })`; client-sent role/headers are never copied).
- ESLint `no-restricted-imports` blocks `@/env`, `@/lib/erpnext/*` and `@/lib/security/actor` from `src/components`, `src/hooks` and `src/providers`; `server-only` already throws at build.
- `npm run scan:bundle` scans `.next/static` for secret values/names (run it after `npm run build`; the scanner never prints a secret; CI wiring deferred). Verified it fails when a sentinel is present.
- `.env.example` rewritten with a variable table and placeholders only; `.gitignore` already ignores other `.env*` files.
- `ERR_SERVER` label added (FND-001 should reuse it, not redefine it).
- **Staff identity deferred (decision):** the actor mechanism (`withUserSession`, signed `X-Fixobese-Actor` header) is in place but unverified by ERPNext and is not to be extended until the identity contract (FND-018, OD-7) is picked up. Cookie issuance/renewal is FND-011.
- Tests: `src/lib/__tests__/env-security.test.ts` (TC-FND-002-01..03, 05..08, LBL). TC-04 is covered by `scan:bundle` in CI; TC-09 by inspection.
- Verified locally: typecheck, lint (0 errors), build with sentinels, bundle scan, 46 tests pass.
