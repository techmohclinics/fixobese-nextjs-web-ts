# FND-001 — Typed API client, error envelope and ERPNext adapter layer

| Field | Value |
| ----- | ----- |
| Epic | A — Platform foundation |
| Portal | All |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none for the client/normaliser; endpoint DTOs wait on OD-1 (use contract placeholder + fixtures) |
| Depends on | FND-002, FND-003 |
| FRD reference | DEVELOPMENT_PLAN.md section 3.6, section 7 |

**Description** — Build on `src/lib/api/client.ts` (browser, same-origin) and `src/lib/erpnext/client.ts` (server-only) to give every feature one way to call the backend: typed DTOs, runtime parsing with zod at the trust boundary, normalised error kinds, cancellation and timeouts, and retry only for idempotent requests. UI domain models are separate from ERPNext transport documents; each capability gets an adapter module that maps transport -> domain. Raw backend messages are never shown (README rule 6).

Already implemented: same-origin path guard, `ApiEnvelope`/`ApiClientError`, params and JSON/FormData body handling, `AbortError` passthrough, `erpNextRequest` with token header and `getERPNextResource`/`callERPNextMethod` helpers, `useApiRequest` with last-request-wins loading state.
Remaining: everything in the acceptance criteria below. Known defects to fix: `client.ts` returns hard-coded English messages ("The service could not be reached.", "The request could not be completed."); `ERPNextError.message` carries raw ERPNext response text; no timeout on either fetch; `useApiRequest` success state sets `isLoading: true` before the `finally` recomputes it.

**Scope**
- In: error kind taxonomy and normaliser (server and browser); `parseResponse(schema)` helper; per-request timeout and caller `AbortSignal` merge; retry policy; adapter folder convention `src/lib/adapters/<capability>/{dto.ts,schema.ts,mapper.ts,index.ts}`; mapping error kind -> label key; contract placeholder fixtures; paginated list helper (`page`, `pageSize` in 20/100/500/2500, `total`); request id header for correlation; unit tests.
- Out: concrete capability adapters (owned by portal tasks); idempotency-key generation and double-submit UI (FND-017); identity adapters (FND-018); session cookie handling (FND-002, FND-011).

**Acceptance criteria**
- AC-1 Given any API route or adapter call, when the backend returns an error, then the caller receives an `AppError` with `kind` in {validation, unauthenticated, forbidden, not_found, conflict, locked, expired, rate_limited, network, timeout, server, unknown}, a stable `code`, optional `fieldErrors`, optional `retryAfterSeconds`, and never the raw backend message.
- AC-2 Given HTTP status mapping, then 400/422 -> validation, 401 -> unauthenticated, 403 -> forbidden, 404 -> not_found, 409 -> conflict, 423 -> locked, 410 -> expired, 429 -> rate_limited (reads `Retry-After`), 5xx -> server, fetch rejection -> network, timeout -> timeout; ERPNext `exc_type`/`_server_messages` are parsed server-side only to choose the kind and are dropped before reaching the browser.
- AC-3 Given a successful response, when the body does not match the zod schema supplied by the adapter, then the call fails with kind `server` and code `invalid_response`, and the invalid payload is not logged.
- AC-4 Given a request with `timeoutMs` (default 15000 for reads and writes, 60000 for upload) or a caller `AbortSignal`, when either fires, then the request is aborted, the kind is `timeout` (or an `AbortError` that callers can ignore for caller cancellation) and `useApiRequest` does not update state for an aborted/stale request.
- AC-5 Given retry policy, then only GET/HEAD and requests flagged `idempotent: true` retry (max 2 retries, exponential back-off 300 ms / 900 ms, only on network, timeout, 502, 503, 504); POST without an idempotency key never retries; 4xx never retries; 429 retries only if `Retry-After` <= 5 s and the call is idempotent.
- AC-6 Given the error kind, when the UI needs text, then `errorToLabelKey(error)` returns one of the `ERR_*` keys in the table below (field-level validation uses the adapter's own keys).
- AC-7 Given a paginated list call with `pageSize` not in {20, 100, 500, 2500}, then the helper rejects it before sending (unit-testable) and a response whose `total` is missing fails parsing.
- AC-8 Given the sign-in route today, when `erpNextRequest` throws, then the response carries a normalised code and no ERPNext text (regression for `apiFailure("unavailable", 503)` behaviour).
- AC-9 Given any request, then headers include `X-Request-Id` (uuid) and the same id is attached to server log lines; logs never include request/response bodies, `Authorization` or cookies.

**Checklist**
- [ ] Dev: `AppError` class + `normalizeError()` (shared) · [ ] timeout/abort wrapper · [ ] retry wrapper · [ ] zod `parse` helper · [ ] paginated helper · [ ] adapter folder convention + README note in code comment · [ ] fix `useApiRequest` success loading flag
- [ ] Labels: ERR_* keys added to `uiLabels.ts` and `ui-labels-en.json`; hard-coded strings in `client.ts` removed
- [ ] Authorization: n/a for the client (no scope decisions here); confirm 401/403 normalisation feeds FND-011/FND-012
- [ ] Audit: n/a (adapter does not audit); correlation id supports audit linking in FND-015
- [ ] Notifications: n/a
- [ ] API adapter: this task is the adapter foundation; fixtures for 400/401/403/404/409/423/429/5xx/network/timeout
- [ ] Accessibility: n/a (non-visual); error text consumers must use `role="alert"` (FND-004)
- [ ] Responsive: n/a
- [ ] Tests written: unit tests per AC (FND-019 runner)
- [ ] Docs: error taxonomy table and adapter how-to in code comments/PR description (no new .md unless asked)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ERR_VALIDATION | Please check the information and try again. | Generic validation failure (replaces `VALIDATION_FORM_INVALID`) |
| ERR_UNAUTHENTICATED | Please sign in to continue. (proposed) | 401 outside sign-in |
| ERR_FORBIDDEN | You don't have access to this. (proposed) | 403 |
| ERR_NOT_FOUND | We couldn't find what you were looking for. (proposed) | 404 and out-of-scope reads |
| ERR_CONFLICT | This record was changed by someone else. Reload to see the latest version. (proposed) | 409 |
| ERR_LOCKED | This account is locked. (proposed) | 423 outside sign-in |
| ERR_EXPIRED | This link or code has expired. (proposed) | 410 |
| ERR_RATE_LIMITED | Too many requests. Please wait a moment and try again. (proposed) | 429 |
| ERR_NETWORK | We can't reach the server. Check your connection and try again. (proposed) | fetch failure |
| ERR_TIMEOUT | This is taking longer than expected. Please try again. (proposed) | timeout |
| ERR_SERVER | Something went wrong on our side. Please try again. (proposed) | 5xx, invalid_response |
| ERR_UNKNOWN | We could not complete that. Please try again. | fallback |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-001-01 | Unit | P0 | Mock fetch | Call adapter; mock 200 with schema-valid body | Returns typed domain object; no error | AC-3 |
| TC-FND-001-02 | Unit | P0 | Table of statuses | For 400,401,403,404,409,410,422,423,429,500,502,503 mock response | `kind` = validation, unauthenticated, forbidden, not_found, conflict, expired, validation, locked, rate_limited, server, server, server | AC-1, AC-2 |
| TC-FND-001-03 | Unit | P0 | ERPNext 500 body `{"exc":"Traceback ... password=abc"}` | Call; inspect `AppError` and serialised JSON | No `exc`, no "Traceback", no "password" in message/details | AC-1, AC-2, AC-9 |
| TC-FND-001-04 | Unit | P0 | 200 with `{"status":"verification_required"}` missing `challengeId` | Parse with sign-in schema | kind `server`, code `invalid_response`; payload not in logs | AC-3 |
| TC-FND-001-05 | Unit | P1 | Fake timers | Mock fetch never resolving; `timeoutMs: 15000`; advance 15001 ms | Rejects kind `timeout`; abort called once | AC-4 |
| TC-FND-001-06 | Unit | P1 | Hook test | Start request A, then B; resolve A last | `useApiRequest` state reflects B only; `isLoading` false after both settle; success state not stuck loading | AC-4 |
| TC-FND-001-07 | Unit | P0 | Fake timers | GET returns 503, 503, 200 | 3 calls total, delays 300 ms and 900 ms, success returned | AC-5 |
| TC-FND-001-08 | Unit | P0 | POST without idempotency key | Mock network failure | Exactly 1 call, kind `network`, no retry | AC-5 |
| TC-FND-001-09 | Unit | P1 | POST with `idempotent:true` and key; 429 `Retry-After: 2` | Call | Retried once after 2 s; with `Retry-After: 30` not retried, `retryAfterSeconds` = 30 | AC-5 |
| TC-FND-001-10 | Unit | P1 | List helper | Request `pageSize: 50` and `pageSize: 2500` | 50 rejected before network; 2500 accepted | AC-7 |
| TC-FND-001-11 | API | P1 | Sign-in route with ERPNext mock returning 500 text | POST `/api/auth/sign-in` | JSON `{success:false,error:{code:"unavailable"}}` status 503, no ERPNext text | AC-8 |
| TC-FND-001-12 | Unit | P1 | Spy on logger | Make failing call with Authorization header and body `{"password":"Passw0rd1"}` | Log line has request id, status, kind; no body, header or cookie values | AC-9 |
| TC-FND-001-13 | Unit | P2 | Table of kinds | `errorToLabelKey` for each kind | Returns matching ERR_* key; unknown -> ERR_UNKNOWN | AC-6 |
| TC-FND-001-LBL | Unit | P1 | Catalogue | Every key in the table exists in `uiLabels.ts` and `ui-labels-en.json`; no English literals remain in `src/lib/api/client.ts` | Check passes; deleting `ERR_NETWORK` fails the label check | All |

## Implementation notes

Status: READY FOR REVIEW (branch `feature/platform-foundation`). Client, normaliser, retry, parsing and pagination are complete. Endpoint DTOs for specific capabilities are not part of this task (they wait on OD-1).

- `src/lib/errors/app-error.ts`: `AppError` (kind, stable code, `fieldErrors`, `retryAfterSeconds`, `requestId`, `details`), `kindFromStatus`, `statusFromKind`, `errorToLabelKey`. `message` is the code, never backend text. `ApiClientError` is now an alias of `AppError` (sign-in form unchanged).
- `src/lib/api/client.ts` (browser): per-request timeout (15 s, 60 s for uploads), caller `AbortSignal` merge (caller abort stays an `AbortError`, deadline becomes kind `timeout`), `X-Request-Id`, optional `schema` (zod) with `invalid_response` on mismatch, `Retry-After` parsing. English literals removed.
- `src/lib/api/retry.ts`: GET/HEAD or `idempotent: true` only, 2 retries at 300/900 ms, on network/timeout/502/503/504, or 429 with `Retry-After` <= 5 s (waits that long); 4xx never.
- `src/lib/erpnext/client.ts` (server): same timeout/retry/request-id; `classifyERPNextFailure` reads `exc_type` only to pick a kind (Frappe 417 -> validation) and drops all text; redacted `safeLog` line (request id, method, path without query, status, kind) with no body/headers/cookies; optional `schema`. `ERPNextError` removed (nothing used it).
- `src/lib/api/parse.ts` (`parseResponse`), `src/lib/api/pagination.ts` (page sizes 20/100/500/2500, mandatory `total`), `apiError()` in `response.ts`, adapter folder convention in `src/lib/adapters/index.ts`.
- `useApiRequest`: fixed success state (`isLoading` was stuck true until `finally`), aborts no longer set error state, non-Error throws become `AppError`.
- Labels added: `ERR_UNAUTHENTICATED/FORBIDDEN/NOT_FOUND/CONFLICT/LOCKED/EXPIRED/RATE_LIMITED/TIMEOUT/UNKNOWN`; `ERR_NETWORK` text aligned to the spec. The task table marks several as "(proposed)" - UX/BA should confirm wording.
- Sign-in route still answers `unavailable`/503 for any ERPNext failure (AC-8 regression covered by a test).
- Not done / for later: contract placeholder fixtures per capability (added with each adapter task); `retryAfterSeconds` is read from the `Retry-After` header only.
- Tests: `src/lib/__tests__/api-platform.test.tsx` (TC-FND-001-01..13, LBL). Verified locally: typecheck, lint (0 errors), build, labels:check, 73 tests pass.
