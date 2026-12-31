# SHR-011 — Shared patient data adapters and read models (ERPNext)

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (server/BFF layer used by all three portals) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (ERPNext endpoint contracts and error envelope). Also OD-7 (identity ownership) for how the session identity maps to practitioner/clinic scope |
| Depends on | FND-001, FND-004 (API client, error mapping labels) |
| FRD reference | DEVELOPMENT_PLAN §2 (authorization rules), §3.6, §7 (Patients/access, Visits, Clinical rows), §13; Endo §2.4, §3, §4, §5, §11; Dietitian §2.4, §4, §5, §6, §12 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — The guide now documents what the shared surfaces need: `portal.patient.patients/overview/clinics/create/set_active/app_account/accepted_consent/send_app_link`, `portal.assessment.*`, `portal.records.*` and `files.*`, `portal.scheduling.*`, `portal.medicines.*`, `portal.prescriptions.*`, `portal.activity.trainer*`. Build the ERP adapter against these. Scope is decided by the server (`OUT_OF_SCOPE` 403, same answer for unknown ids); overview cards a role may not see come back `null`, so render only non-null cards. Not available yet, keep on the fixture adapter and show an empty state: patient `flag` (always null), series/trial, packages, health data, comments and activity panel, wellbeing logs. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-14)** — First slice built against the ERP: `src/lib/patient/erp-patients.ts` (zod schema, mapper to UI model, query schema with the 20/100/500/2500 page sizes) and `GET /api/patients` (through `staffCall`; scope parameters from the browser are dropped; `no-store`; a contract mismatch answers 503 with no data). Tests TC-SHR-011-02, 04, 06, 07. Overview header added (`GET /api/patients/<id>`, same 404 for out-of-scope and missing). Still to do: overview cards, the fixture adapter and port interface (AC-1, AC-13), idempotency helpers for mutations, PDF streaming, and the contract-question list. SHR-001 can now start on the list route.

**Description.** The typed adapter layer between the shared surfaces (SHR-001..SHR-010) and ERPNext. The UI depends on a `PatientSurfaceApi` port (TypeScript interface) with two implementations: a deterministic fixture adapter (available immediately, used for UI development and tests) and the ERPNext adapter (built when OD-1 is resolved). Scope (role, clinic, care team, trainer assignment, active status) is enforced on the server for every call; the browser never supplies it. Responses are parsed with zod at the trust boundary and mapped into UI domain models that are independent of ERPNext documents.

**Scope**
- In: port definition; zod DTO schemas and mappers; fixture adapter with synthetic scenarios; ERPNext adapter skeleton with endpoint placeholders; role-scoped query builders; pagination/sort/filter/search; error normalization; cancellation/timeouts/retry policy; idempotency keys for mutations; authorized PDF streaming; contract-question list for the ERPNext owner; permission-enforcement tests.
- Out: Prescribe/issue, referrals, flags, masters, diet, trainer-plan endpoints (END/DIE/TRN tasks), identity/OTP (FND), ERPNext-side implementation.

**Port surface (read)**: `listPatients`, `getPendingCount`, `getPatientHeader`, `getCareTeam`, `getUpcomingVisits`, `getOasisSummary`, `getOasisHistory`, `getLabValues`, `getBodyCompositionReadings`, `getAdherence30d`, `getRecentWellbeing`, `getRecords`, `getComments`, `getActivity`, `getPrescriptions`, `getPrescriptionPdf`, `getMedicineCourse`, `getMedicationSettings`, `getMedicineSlots`, `listConsultations`.
**Port surface (write, the only mutations of the shared surfaces)**: `createComment`, `markAttended`, `recordJoin`. Any other write belongs to a portal-specific task.

**Acceptance criteria**
- AC-1 Given the port, Then both adapters implement the same TypeScript interface and the shared components import only the interface; swapping the adapter requires no component change (verified by a contract test that runs the same suite against both).
- AC-2 Given any ERPNext response, Then it is parsed by a strict zod schema; unknown fields are stripped, missing required fields raise a typed `ContractError`; the UI shows the generic ERR message and the log contains the schema path and endpoint name only, never field values.
- AC-3 Given a request from a signed-in user, Then the server derives scope from the session (Endocrinologist: patients of assigned clinics; Dietitian: patients with the dietitian in the care team; Trainer: patients assigned to the trainer at authorized clinics); the browser cannot pass `clinic`, `careTeam`, `role`, `practitioner` or `userId` parameters that influence scope (such params are ignored or rejected with 400).
- AC-4 Given `listPatients`, Then it supports: search (case-insensitive on ID or name), single filter (`all`, `onboardingPending`, `onboardingComplete`, `active`, `inactive`, `flagged`), sort (default 'Last updated on' descending), page and pageSize in {20, 100, 500, 2500} (other sizes -> 400) and returns `{rows, total}` where total is the scoped total after search and filter.
- AC-5 Given `getPendingCount`, Then it returns the count of scoped patients whose onboarding is not complete, independent of the current filter and page.
- AC-6 Given a request for a patient outside scope or a non-existent patient (any section, any method, including PDF and mutations), Then the adapter returns the same normalized `NOT_FOUND` error (403 and 404 from ERPNext are both mapped to it) so the UI cannot distinguish the two.
- AC-7 Given errors, Then they are normalized to: validation (422), unauthorized (401 -> session flow of FND), forbidden/not-found (403/404), conflict (409), rate-limited (429), server (5xx), network, timeout, aborted; each maps to an existing ERR_* label key (FND-001/FND-004); raw backend messages are never displayed.
- AC-8 Given GET requests, Then they have a default timeout (10 s, configurable), are cancellable (AbortSignal, cancelled on unmount and on newer search input), and retry at most 2 times with backoff only on network/5xx; mutations are never auto-retried except `recordJoin` (one retry) and always carry an idempotency key.
- AC-9 Given `createComment`, `markAttended` and `recordJoin`, Then the same idempotency key returns the same result without creating a second comment/activity entry (verified against fixture adapter and in the ERPNext contract test).
- AC-10 Given PHI, Then responses use `Cache-Control: no-store`, client cache keys include the user id and patient id, caches are cleared on sign-out and on NOT_FOUND for a patient, and nothing patient-identifying is written to logs, URLs (other than the opaque patient id path), local storage or analytics.
- AC-11 Given dates and times, Then ERPNext timestamps (UTC ISO) are converted at the edge to clinic-local `LocalDate`/`LocalTime` (OD-6) and the domain models never expose raw UTC strings to components.
- AC-12 Given ERPNext secrets/credentials, Then all ERPNext calls run server-side (route handlers / server actions); no ERPNext base URL, API key or token appears in the client bundle (bundle scan test).
- AC-13 Given the fixture adapter, Then it ships synthetic deterministic scenarios (Clinics A/B/C, 60 patients, all three onboarding states, flagged patients, ongoing/finished/stopped/future-start medicines, online visits with Meet/Zoom/no link, first free dietitian consult) and an injectable clock; no production data.
- AC-14 Given the contract-question list, Then it is documented in the module README and sent to the ERPNext owner: endpoint URL/method per port function; who computes score, bands, adherence, relative statuses and the per-date schedule; how care team is stored; flag representation; how Medication settings (Ending soon, retention) and Medicine slots are exposed; error envelope; max page size 2500; idempotency support; audit behaviour for denied writes; event that triggers the patient-app 'Continue with your dietitian?' offer; PDF authorization model; whether reads are access-logged (OD-new-SHR-8).
- AC-15 Given a denied write (comment/markAttended/recordJoin on an out-of-scope id), Then the server records an audit entry where supported (plan §2); the adapter surfaces only NOT_FOUND.

**Checklist**
- [ ] Dev  [ ] Labels (error-to-label mapping table)  [ ] Authorization (server-derived scope; tested in SHR-012)  [ ] Audit (verify comment/attend/join audit and denied-write audit)  [ ] Notifications (verify link-changed event reaches the portal feed)  [ ] API adapter (this task)  [ ] Accessibility (N/A)  [ ] Responsive (N/A)  [ ] Tests written  [ ] Docs (contract questions, DTO table, fixture scenarios)

**UI labels.** This task adds no new visible text. It maps error codes to existing keys owned by FND-001/FND-004: existing: ERR_NETWORK, ERR_SERVER, ERR_FORBIDDEN, ERR_NOT_FOUND, ERR_CONFLICT, ERR_TIMEOUT, ERR_VALIDATION (names per FND). Proposed key for schema failures if FND has none: `ERR_UNEXPECTED_RESPONSE` = 'Something went wrong reading this data. Try again.'

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-011-01 | API | P0 | Fixture + (later) sandbox adapters | Run the same contract suite against both | Both pass; components unchanged | AC-1 |
| TC-SHR-011-02 | Unit | P0 | Response missing `patient.id`; extra field `x_secret` | Parse | `ContractError` for missing; extra stripped; log has schema path only | AC-2 |
| TC-SHR-011-03 | Authz | P0 | E1 (Clinic A,B); request with `?clinic=C&userId=E2&role=ADMIN` | Call list | Params ignored/400; rows only A,B | AC-3 |
| TC-SHR-011-04 | API | P0 | 60 fixture patients | listPatients: search 'fxo-004', filter 'flagged', sort default, pageSize 20/100/500/2500/50 | Case-insensitive match; flagged only; last-updated desc; sizes OK; 50 -> 400 | AC-4 |
| TC-SHR-011-05 | API | P1 | 9 not complete of 57 in scope | getPendingCount with chip 'Active' selected | 9 regardless of filter/page | AC-5 |
| TC-SHR-011-06 | Authz | P0 | FXO-0999 (Clinic C), FXO-7777 (none) | E1 calls every read and mutation with each id | Identical NOT_FOUND shape for all 23 calls | AC-6 |
| TC-SHR-011-07 | Unit | P0 | Mock server 401/403/404/409/422/429/500/network/timeout/abort | Call | Normalized types; each maps to an ERR key; no raw message in UI | AC-7 |
| TC-SHR-011-08 | Unit | P1 | Delay 11 s; network blip | GET; mutation | Timeout at 10 s; GET retried max 2; mutation not retried; abort on unmount stops request | AC-8 |
| TC-SHR-011-09 | API | P0 | createComment twice with same key | Send | One comment, same response; likewise markAttended, recordJoin | AC-9 |
| TC-SHR-011-10 | Unit | P1 | Sign out; switch user | Inspect caches/headers | `no-store`; keys include user+patient; caches cleared; no PHI in logs/storage | AC-10 |
| TC-SHR-011-11 | Unit | P1 | UTC 2026-12-07T19:00:00Z, clinic Asia/Kolkata | Map visit | LocalDate 2026-12-08, LocalTime 00:30 | AC-11 |
| TC-SHR-011-12 | Unit | P0 | Production build | Scan client bundle | No ERPNext URL/key/token strings | AC-12 |
| TC-SHR-011-13 | Unit | P2 | Fixture adapter | Load scenarios | 60 patients; every state present; injectable clock | AC-13 |
| TC-SHR-011-14 | Manual/UAT | P1 | Contract-question list | Review with ERPNext owner | Each question answered or logged as open under OD-1 | AC-14 |
| TC-SHR-011-15 | API | P0 | Out-of-scope id | Call createComment/markAttended/recordJoin | NOT_FOUND; denied-write audit entry exists (if supported) | AC-15 |
| TC-SHR-011-16 | Unit | P2 | Interface type test | Compile-time check | `PatientSurfaceApi` exposes only the three allowed mutations | scope |
| TC-SHR-011-LBL | Unit | P2 | none | Label check | Every error code maps to an existing key; no hard-coded messages in the adapter layer | all |

Status transition notes: moves from WAITING EXTERNAL to TO DO when OD-1 delivers endpoint contracts and a sandbox with the fixtures in AC-13.

## Completed (2026-12-23)

Checked against the code. The adapter layer was built route by route against the ERP (`staffCall` / `erpV1` plus a zod schema per endpoint in `src/lib/patient`, `src/lib/masters`, `src/lib/prescribing`), not as one `PatientSurfaceApi` port with a fixture twin.

| AC | State |
|---|---|
| AC-2 strict parsing | Met. Every route parses with zod; a contract mismatch is 503 with no data and no values in logs. |
| AC-3 scope from the session only | Met; proven by `shared-scope.test.ts` (forged `clinic`, `role`, `userId`, `X-Role` are never forwarded). |
| AC-4, AC-5 list, search, sort, sizes, pending count | Met (`erp-patients.ts`; `pending` ignores chip and search). |
| AC-6 same not-found for unknown and out of scope | Met on every read and write route (SHR-012). |
| AC-7 normalised errors, no raw text | Met (`v1ToAppError`, `errorToLabelKey`). |
| AC-8 timeout, retries | Met with different numbers: 15 s default (60 s uploads), at most 2 retries on network/5xx for reads only, abort on unmount. |
| AC-9 idempotency keys | Met on every mutation (comment, attended, join, issue, assign, ...). |
| AC-10 no-store, no PHI in logs or storage | Met; sign-out clears cookies; the details page drops data when the patient is refused (SHR-012). |
| AC-11 local dates | Met (`datetime.ts`). |
| AC-12 no ERP URL or key in the browser | Met (`client:check`, all ERP calls are server-side). |
| AC-14 contract questions | Met: `ERP-QUESTIONS-*.md`, answered in guides v2 to v5 and the 23 Dec answers. |
| AC-15 audit of denied writes | The portal records denied writes (`src/lib/audit`); the ERP's own audit is its side. |
| **AC-1, AC-13 port interface and fixture adapter (60 synthetic patients)** | **Not built, by decision:** the ERP sandbox exists, and the route tests use per-test mock ERPs. Nothing in the portal needs a second adapter. |

Still open: running the same checks against the real dev ERP (TC-SHR-011-01 as written no longer applies; replace it with a live smoke test).

