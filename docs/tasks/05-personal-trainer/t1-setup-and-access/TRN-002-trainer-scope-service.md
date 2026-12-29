# TRN-002 — Trainer scope service

| Field | Value |
| ----- | ----- |
| Epic | T1 Setup and access |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none for the service; contract OD-1 for real data |
| Depends on | FND-001, FND-012, TRN-001 |
| FRD reference | Gym_Trainer.txt 1.2 (last line), 3, 4; DEVELOPMENT_PLAN 2 authorization rules |

**Description** — A server-side service `assertTrainerScope(trainerId, patientId)` and `listAuthorizedClinics(trainerId)` used by every trainer API route and server action. A trainer may touch a patient only when the patient is assigned to that trainer AND the patient's clinic is one of the trainer's authorized clinics AND the trainer account is active. Anything else answers as not found, identical for "does not exist" and "not yours". It also handles assignments that change while a page is open or while marking is in progress.

**Scope**
- In: service, typed errors, route-handler wrapper `withTrainerScope`, cache with short TTL (<= 30 s) and cache bypass on mutations, scope re-check on every mutation, UI handling of "assignment ended" (message and redirect), audit of denied writes.
- Out: assignment management (Admin), notification of assignment (TRN-029).

**Acceptance criteria**
- AC-1 Given patient P is assigned to trainer T at clinic C and T is authorized at C, When T requests P's data, Then the request succeeds.
- AC-2 Given P is not assigned to T, When T requests P by direct URL or API, Then the response is the generic not-found result, byte-identical to a request for a random non-existing patient ID (no timing or message difference visible to the client beyond normal jitter).
- AC-3 Given P is assigned to T but P's clinic is not in T's authorized clinics, Then the response is the same not-found result.
- AC-4 Given T's account is deactivated, Then every trainer API returns the shared "session ended" result (FND-011) and no data.
- AC-5 Given T has the patient workout page open and Admin removes the assignment, When T next loads data, saves or navigates, Then the page shows the label "This patient is no longer assigned to you." and returns to My patients; unsaved form values are discarded.
- AC-6 Given T is on the marking screen and the assignment is revoked, When T presses Save as marked, Then the server rejects the save, nothing is stored, the message "This patient is no longer assigned to you." is shown and the entered values are NOT retained for another patient.
- AC-7 Given any list (Today, My patients, pickers, search) is requested, Then results contain only assigned patients at authorized clinics; page counts and totals never include out-of-scope patients.
- AC-8 Given a denied write (create plan, mark, undo, edit exercise) for an out-of-scope patient, Then an audit record (actor, role, action, record id, UTC timestamp, outcome "denied") is stored without patient health data.

**Checklist**
- [ ] Dev: service, wrapper, typed `TrainerScopeError`
- [ ] Labels: keys below
- [ ] Authorization: used by 100% of `/api/trainer/*` routes (lint rule or test enumerating routes)
- [ ] Audit: denied write audit via FND-015
- [ ] Notifications: N/A
- [ ] API adapter: `getTrainerAssignments(trainerId)` stub now, real in TRN-030
- [ ] Accessibility: message uses `role="alert"`
- [ ] Responsive: N/A (no layout of its own)
- [ ] Tests written
- [ ] Docs: scope rules documented

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_SCOPE_NOT_ASSIGNED_ERROR | This patient is no longer assigned to you. | workout page, marking, builder when assignment ends |
| TRAINER_SCOPE_NOT_FOUND_ERROR | We couldn't find that patient. | direct URL to out-of-scope or unknown patient (same text for both) |
| TRAINER_SCOPE_BACK_TO_PATIENTS_BUTTON | Back to My patients | action on both messages |
| existing: ERR_FORBIDDEN, ERR_NOT_FOUND, ERR_SESSION_ENDED (FND-001/FND-004/FND-011) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-002-01 | Unit | P0 | Stub: T assigned P at C, T authorized at C | `assertTrainerScope(T,P)` | Resolves | AC-1 |
| TC-TRN-002-02 | Authz | P0 | P unassigned | GET `/api/trainer/patients/P/workout` | 404 body identical to GET for patient id `does-not-exist` | AC-2 |
| TC-TRN-002-03 | Authz | P0 | P assigned, clinic C2 not authorized | Same request | Same 404 body | AC-3 |
| TC-TRN-002-04 | Authz | P0 | T deactivated | Any trainer API | Session-ended result; no data | AC-4 |
| TC-TRN-002-05 | E2E | P0 | Workout page open on P | Admin removes assignment; T clicks tab Plan | Message "This patient is no longer assigned to you."; redirect to My patients | AC-5 |
| TC-TRN-002-06 | E2E | P0 | Marking screen open, 2 sets ticked | Revoke; press Save as marked | 403/404, no marking stored (verify via adapter), message shown | AC-6 |
| TC-TRN-002-07 | API | P0 | 3 assigned, 2 other-clinic, 5 unassigned patients | List Today, My patients, search "a" | Only the 3 returned; totals 3 | AC-7 |
| TC-TRN-002-08 | Authz | P1 | Unassigned P | POST create plan, POST mark, POST undo | 404 each; 3 denied audit records with no health data | AC-8 |
| TC-TRN-002-09 | Unit | P1 | Cache TTL 30 s | Revoke at t=10 s, mutate at t=11 s | Mutation re-checks scope and fails despite cache | AC-5, AC-6 |
| TC-TRN-002-10 | Unit | P2 | Trainer authorized at two clinics | Assign patient at clinic 2 only | Patient visible; patient at third clinic not | AC-3, AC-7 |
| TC-TRN-002-LBL | Unit | P1 | none | Label check | All keys exist; no hard-coded text | all |

## Progress (2026-12-24)
- Built differently from the card: the ERP decides scope on every call (assigned patient, clinic, active account), and the portal passes an out-of-scope patient on as the same not-found answer as an unknown one (the route-matrix tests check this for every route, including the trainer's, and that no ERP text or id leaks). A deactivated account ends the session through the shared session handling. When the assignment ends while the marking screen or the plan builder is open, a save answers 'This patient is no longer assigned to you.', the typed values are dropped and the trainer goes to My patients (TC-TRN-002-05). A refused write is audited by the portal's shared audit with the endpoint, the code and one record id, never the body (TC-TRN-031-10). Not built: the `assertTrainerScope` service, the `withTrainerScope` wrapper and the 30-second cache (the ERP's own check on each call replaces them and a cache could show a revoked patient); the patient page reload after unassignment shows the plain not-found text (the same as an unknown patient, AC-2) rather than the 'no longer assigned' sentence. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

**Update (2026-12-29).** AC-8 / TC-TRN-002-08 (portal audit record of a denied write) is now the ERP's: the portal's own refusal audit was removed on the owner's decision (answer 71).
