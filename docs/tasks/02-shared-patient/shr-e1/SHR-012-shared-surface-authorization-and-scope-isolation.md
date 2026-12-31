# SHR-012 — Shared-surface authorization and scope isolation tests

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (test suite) |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW (browser, ERP-side audit, sandbox and CI parts open) |
| Blocked by | OD-1 for the final sandbox run (fixture-based suite can start earlier) |
| Depends on | SHR-001..SHR-011 |
| FRD reference | Endo §3.2, §11; Dietitian §4.2, §12; Gym Trainer §1.2 ('assigned to them at the signed-in clinic'), §3; DEVELOPMENT_PLAN §2, §6, §8 |

**Progress (2026-12-15)** — Built `src/lib/shared-scope.test.ts` (16 tests): a fake ERP applies the documented scope rules to the task's universe (E1, E2, D1, D2, T1; patients FXO-0001..0005, FXO-0999, missing FXO-7777; prescriptions; visits) and the portal's own routes are called as each user. It proves: the role matrix on all five patient read routes (AC-1 to AC-3); "not yours" and "does not exist" give identical status, body and headers on every read route, even if the ERP answers them differently (AC-5); search for an out-of-scope name or id gives total 0 (AC-11); 50 enumerated ids give one uniform answer (AC-12); an ended session returns 401 with cookies cleared and no data (AC-8); `clinic`, `role`, `userId`, `X-Role` and a body/query patient id are never forwarded and the path id is the only one used (AC-9); another practitioner's PDF, join and mark-attended answer the same 404 as a missing one and leak no link (AC-14, AC-15); a source scan proves no patient, prescription or consultation route exports PUT, PATCH or DELETE and POST exists only for comment, join and attended (AC-10); logs hold no names, foreign ids or tokens and reads are no-store (AC-17). A deliberate break of the 404 mapping was caught by the suite. **Not done:** Playwright direct-URL tests and scope-change-while-open (AC-4, AC-6, AC-7, no browser test tooling in the repo yet), the p95 timing test (AC-5, TC-012-06), page-size and cursor tampering (AC-13, the ERP handles paging), denied-write audit entries (AC-16, ERP side), the CI job and matrix report (AC-18), and the run against the real ERP sandbox. Scope itself is the ERP's, so this suite checks the portal's behaviour, not the ERP's rules.

**Description.** An automated, deterministic test suite that proves role, clinic, care-team and trainer-assignment isolation across every shared read and mutation, including direct URLs, replayed requests, scope changes while a page is open, and non-disclosure of out-of-scope patients. It runs in CI on every change touching shared surfaces and is a release gate (plan §8).

**Scope**
- In: test harness with synthetic users and patients (below), matrix-driven API tests, Playwright direct-URL tests, scope-change-while-open tests, non-disclosure parity tests, log/PHI scans, write-attempt tests, CI job.
- Out: authentication/lockout tests (FND), portal-specific actions (END/DIE/TRN), performance.

**Test universe (synthetic)**
Clinics: A 'Clinic A · Surat', B 'Clinic B · Ahmedabad', C 'Clinic C · Rajkot'. Users: E1 Endocrinologist (A,B), E2 Endocrinologist (C), D1 Dietitian, D2 Dietitian, T1 Personal trainer (assigned P1 at A). Patients: P1 FXO-0001 (A; care team E1, D1, T1), P2 FXO-0002 (A; D2), P3 FXO-0003 (B; D1), P4 FXO-0004 (C; E2), P5 FXO-0005 (A; no dietitian, no trainer), P6 FXO-0999 (C; sensitive) and non-existent FXO-7777.

**Acceptance criteria**
- AC-1 Given E1, Then every shared read returns data for P1, P2, P3, P5 and NOT_FOUND for P4, P6, FXO-7777; E2 is the inverse.
- AC-2 Given D1, Then reads return P1 and P3 only (care team), NOT_FOUND for P2 (same clinic, other dietitian), P4, P5.
- AC-3 Given T1, Then shared sections that the Trainer portal reuses (care team Endocrinologist/Dietitian names, prescriptions as 'Health notes') return data for P1 only; P2, P3, P5 and other-clinic patients return NOT_FOUND.
- AC-4 Given direct URLs (`/patients/FXO-0004` as E1; `/patients/FXO-0002` as D1; `?tab=medicines`, `?tab=activity`; PDF and consultation ids), Then the pages render the same generic not-found state as for FXO-7777 (same status code, copy, layout, and no network response containing the name/ID/clinic).
- AC-5 Given a non-disclosure comparison across all 20 read endpoints and 3 mutations, Then status code, body shape and headers (except date/request-id) are identical for 'exists but out of scope' and 'does not exist'; a timing test shows the p95 latency difference is within 25 ms over 200 samples on the fixture server (indicative, P2).
- AC-6 Given the care team changes while P1's page is open for D1 (D1 removed), Then the next section refetch or comment submission returns NOT_FOUND, the page flips to not-found, caches are purged, and no further requests for P1 succeed.
- AC-7 Given P1's clinic changes from A to C while E1's page is open, Then E1 loses access and E2 gains it on the next request; the care team shown to E2 is the refreshed one.
- AC-8 Given a user is deactivated or their role changes mid-session, Then the next request returns the unauthorized/forbidden session flow and no patient data is returned.
- AC-9 Given forged inputs (`clinic`, `careTeam`, `role`, `practitioner`, `userId` in query/body/headers such as `X-Role`; body patientId different from path patientId), Then scope is unaffected and mismatches return 400/NOT_FOUND.
- AC-10 Given the shared adapter, Then the only mutations that exist are `createComment`, `markAttended`, `recordJoin`; attempts to call write endpoints for demographics, status, care team, OASIS answers, lab values, prescriptions (as Dietitian/Trainer) or diet logs through the BFF return 403/404 and write nothing.
- AC-11 Given counts, Then the list total M, the pending N and the count chips never include out-of-scope patients; searching for the name or ID of an out-of-scope patient returns total 0 and is indistinguishable from searching a non-existent one.
- AC-12 Given enumeration of FXO-0001..FXO-0050, Then responses for non-visible IDs are uniform (no pattern differences).
- AC-13 Given page size 2500 or an out-of-range page/cursor, Then only in-scope rows are returned; tampered cursors return an empty page or 400, never another scope's rows.
- AC-14 Given prescription PDFs, Then a PDF of P4's prescription requested by E1 returns NOT_FOUND, and a signed/temporary URL issued to E2 is not usable by E1 (or after expiry).
- AC-15 Given consultations, Then E1 cannot mark attended or record a join for E2's visit; D1 cannot mark attended a visit of D2; neither can read a `joinUrl` of a foreign visit.
- AC-16 Given denied writes, Then audit entries are recorded where the backend supports it (plan §2) and contain user, role, action, target type; they contain no comment text.
- AC-17 Given logs (browser console, server logs, error reports), Then a scan after the whole suite finds no patient names, IDs of out-of-scope patients, tokens or comment text.
- AC-18 Given the CI job, Then it runs this suite on pull requests touching shared surfaces, fails the build on any leak, and publishes a per-endpoint matrix report (role x endpoint x outcome).

**Checklist**
- [ ] Dev (harness, fixtures)  [ ] Labels (N/A: test code; asserts exact not-found copy via label keys)  [ ] Authorization (this task)  [ ] Audit (AC-16)  [ ] Notifications (N/A)  [ ] API adapter (runs against fixture adapter, then ERPNext sandbox)  [ ] Accessibility (N/A)  [ ] Responsive (N/A)  [ ] Tests written  [ ] Docs (matrix report, how to add an endpoint)

**UI labels.** No new keys. The suite asserts the existing generic not-found labels from SHR-002/ERR_* are shown identically for both cases.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-012-01 | Authz | P0 | Universe above | As E1 and E2 call all reads for P1..P6, FXO-7777 | E1: P1,P2,P3,P5 OK; P4,P6,FXO-7777 NOT_FOUND; E2: P4,P6 OK, others NOT_FOUND | AC-1 |
| TC-SHR-012-02 | Authz | P0 | Universe | As D1 call all reads | P1,P3 OK; P2,P4,P5 NOT_FOUND | AC-2 |
| TC-SHR-012-03 | Authz | P0 | Universe | As T1 call trainer-reused reads | P1 OK; P2,P3,P5,P4 NOT_FOUND | AC-3 |
| TC-SHR-012-04 | E2E | P0 | Browser sessions for E1, D1 | Open `/patients/FXO-0004` (E1) and `/patients/FXO-0002` (D1) incl. `?tab=medicines`, then FXO-7777 | Identical not-found pages; HAR shows no response with name/ID/clinic | AC-4 |
| TC-SHR-012-05 | Authz | P0 | Universe | Compare responses for FXO-0999 (out-of-scope) vs FXO-7777 across 23 endpoints | Same status, same body shape, same headers except date/request-id | AC-5 |
| TC-SHR-012-06 | Authz | P2 | Fixture server | 200 samples each of out-of-scope vs non-existent | p95 diff <= 25 ms | AC-5 |
| TC-SHR-012-07 | E2E | P0 | D1 viewing P1 | Admin test double removes D1 from P1's care team; D1 triggers Records refetch and posts a comment | NOT_FOUND on both; page flips to not-found; cache cleared; follow-up GET fails | AC-6 |
| TC-SHR-012-08 | E2E | P1 | E1 viewing P1 (Clinic A) | Move P1 to Clinic C; E1 refetches; E2 opens P1 | E1 not-found; E2 sees data with updated care team | AC-7 |
| TC-SHR-012-09 | Authz | P0 | Active session | Deactivate user; change role Endo->Dietitian; call reads | Session flow (401/403), zero patient data | AC-8 |
| TC-SHR-012-10 | Authz | P0 | E1 | Send `X-Role: ADMIN`, `?clinic=C`, body `{patientId: FXO-0004}` on path FXO-0001 | Scope unchanged; mismatch -> 400/NOT_FOUND | AC-9 |
| TC-SHR-012-11 | Authz | P0 | D1, T1 | Call write endpoints: PATCH patient status, PUT care-team, PUT OASIS answer, POST lab value, POST prescription, POST food log via BFF | 403/404; DB unchanged | AC-10 |
| TC-SHR-012-12 | Authz | P0 | E1 | List with search 'Asha' (P6's name) / 'FXO-0999' / 'FXO-7777' | Total 0 for all three; footer/pending counts unchanged | AC-11 |
| TC-SHR-012-13 | Authz | P2 | E1 | Request FXO-0001..FXO-0050 | Uniform responses for non-visible IDs | AC-12 |
| TC-SHR-012-14 | Authz | P1 | E1 | pageSize 2500, page 9999, tampered cursor | Only in-scope rows / empty / 400 | AC-13 |
| TC-SHR-012-15 | Authz | P0 | RX of P4; temp URL issued to E2 | E1 requests PDF; E1 reuses E2's URL; use after expiry | NOT_FOUND / denied / expired | AC-14 |
| TC-SHR-012-16 | Authz | P0 | E2's and D2's visits | E1 markAttended/recordJoin on E2 visit; D1 markAttended on D2 visit | NOT_FOUND; state unchanged; no joinUrl in any payload | AC-15 |
| TC-SHR-012-17 | API | P1 | Denied writes executed | Query audit API | Entries with user, role, action, target type; no comment text | AC-16 |
| TC-SHR-012-18 | Unit | P1 | Suite finished | Scan console/server/error logs | No names, out-of-scope IDs, tokens or comment text | AC-17 |
| TC-SHR-012-19 | Manual/UAT | P1 | CI configured | Open a PR changing a shared adapter | Job runs, fails on injected leak, publishes matrix report | AC-18 |
| TC-SHR-012-LBL | Unit | P2 | none | Label check | Not-found assertions use label keys, not hard-coded English | all |

## Progress notes (2026-12-21)

Added to `src/lib/shared-scope.test.ts` (now 22 tests), all fixture-based:
- TC-SHR-012-06: p95 of the out-of-scope answer within 25 ms of the missing-patient answer over 200 interleaved samples (indicative: it measures the portal's own code, not the ERP).
- TC-SHR-012-14: page size 2500 returns only the user's own patients; page sizes outside 20/100/500/2500, page 0, a non-number and page 1e9 are refused with 422 before the ERP is asked; a page far past the end, and a `clinic` or `cursor` in the query, never bring another scope's rows and are not forwarded.
- TC-SHR-012-07 and 08 (API level): a dietitian removed from the care team gets not-found on every read route on the very next call; a patient moved from Clinic A to C is lost to E1 and gained by E2 at once.

Finding (not fixed): AC-6 asks the open page to flip to not-found when a section refetch is refused. `PatientDetails` does this only for its own overview load; the tabs (Records, Medicines, Activity, Food log) show their own per-section error with Try again instead. Nothing leaks, because the ERP answers 404, but the page does not flip and caches are not purged. Fixing it means a shared "scope lost" signal from every tab; say if you want it.

Still open: the browser tests for direct URLs and for scope change on an open page (AC-4, AC-6, AC-7; no browser harness with a fake ERP yet), denied-write audit entries (AC-16, ERP side), the run against the real sandbox, and the matrix report (AC-18, CI is DevOps work).

## Completed (2026-12-23)
- **AC-6 and AC-7 (scope lost while a page is open):** any section call under `/api/patients/<id>/...` that comes back 404 (Records, Medicines, Activity, Food log, a comment post) now tells the open Patient Details page (`src/lib/api/scope-lost.ts`). The page re-checks the patient; if that is also refused (not found or forbidden) it drops all patient data and shows the same not-found state as an unknown patient. A missing file or row for a patient still in scope does not flip the page, and a refusal for another patient is ignored. Tests TC-SHR-012-20 to 22.
- **AC-4:** covered at component level (TC-SHR-002-07: not-found and forbidden look the same and show no patient data) and by the route tests; the browser HAR check is not done.
- **Still open, not ours or needs tools:** Playwright direct-URL and two-session runs (no browser harness with a fake ERP), AC-16 audit entries of denied writes (ERP side), AC-18 CI job and matrix report (DevOps), and the run against the real ERP sandbox. The suite checks the portal's behaviour, not the ERP's scope rules.

