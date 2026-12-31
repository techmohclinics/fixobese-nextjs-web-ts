# TRN-031 — Trainer permission matrix and negative tests

| Field | Value |
| ----- | ----- |
| Epic | T7 |
| Portal | Personal trainer |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-002 and the feature tasks it covers |
| FRD reference | DEVELOPMENT_PLAN 2, 8, 13; Gym_Trainer.txt overview, 4.1, 7 |

**Description** — A single role matrix test that enumerates every trainer route, API and action and asserts allow/deny, plus negative tests: the trainer cannot change prescriptions, diet, medical records or patient administration; cannot edit another author's exercise; cannot reach unassigned or other-clinic patients; cannot reach other portals; hidden buttons are not authorization.

**Acceptance criteria**
- AC-1 A generated route table (UI routes and `/api/trainer/*`) is compared to the matrix; an unlisted route fails the build.
- AC-2 Prescriptions: POST/PUT/DELETE prescriptions, titration, stop -> 403; read of current prescriptions on assigned patient -> 200 (view only).
- AC-3 Diet, medical records (labs, OASIS, body composition), patient demographics, care team, packages -> write 403, read of anything outside Health notes and the workout data -> 403/404.
- AC-4 Exercise library: edit/deactivate another author's exercise -> 403; `shownToPatients` change -> 403.
- AC-5 Unassigned patient, other-clinic patient, unknown id: identical 404 for GET/POST/PUT/DELETE on every patient-scoped endpoint (plans, marking, progress, personal plan, alerts, header).
- AC-6 Cross-portal: `/dietitian/*`, `/endocrinologist/*` and their APIs -> 403 for the trainer; trainer routes -> 403 for the other roles.
- AC-7 Deactivated trainer: all APIs return session ended.
- AC-8 Replay: a request captured while assigned, replayed after unassignment -> 404.
- AC-9 UI-hidden controls: calling the API for each hidden control directly (Create plan when a plan runs, Undo after cutoff, Mark future date, Copy into plan on past day) -> rejected server-side.
- AC-10 Denied writes produce audit records without health data.

**Checklist**
- [ ] Dev (test harness)
- [ ] Labels: N/A
- [ ] Authorization: this task
- [ ] Audit: denied-write audit asserted
- [ ] Notifications: N/A
- [ ] API adapter: uses stubs and mock contract
- [ ] Accessibility: N/A
- [ ] Responsive: N/A
- [ ] Tests written
- [ ] Docs: matrix document

**UI labels** — none.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-031-01 | Authz | P0 | Route inventory | Compare to matrix | Exact match; unlisted route fails | AC-1 |
| TC-TRN-031-02 | Authz | P0 | Assigned patient with prescriptions | POST/PUT/DELETE prescription, stop, titrate | 403 each; GET 200 | AC-2 |
| TC-TRN-031-03 | Authz | P0 | Assigned patient | Write diet plan, lab entry, OASIS, demographics, care team, package | 403 each | AC-3 |
| TC-TRN-031-04 | Authz | P0 | Exercise by Admin and by another trainer | PATCH, deactivate, set shownToPatients | 403 each | AC-4 |
| TC-TRN-031-05 | Authz | P0 | Patients: unassigned, other clinic, random id | All verbs on all patient endpoints | Identical 404 bodies | AC-5 |
| TC-TRN-031-06 | Authz | P0 | Trainer session | Call dietitian/endocrinologist routes; reverse | 403 both ways | AC-6 |
| TC-TRN-031-07 | Authz | P0 | Deactivated trainer | Any API | Session ended | AC-7 |
| TC-TRN-031-08 | Authz | P0 | Captured request, then unassign | Replay | 404 | AC-8 |
| TC-TRN-031-09 | Authz | P0 | Hidden-control list | Call each API directly | Rejected with proper code | AC-9 |
| TC-TRN-031-10 | Authz | P1 | Denied writes | Check audit | Records exist; no health data | AC-10 |
| TC-TRN-031-LBL | Unit | P2 | none | Label check | N/A (no labels): confirm no keys needed | all |

## Progress (2026-12-24)
- Portal-side matrix built: every `/api/trainer/*` route has a row in the route matrix and the matrix lists no trainer route that does not exist (TC-TRN-031-01); the trainer's write routes are exactly ten and none is for prescriptions, diet, records, demographics, care team or packages, so those writes cannot be reached from the trainer's API (TC-TRN-031-02); no route edits or deactivates an exercise or sets 'shown to patients' (TC-TRN-031-04); other portals' screens and the trainer's screens are refused across roles (TC-TRN-031-06); a refused write is audited without the body (TC-TRN-031-10). The shared route-matrix tests already check, for every route, 401 without a session and with an expired one, 403 for a refused capability and the same 404 for out-of-scope as unknown (they replace the replay check, TC-TRN-031-08). Not verifiable here: the ERP's own refusals for prescriptions, diet, records and another author's exercise (the portal has no such route to call), and the hidden-control calls (Create plan while one runs, Undo after the cut-off, Mark a future date) which the ERP refuses. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

**Update (2026-12-29).** TC-TRN-031-10 (portal audit of a refused write) was removed: the owner decided the ERP's audit of refused calls (answer 71) is the only record. AC-10 is now the ERP's to prove.
