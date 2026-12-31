# HRD-001 — Role/access matrix authorization test suite

| Field | Value |
| ----- | ----- |
| Epic | H1 — Security and correctness proofs |
| Portal | All three |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | BACKLOG (now IN PROGRESS) |
| Blocked by | FND-012 and the endpoints of feature epics; OD-1 for scope source of truth |
| Depends on | FND-012, FND-019, FND-011 |
| FRD reference | DEVELOPMENT_PLAN.md section 2 (authorization rules), section 8 (Authorization bullet), Endocrinologist FRD 11 |

**Description** — A data-driven authorization suite that runs every route and every action against every role and scope condition. The permission matrix is a single data file shared with the app guard (FND-012) so the app and the suite cannot drift. Tests call the real HTTP routes (not helper functions) with fixture sessions and synthetic patients.

**Scope**
- In: matrix data file; harness (`authzCase(role, scope, request, expected)`); route inventory generator (fails if a new route/handler exists with no matrix row); fixture actors: Dietitian (care team A), Dietitian (no care team for patient P), Endocrinologist (clinic X), Endocrinologist (clinic Y), Personal trainer (assigned P1, unassigned P2, clinic Z), deactivated account, wrong-role account, locked account, expired session, tampered cookie; direct URL tests (page and API); replayed request tests (saved request with valid cookie after role/assignment change); non-disclosure tests (identical not-found for out-of-scope and non-existent); cross-portal tests; denied-write audit assertions.
- Out: functional happy paths (HRD-007), edge timing (HRD-002).

**Role/action matrix (baseline; A = allowed in scope, R = read only, D = denied, S = scoped by care team/clinic/assignment)**

| Capability | Dietitian | Endocrinologist | Personal trainer |
| ---------- | --------- | --------------- | ---------------- |
| Sign in to own portal / own notifications | A | A | A |
| Patient list and details | S (care team / assigned clinics) | S (assigned clinics) | S (trainer-assigned, authorised clinic) |
| Edit demographics, care team, OASIS, labs, Fittr, patient admin | D | D | D |
| Comments on patient | A | A | per Trainer FRD (not stated; confirm) |
| View prescriptions / RX PDF | R | A | R (health notes view-only) |
| Prescribe, titrate, stop | D | A | D |
| Macro targets write (consult-qualified patients) | A | D | D |
| Diet plan create/publish; diet templates master | A | D (plan card read-only) | D |
| Endocrinologist five masters CRUD/archive | D | A | D |
| Wellbeing flag action; referrals; body fat/muscle readings | D | A | D |
| Assign existing active package of patient's clinic | D | A | D |
| Package CRUD | D | D | D |
| Join online consult / mark attended (today or past) | A | A | D |
| Create/edit/publish/end/extend exercise plans | D | D (view only) | A (assigned patients) |
| Mark exercises (today/permitted backdate; undo same local day) | D | D | A |
| Exercise library: add; edit/deactivate own | D | D | A |
| Exercise library: edit/deactivate another author's | D | D | D |
| Staff/clinic management, finance, scheduling | D | D | D |

**Acceptance criteria**
- AC-1 Given the matrix, then for each (route or action) x (role) x (in-scope, out-of-scope, unassigned) combination there is an automatically generated test case; the suite fails if a route handler or page exists without a matrix row.
- AC-2 Given every D cell, when the role calls the action by direct URL or replayed request with a valid session cookie, then the status is 403 for known resources and the state of the system is unchanged (verified by reading back).
- AC-3 Given out-of-scope patients (by care team, clinic or trainer assignment), then reads and writes return a response identical to a non-existent patient (status, body schema, and header set; timing within 150 ms of non-existent in the same test run).
- AC-4 Given cross-portal use (Dietitian session on Endocrinologist and Trainer routes, and each other pair), then every page redirects/403s and every API returns 403; no cross-portal data leaks in error bodies.
- AC-5 Given deactivated, wrong-role, locked and expired sessions, then every route returns 401/403 and no data.
- AC-6 Given a client-supplied `role`, `clinicId`, `portal`, `userId`, `x-role` or `x-user` in body/query/header, then it has no effect.
- AC-7 Given denied writes on sensitive actions, then each produces an audit entry (actor, role, action, record, outcome `denied`, UTC ISO timestamp) with no payload contents.
- AC-8 Given list/search endpoints, then results and totals contain only in-scope records, and a search for an out-of-scope ID returns zero without a different message.
- AC-9 Given the suite, then it runs in CI on every PR touching `src/app/api`, `src/lib/adapters` or the matrix file, and a full run completes in under 5 minutes.
- AC-10 Given Trainer scope, then a trainer with authorised clinics A and B sees only patients assigned to them; a patient assigned to trainer T1 at clinic A is invisible to T2 and to T1 if T1 is no longer authorised at clinic A.
- AC-11 Given care-team reassignment or trainer unassignment between page load and action, then the action is rejected using current scope.

**Checklist**
- [ ] Dev (harness + matrix) · [ ] Labels: n/a · [ ] Authorization (this task) · [ ] Audit (assertions) · [ ] Notifications: n/a · [ ] API adapter (mock/sandbox scope fixtures) · [ ] Accessibility: n/a · [ ] Responsive: n/a · [ ] Tests written · [ ] Docs (matrix is the doc)

**UI labels** — none.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-001-01 | Authz | P0 | Route inventory script | Add a dummy route without matrix row; run suite | Suite fails naming the route | AC-1 |
| TC-HRD-001-02 | Authz | P0 | Dietitian cookie | For each D cell in the Dietitian column: POST prescribe, PUT master, POST exercise plan, POST mark | Each 403; read-back shows no change | AC-2 |
| TC-HRD-001-03 | Authz | P0 | Endocrinologist cookie | For each D cell (macro targets, diet plan publish, exercise plan, mark, templates) | Each 403; no change | AC-2 |
| TC-HRD-001-04 | Authz | P0 | Trainer cookie | For each D cell (prescribe, targets, plan, masters, package assign, mark attended) | Each 403; no change | AC-2 |
| TC-HRD-001-05 | Authz | P0 | Patient FXO-0099 out of scope; FXO-9999 absent | GET detail page and API for both under each role | Identical status/body schema/headers; timing delta < 150 ms | AC-3 |
| TC-HRD-001-06 | Authz | P0 | All three sessions | Cross every role with every other portal prefix | All pages redirect/403; APIs 403; error bodies contain no foreign data | AC-4 |
| TC-HRD-001-07 | Authz | P0 | Deactivated, wrong-role, locked, expired, tampered cookies | Call 10 representative endpoints each | All 401/403, empty bodies | AC-5 |
| TC-HRD-001-08 | Authz | P1 | Dietitian cookie | Send `x-role: admin`, `?role=admin`, body `{clinicId:"other"}` | Ignored; scope unchanged | AC-6 |
| TC-HRD-001-09 | Authz | P0 | Audit spy | Denied prescription issue by Dietitian | One audit entry: actor, role Dietitian, action `prescription.issue`, record id, `denied`, UTC ISO ms; payload absent | AC-7 |
| TC-HRD-001-10 | Authz | P0 | 30 in-scope + 5 out-of-scope patients | Search each out-of-scope ID/name; list total | 0 results for those; total = 30 | AC-8 |
| TC-HRD-001-11 | Authz | P1 | CI config | Change a file under `src/lib/adapters`; open PR | Suite runs in CI under 5 minutes | AC-9 |
| TC-HRD-001-12 | Authz | P0 | Trainer T1 (clinics A, B), T2; P1 assigned T1 at A | T2 and T1 (A authorisation removed) request P1 | Both get not-found equivalent | AC-10 |
| TC-HRD-001-13 | Authz | P0 | Dietitian viewing patient with form open | Remove care-team link; submit targets | Rejected with not-found equivalent; no write | AC-11 |
| TC-HRD-001-14 | Authz | P1 | Trainer marking page open | Remove trainer assignment; save mark | Rejected; no mark stored | AC-11 |
| TC-HRD-001-15 | Manual | P2 | Matrix doc | Product owner reviews the matrix table above | Approved or comments logged; unknown Trainer-comment cell resolved | AC-1 |
| TC-HRD-001-LBL | Unit | P3 | n/a | Suite adds no UI strings; forbidden/not-found pages use catalogue keys | No new keys; pages render catalogue text | All |

## Progress notes (2026-12-21)

Built the portal-side part, which needs no ERP sandbox:
- `src/lib/authz/route-matrix.ts`: one row for each of the 133 API handlers (public or session). `route-matrix.test.ts` fails if a handler has no row or a row has no handler (TC-HRD-001-01, including a dummy-route proof).
- `route-matrix.test.ts`, for every session route: no sign-in gives 401 and the ERP is never asked; FORBIDDEN gives 403 with none of the ERP's text or ids; OUT_OF_SCOPE answers exactly like an unknown id (status, body, header names); an expired or tampered session gives no data; `x-role`, `role`, `clinicId` and similar from the browser are never passed on; a scope change between two calls is honoured; ERP errors and lost connections are never a 2xx (TC-HRD-001-02, 05, 06, 07, 08, 13).
- `page-matrix.test.ts`: every page under `(portal)` uses the route gate; each portal opens only the URLs its menu owns; cross-portal pages are forbidden, not hidden; no portal means no page; a capability-gated page is closed without it (TC-HRD-001-06, 07, 08).

Still open:
- The ERP's own decisions (care team, clinic, trainer assignment, the real matrix of D cells) and AC-3 timing, AC-7 denied-write audit entries, AC-10, AC-11 on real data. They need the sandbox (OD-1).
- AC-9 (run in CI on PRs): CI/CD is done by DevOps, not in this codebase. The suite is plain `npm test` (`src/lib/authz`, about 4 s), ready for them to run. No pipeline files are added here.
- TC-HRD-001-15: product owner review of the matrix table (including the Trainer comment cell).

## Progress notes (2026-12-28)
- Added TC-HRD-001-09 to `route-matrix.test.ts` (AC-7): for every write route that answers a refusal (over 40 of them), the ERP's FORBIDDEN gives exactly one audit entry with the actor, role, endpoint, record id, outcome `denied` and a UTC ISO time, and none of the ERP's text; the request body is never written (the shared `auditDenied`, called once from the staff-call helper, covers every route).
- Since the last note, the Personal trainer slice has its own matrix test (`trainer-matrix.test.ts`: every trainer route has a row, the ten write routes are the only ones, refused-write audit without the body) and a role-versus-route test (`src/nav/trainer-access.test.ts`); the Dietitian menu has `src/nav/dietitian.test.ts`. TC-HRD-001-14 (trainer assignment removed while the marking page is open) is covered on the screen by TC-TRN-002-05.
- Still open, as before: the real D-cell matrix, AC-3 timing, AC-8 list totals, AC-10 and AC-11 on real data (ERP sandbox, OD-1); AC-9 CI (DevOps); TC-HRD-001-15 product review. Checked with unit and route tests only; not checked in a browser or against the real ERP.

**Update (2026-12-29).** TC-HRD-001-09 (AC-7) was removed with the portal's own refusal audit: the owner decided to rely on the ERP, which audits every refused call (answer 71). AC-7 is now the ERP's to prove; the portal still turns every refusal into 403 with none of the ERP's text (TC-HRD-001-02).
