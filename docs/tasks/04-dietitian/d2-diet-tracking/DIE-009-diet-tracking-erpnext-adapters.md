# DIE-009 — Diet tracking ERPNext adapters

| Field | Value |
| ----- | ----- |
| Epic | D2 Diet Tracking |
| Portal | Dietitian |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-001 |
| FRD reference | Dietitian.txt 3, 7.4, 7.5, 10; m3.txt 17 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Nutrition (macro targets, food log, photo scan, diet plans, diet tracking) is not built on the ERP side (C12, C15 to C22). Only diet templates exist. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Typed server-side adapters (against a contract placeholder until ERPNext supplies endpoints) returning food logs, historical effective-dated targets, per-day aggregates, photo-log counts and plan-sourced log counts for consult patients. Errors map to codes, never raw messages.

**Scope** — In: interfaces `getTrackingSummary(dietitianId, period)`, `getPatientDailyLogs(patientId, from, to)`, `getTargetHistory(patientId)`, `getRecentLogEntries(patientId, limit)`, `getPlannedMealCounts(patientId, from, to)`, mock adapter for dev/tests, response schema validation, error mapping, caching. Out: UI.

**Acceptance criteria**
- AC-1 Given the contract placeholder, Then all adapters are typed and have a mock implementation used by DIE-003..007 tests.
- AC-2 Given the real contract arrives, Then only adapter implementations change; no screen code changes.
- AC-3 Given responses, Then each log entry carries: id, patient id, timestamp (UTC) and the clinic-timezone day, food name, portion text, calories, protein, carbs, fat, fibre, and log method (search, photo, saved meal, custom, diet plan) - confirmed under OD-new-D3.
- AC-4 Given the target history, Then each record carries calories, protein, carbs, fat, fibre, effectiveFrom date, savedAt and savedBy (dietitian name).
- AC-5 Given an invalid payload shape, Then the adapter throws typed `CONTRACT_MISMATCH` mapped to a generic error label and the page shows the error state.
- AC-6 Given a timeout, Then the retry policy of FND-001 applies and the user sees the timeout label.
- AC-7 Given a request for a patient outside the dietitian's scope, Then ERPNext/adapter returns not-found and scope is never widened.
- AC-8 Given 30 days of logs, Then calls are batched (one aggregate call for the table; one per-patient call for charts and log) and cached per period for 60 s.

**Checklist**
- [ ] Dev
- [ ] Labels: error codes only (existing ERR_*)
- [ ] Authorization: scope passed to ERPNext and re-checked
- [ ] Audit: N/A (reads)
- [ ] Notifications: N/A
- [ ] API adapter: this task
- [ ] Accessibility: N/A
- [ ] Responsive: N/A
- [ ] Tests written (contract tests, mock)
- [ ] Docs: open-questions list for BA/ERPNext

**UI labels** — none new; uses existing ERR_* keys (FND-001/FND-004).

**Status transition notes** — Stays WAITING EXTERNAL until ERPNext publishes the food-log, target-history and aggregate endpoints and the log-method field list.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-009-01 | API | P0 | Mock adapter | Call all 5 functions | Typed results used by DIE-003 tests | AC-1,2 |
| TC-DIE-009-02 | API | P0 | Sample payload, 15 days | Parse | All entry fields incl. method | AC-3 |
| TC-DIE-009-03 | API | P0 | Target history with 2 saves | Parse | effectiveFrom, savedBy mapped | AC-4 |
| TC-DIE-009-04 | API | P1 | Payload missing `calories` | Call | CONTRACT_MISMATCH, generic error label | AC-5 |
| TC-DIE-009-05 | API | P1 | Upstream timeout | Call | Retry then timeout error | AC-6 |
| TC-DIE-009-06 | Authz | P0 | Patient from other clinic | Call | Not found, no data | AC-7 |
| TC-DIE-009-07 | API | P2 | 30-day load | Call twice within 60 s | One upstream call, cache hit | AC-8 |

## Completed (2026-12-24)
- Built as two routes, `/api/diet-tracking/summary` and `/api/diet-tracking/review`, with zod mapping in `src/lib/diet-tracking/types.ts`. Unknown ERP status words show as Not logging. Tests TC-DIE-009-10 to 13. Not checked against the real dev ERP. Not checked in a browser or against the real ERP.
