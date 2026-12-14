# TRN-030 — Trainer ERPNext adapters

| Field | Value |
| ----- | ----- |
| Epic | T7 |
| Portal | Personal trainer |
| Type | Task |
| Priority | P0 |
| Initial status | WAITING EXTERNAL (OD-1 ERPNext endpoint contracts and error envelope) |
| Blocked by | OD-1 |
| Depends on | FND-001 |
| FRD reference | DEVELOPMENT_PLAN 7, 13.4 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Only `portal.activity.trainer`, `trainer_options` and `assign_trainer` exist. The activity masters (exercises, body parts), plans and logs are not built (B19, B21 to B28). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Typed adapters (server only) for every trainer data need, built first against a contract placeholder and in-memory stub so the UI tasks proceed, then switched to real endpoints. All adapters normalise errors to the shared error codes and pass the trainer session.

**Adapters**
1. Assignments and clinics (`getTrainerAssignments`, `listAuthorizedClinics`).
2. Patients (`listMyPatients`, `getPatientWorkoutHeader`, session today lookup).
3. Plans and versions (`getPlan`, `listPastPlans`, `saveDraft`, `publishPlan`, `updatePublishedPlan` with version token and idempotency, `endPlan`, `extendPlan`, `listPlansForCopy`).
4. Exercise library (`listExercises`, `getExercise`, `createExercise`, `updateOwnExercise`, `deactivateOwnExercise`, focus master `listWorkoutFocus`).
5. Marking (`getMarkingDay`, `saveMarking`, `undoMarking`, `getMarkingHistory`, replacement keeping history).
6. Settings (`getTrainerSettings`: default plan length, ending-soon days, inactivity days, back-dated days, undo window, personal plan on/off) with documented defaults when absent.
7. Alerts and notifications (`listAlerts`, `dismissAlert`, `listAlertHistory`, `emitEvent`).
8. Personal plan (`getPersonalPlan`, read only).

**Acceptance criteria**
- AC-1 Every adapter has a TypeScript request/response type, a Zod (or equivalent) runtime schema and an in-memory stub behind the same interface; switching stub to real is one environment flag.
- AC-2 Errors map to shared codes (401, 403, 404, 409 conflict/stale, 422 validation with field map, 429, 5xx, timeout, abort) and then to label keys; raw backend messages are never shown.
- AC-3 Pagination, search and filter parameters are sent server-side (page sizes 20/100/500/2500).
- AC-4 Mutations send an idempotency key and, for plans, a version token; stale returns 409.
- AC-5 Requests have timeouts and cancel on navigation; private secrets stay server-side.
- AC-6 `getTrainerSettings` returns documented defaults (4 weeks, 2 days, end of day, 7 ending-soon days, 3 inactivity days, personal plan on) with a `source: "default"` flag when the contract is absent.
- AC-7 Contract questions are written into the ERPNext contract document: marking history/replacement/undo, back-date window source, plan versioning, alert source, trainer-owned exercise flag, assignment change events.

**Checklist**
- [ ] Dev
- [ ] Labels: error labels only (existing ERR_*)
- [ ] Authorization: session propagation; scope checks in TRN-002
- [ ] Audit: call-through to FND-015 for mutations
- [ ] Notifications: event emit endpoint
- [ ] API adapter: this task
- [ ] Accessibility: N/A
- [ ] Responsive: N/A
- [ ] Tests written
- [ ] Docs: contract table

**UI labels** — none new (existing ERR_NETWORK, ERR_SERVER, ERR_FORBIDDEN, ERR_NOT_FOUND, ERR_CONFLICT, ERR_TIMEOUT from FND-001/FND-004).

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-030-01 | API | P0 | Each adapter | Call with stub and with mock contract server | Same typed result | AC-1 |
| TC-TRN-030-02 | API | P0 | Mock returns 401, 403, 404, 409, 422 (field map), 429, 500, timeout | Call | Mapped codes; no raw message | AC-2 |
| TC-TRN-030-03 | API | P1 | List with page size 2500 | Call | Params sent; response paginated | AC-3 |
| TC-TRN-030-04 | API | P0 | Same idempotency key x2; stale version | Call | Single effect; 409 | AC-4 |
| TC-TRN-030-05 | API | P1 | Slow response; navigation | Abort | Request cancelled | AC-5 |
| TC-TRN-030-06 | Unit | P0 | Settings missing | `getTrainerSettings` | Defaults and source flag | AC-6 |
| TC-TRN-030-07 | Manual | P1 | ERPNext contract review | Compare list | All AC-7 items answered | AC-7 |
| TC-TRN-030-08 | Unit | P2 | Bundle analysis | Search client bundle for secrets | None | AC-5 |
| TC-TRN-030-LBL | Unit | P1 | none | Label check | No raw backend text rendered | all |

**Status transition notes** — remains WAITING EXTERNAL for the real endpoints; stub work can proceed (UI tasks reference the stub).
