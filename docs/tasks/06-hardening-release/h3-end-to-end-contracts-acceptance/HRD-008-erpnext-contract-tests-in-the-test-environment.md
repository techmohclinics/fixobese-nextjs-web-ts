# HRD-008 — ERPNext contract tests in the test environment

| Field | Value |
| ----- | ----- |
| Epic | H3 — End-to-end, contracts, acceptance |
| Portal | All |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | WAITING EXTERNAL |
| Blocked by | OD-1 (endpoint contracts, sandbox fixtures, error envelope, pagination limits including 2500, idempotency, RX numbering, concurrent edit behaviour) |
| Depends on | FND-001, FND-018, adapters of feature epics |
| FRD reference | DEVELOPMENT_PLAN.md section 7 (contract matrix), section 8 (API integration bullet), release gate "ERPNext contract tests pass in test environment" |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — The guide is generated from the OpenAPI files (`openapi/portal`, `openapi/auth`, `openapi/common`); ask the ERP team for them to build contract tests. Still no shared test server. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Run each adapter against the real ERPNext test environment (sandbox data) and verify the contract: success, pagination, filters, errors (401/403/409/429/5xx), idempotency, concurrency, upload and PDF failures. Contract snapshots detect drift. This is the evidence for the release gate.

**Scope**
- In: sandbox fixture set (accounts per role incl. deactivated/wrong-role/locked, clinics, care teams, trainer assignments, patients with/without consults, masters, packages, plans); contract suite per capability from plan section 7 (Identity, Patients/access, Visits, Diet, Clinical, Trainer, Platform); response schema snapshots validated with the zod schemas used in adapters; negative/error matrix; nightly run and pre-release run; report.
- Out: mocks-based adapter unit tests (feature tasks); ERPNext performance testing beyond HRD-004.

**Acceptance criteria**
- AC-1 Given each endpoint used by an adapter, then a contract test verifies URL/method, auth, request schema, response schema (zod), UTC ISO timestamps, and that unknown additional fields do not break parsing.
- AC-2 Given error responses, then each endpoint class is tested for 401 (expired/invalid session), 403 (role or scope), 404, 409 (version conflict / duplicate / in use), 422/400 validation with `fieldErrors`, 423 (locked), 429 with `Retry-After`, 5xx, and timeout; each maps to the FND-001 kind and no backend text reaches the browser.
- AC-3 Given lists, then pagination works for page sizes 20, 100, 500 and 2500 (or the contract's documented maximum, with a decision recorded), `total` is correct, pages beyond the last return an empty page (not an error), sort by "Last updated on" descending is stable, search is case-insensitive on ID and name, and scope is enforced server-side (out-of-scope records never returned).
- AC-4 Given idempotent writes (prescription issue, plan publish, mark), then the same idempotency key submitted twice returns the original result and creates one record; different keys create different records; a lost response after commit is recoverable (HRD-002/FND-017).
- AC-5 Given concurrent edits with an outdated version, then the second write is rejected with 409 and no overwrite.
- AC-6 Given uploads, then 10 MB passes, 10 MB + 1 byte is rejected, wrong type rejected server-side even if the client check is bypassed, interrupted multipart leaves no attachment record; the attachment is only reachable by in-scope users.
- AC-7 Given prescription PDF generation, then failure after the prescription save yields a recoverable state (prescription exists, PDF regenerable, no duplicate RX number); sequential RX numbering has no gaps/duplicates under 20 concurrent issues; file name pattern `RX-YYYY-NNNN.pdf`.
- AC-8 Given audit semantics, then each mutation produces an audit record with user, role, action, record and `YYYY-MM-DDTHH:MM:SS.SSSZ` timestamp; denied writes are audited where supported; notifications are created for the events in plan 5.A.7/5.B.8/5.C.8 and patient events in 13.2.
- AC-9 Given the identity contract (FND-018), then login/OTP/resend/reset/invite/lockout/session-revocation behaviours are verified in the sandbox with a controllable clock or backdated fixtures.
- AC-10 Given drift, then the nightly run fails on schema change and posts a report; a release candidate cannot be tagged with failing contract tests.

**Checklist**
- [ ] Dev · [ ] Labels: n/a · [ ] Authorization (server-enforced scope verified at ERPNext) · [ ] Audit · [ ] Notifications · [ ] API adapter (this task) · [ ] Accessibility: n/a · [ ] Responsive: n/a · [ ] Tests written · [ ] Docs (contract table with owner sign-off)

**UI labels** — none.

**Status transition notes** — WAITING EXTERNAL -> TO DO when ERPNext owner provides the sandbox and the contract matrix; every capability row needs a named ERPNext owner.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-008-01 | API | P0 | Sandbox | Call each adapter list/detail with valid session | Responses parse with zod; timestamps match `YYYY-MM-DDTHH:MM:SS.SSSZ`; extra fields ignored | AC-1 |
| TC-HRD-008-02 | API | P0 | Sandbox, expired session, Dietitian calling prescribe, missing id, duplicate name, validation error, locked, rate-limited, forced 500, delayed 20 s | Call endpoints | 401, 403, 404, 409, 422 with `fieldErrors`, 423, 429 with `Retry-After`, 5xx, timeout map to kinds; no backend text in browser payload | AC-2 |
| TC-HRD-008-03 | API | P0 | 3000 patients in sandbox | Request sizes 20, 100, 500, 2500, 2501; page beyond last | 2500 supported or documented limit; 2501 rejected; beyond-last empty; total correct | AC-3 |
| TC-HRD-008-04 | API | P0 | Sandbox patients "Priya Shah" and "FXO-0012" | Search "PRIYA", "fxo-0012"; sort default | Case-insensitive match; Last updated on desc, stable across pages | AC-3 |
| TC-HRD-008-05 | Authz | P0 | Out-of-scope patients | Search/list as each role | None returned; totals scoped | AC-3 |
| TC-HRD-008-06 | API | P0 | Idempotency key K | POST prescription twice with K; then with K2 | One record for K (same response); second record for K2 | AC-4 |
| TC-HRD-008-07 | API | P0 | Record version 3 | Two updates with version 3 | First ok, second 409; no overwrite | AC-5 |
| TC-HRD-008-08 | API | P0 | Upload files | 10,485,760 B pdf; 10,485,761 B; `.exe` renamed `.pdf`; abort at 50% | Pass; reject; reject; no attachment record | AC-6 |
| TC-HRD-008-09 | API | P0 | PDF service failing once; 20 concurrent issues | Issue prescriptions | Saved once, PDF regenerable; RX numbers sequential no gaps/dups; name `RX-2026-0001.pdf` pattern | AC-7 |
| TC-HRD-008-10 | API | P0 | Mutations list | Perform each; read audit and notifications | Audit fields present with UTC ms timestamp; notifications created | AC-8 |
| TC-HRD-008-11 | API | P0 | Sandbox identity fixtures | Wrong x5 -> lock; reset clears; OTP expiry/resend; invite expiry; revoke session | Behaviours match FND-007..011 ACs | AC-9 |
| TC-HRD-008-12 | Manual | P1 | Schema change in sandbox | Run nightly | Run fails and reports drift; release tag blocked | AC-10 |
| TC-HRD-008-LBL | Unit | P3 | n/a | No UI strings | Pass | All |
