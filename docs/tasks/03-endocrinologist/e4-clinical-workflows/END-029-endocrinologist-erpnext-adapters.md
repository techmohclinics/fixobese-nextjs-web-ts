# END-029 — Endocrinologist ERPNext adapters

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (endpoint contracts and error envelope); OD-9; OD-11 |
| Depends on | FND-001 (API client), FND-004, SHR-011 |
| FRD reference | DEVELOPMENT_PLAN 7 (Clinical row), 3.6, 8 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Adapters can now be written for: patients, overview, medicines, prescriptions, assessment, records, scheduling, masters (medications, dosage forms, dosages, durations, lab tests) and trainer assignment. Still no endpoint (gate the action as unavailable): wellbeing flags, referrals, packages, body-fat/muscle readings, health data. Masters edits need `id` plus `modified` exactly as listed (409 `CONFLICT` when stale). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Prescribing adapters built: `src/lib/prescribing/erp-issue.ts` (input schema with the 30-row and 5-change-type limits, ERP body, trimmed result, `mapIssueFields` for the `lines.<i>.<field>` and `rows.<i>.<field>` keys, upload ticket schema) and routes `POST /api/patients/<id>/prescriptions/issue` (needs the browser's Idempotency-Key, patient from the path only, prescriber and clinic never accepted, 422 with `details.fields`, `OUT_OF_SCOPE` as 404, `FORBIDDEN` as `not_a_doctor`, key reuse and in-progress as 409, a malformed ERP result as 503) and `POST /api/patients/<id>/prescriptions/attachment` (upload link, exact PUT headers, ticket). Tests TC-END-029-01, 02, 03 (8 tests); the SHR-012 write-route scan now lists these two POST routes. The PDF read already exists from SHR-008. **Not done:** masters adapters (five masters, the `id` plus `modified` edit rules; they come with the master screens), flags, referrals, readings and package endpoints (the ERP has none; gate as unavailable), the AbortSignal/timeout and status-by-key flow (END-019 AC-11, needs the screen), the contract tests for 429, 5xx and timeout, the page-size 2500 check, and the `ENDO_*` label map for the screen (the screen shows the ERP's own rule messages for field errors).

**Description** — Typed adapters (DTOs, runtime parsing, error-code mapping, cancellation/timeouts, idempotency) for every Endocrinologist capability, written against a contract placeholder until ERPNext publishes endpoints. Actions whose endpoint is unavailable are gated: the UI shows the action as unavailable instead of faking success.

**Scope** — In: adapters for masters (list/get/create/update/archive/delete for 5 masters, slot read), prescriptions (current course, issue with idempotency, status by key, retry PDF, RX PDF fetch, attachment upload), flags (list, action), referrals (list, save with version), readings (create), package (list active for clinic, assign), activity (patient activity read), clinic-scoped patient list (via SHR-011), consultations passthrough, notifications feed. Out: UI.

**Acceptance criteria**
- AC-1 Given each operation, Then a typed request/response model, a runtime parser at the trust boundary and a normalised error (validation, forbidden, not-found, conflict, locked, expired, rate-limited, network, server) exist; raw backend messages are never surfaced.
- AC-2 Given server error codes, Then a code -> label key map exists (for example MASTER_DUPLICATE -> ENDO_MASTER_DUPLICATE_ERROR, MASTER_IN_USE -> ENDO_MASTER_IN_USE_ERROR, RX_STALE_COURSE -> ENDO_PRESCRIBE_STALE_ERROR, RX_INACTIVE_MEDICINE -> ENDO_PRESCRIBE_INACTIVE_MEDICINE_ERROR, FLAG_ALREADY_ACTIONED -> ENDO_FLAGS_ALREADY_ACTIONED_ERROR, REFERRAL_STALE -> ENDO_REFERRALS_STALE_ERROR, OASIS_FIELD_TAKEN -> ENDO_LABTESTS_OASIS_TAKEN_ERROR); unknown codes map to the generic ERR_* key.
- AC-3 Given mutations (issue prescription, assign package, save referral, record reading, action flag, master saves), Then each sends an idempotency key and is never retried automatically unless idempotent; reads are retried at most as FND-001 defines.
- AC-4 Given a request in flight when the user navigates away or the session expires, Then it is cancelled via AbortSignal and no state update occurs; timeouts follow FND-001; a timeout after commit is resolved by the status-by-key call (END-019 AC-11).
- AC-5 Given list endpoints, Then pagination supports page sizes 20/100/500/2500, server-side search by ID/name and sort 'Last updated' descending; behaviour for 2500 is verified against the sandbox (OD-1).
- AC-6 Given the contract is not yet published, Then each adapter has a stub implementation behind a feature flag and a gate state ('This action isn't available yet.') that disables the action with an explanation; production builds fail the release check if a stub is enabled.
- AC-7 Given logging, Then no request or response body containing clinical data, notes, attachment content, tokens or OTPs is logged (redaction test).
- AC-8 Given sandbox fixtures, Then contract tests run in CI for success, 401, 403, 404, 409, 422, 429, 5xx, malformed payload (parser failure) and timeout for each operation family.
- AC-9 Given authorization, Then every adapter call passes only the session; the actor is derived server-side; scope parameters (clinic) are not trusted from the client.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit (verified in contract tests)  [ ] Notifications (n/a)  [ ] API adapter (this task)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs (endpoint matrix to fill in once contracts arrive: URL, method, auth, schema, pagination, errors, rate limit, idempotency, audit, notifications)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_ERR_ACTION_UNAVAILABLE | This action isn't available yet. | Gated action (proposed) |
| ENDO_ERR_ACTION_UNAVAILABLE_HELPER | It will be enabled once the clinic system connection is ready. | Gated explanation (proposed) |
| existing | ERR_* generic network/server/forbidden/not-found/conflict/timeout (FND-001/FND-004) and the ENDO_* error keys named in AC-2 | Mapping targets |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-029-01 | API | P0 | Sandbox fixtures | Call each operation with valid data | Parsed DTO; unknown fields ignored; missing required field -> parser error | AC-1 |
| TC-END-029-02 | Unit | P0 | Error map | Feed each documented code and an unknown code | Mapped label keys; unknown -> generic | AC-2 |
| TC-END-029-03 | API | P0 | Network drop after send | Issue prescription twice with same key | One prescription; same RX returned | AC-3 |
| TC-END-029-04 | Unit | P1 | AbortController | Navigate during call | Request aborted; no state update; timeout error mapped | AC-4 |
| TC-END-029-05 | API | P1 | 3,000 medications fixture | Page size 2500, search 'sema', sort | Correct page, filter and order | AC-5 |
| TC-END-029-06 | Component | P1 | Stub flag on | Open Assign Package | Action disabled with 'This action isn't available yet.'; no fake success | AC-6 |
| TC-END-029-07 | Unit | P1 | Release check | Build with stub flag in production mode | Check fails | AC-6 |
| TC-END-029-08 | Unit | P0 | Logger spy | Issue with note 'Confidential', token | Nothing sensitive in logs | AC-7 |
| TC-END-029-09 | API | P0 | Each family | 401, 403, 404, 409, 422, 429, 5xx, malformed, timeout | Normalised errors and messages | AC-8 |
| TC-END-029-10 | Authz | P0 | Spoofed clinic param | Request patients for Clinic B | Server ignores/denies | AC-9 |
| TC-END-029-LBL | Component | P1 | Labels | Label check | Pass | all |

## Completed (2026-12-23)

Checked against the code: every Endocrinologist adapter named in the scope now exists as a route with a zod schema, an idempotency key for writes and the same error mapping.

- Prescribing: issue, attachment upload ticket, PDF (`src/lib/prescribing`, `/api/patients/<id>/prescriptions/*`).
- Masters: medications, dosage forms, dosages, durations, lab tests, medicine slots, medication settings, packages (`src/lib/masters`, `/api/masters/*`; edits send `id` plus `modified`, a stale one is a 409).
- Wellbeing flags (`/api/wellbeing-flags`, `/action`), referrals (GET with search, POST save), readings (`/api/patients/<id>/readings`), packages (assign, trial, end date), consultations (list, join, attended), notifications, activity, health data.
- AC-1, AC-3, AC-9: met (parsing, idempotency, scope never from the browser).
- AC-4: reads abort on unmount; a timeout after an issue is resolved by sending the same Idempotency-Key again, which returns the same prescription (the ERP has no separate status-by-key call).
- AC-5: list paging and search are in the patient and masters routes; the 2500 check against the real ERP is still to do.
- AC-7: redaction in `src/lib/security/redact.ts`, no clinical text in logs.
- **AC-2 and AC-6 changed:** the ERP answers prescription problems as field messages, not codes such as `RX_STALE_COURSE`; they are shown on the row, and the stale case is handled in END-017 AC-10. The "stub behind a flag" gate is not needed any more because the endpoints exist.
- AC-8: route tests cover 401, 403, 404, 409, 422, malformed answers and the idempotency cases; 429, 5xx and timeouts are covered once, in the shared client tests.

Still open: the run against the real dev ERP (2500 page size, 429).

