# DIE-025 — Diet plan ERPNext and Bon Happetee adapters

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Task |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | FND-001 |
| FRD reference | Dietitian.txt 8, 8.1-8.8; m3.txt 1, 12, 13 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Diet plans are not built on the ERP side (C15 to C22). Only the diet-template masters exist. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**ERP guide v2 (2026-12-15)** — The diet-plan and food endpoints now exist: `portal.diet_plans.*`, `portal.foods.*`, `portal.nutrition.*`, `portal.food_log.*` (digest in [ERP-ENDPOINTS-V2.md](../../ERP-ENDPOINTS-V2.md)). The Bon Happetee food search sits behind the ERP (`portal.foods.search`, 503 when it is down), so the portal does not call it directly.

**Description** — Typed adapters for: Bon Happetee nutrition search, measures and nutrition calculation; Meal slots master read; plan list, read, draft save, publish and versions in ERPNext. Mock implementations unblock DIE-018..024.

**Acceptance criteria**
- AC-1 Given interfaces `searchFoods(query>=2 chars)`, `getMeasures(foodId)`, `calculateNutrition(foodId, qty, measureId)`, `listMealSlots()`, `listPlans(dietitianId, filters)`, `getPlan(patientId)`, `saveDraft(plan, idempotencyKey, expectedVersion)`, `publish(planId, idempotencyKey)`, `listVersions(patientId)`, `getVersion(id)`, Then each is typed with schema validation and a mock.
- AC-2 Given Bon Happetee, Then the same endpoints/results as the patient app are used (same provider key owner confirmed), keys are server-side only and never exposed to the browser.
- AC-3 Given a Bon Happetee outage or timeout, Then a typed `FOOD_SEARCH_UNAVAILABLE` error is mapped to the outage label (DIE-021); circuit-breaker avoids hammering for 30 s; other plan operations keep working.
- AC-4 Given rate limits, Then client-side debounce (300 ms) and server-side rate limit per user apply; queries are logged without PHI.
- AC-5 Given saved items, Then the adapter persists the item values (food id and name, quantity, measure, Cal, protein, carbs, fat, fibre, note, order) at save time.
- AC-6 Given `saveDraft` with a stale `expectedVersion`, Then a conflict error is returned.
- AC-7 Given `publish`, Then ERPNext creates a version, sets Published and triggers the patient notification event; failure rolls back (no partial publish).
- AC-8 Given errors, Then codes map to label keys; raw upstream messages are never shown.

**Checklist**
- [ ] Dev
- [ ] Labels: error codes only (existing ERR_* and DIET_PLAN_FOOD_SEARCH_UNAVAILABLE)
- [ ] Authorization: scope enforced upstream and re-checked
- [ ] Audit: N/A (done by callers) - verify ERPNext writes audit
- [ ] Notifications: publish event contract
- [ ] API adapter: this task
- [ ] Accessibility: N/A
- [ ] Responsive: N/A
- [ ] Tests written (contract, mock, failure injection)
- [ ] Docs: contract open questions

**UI labels** — none new (see DIE-021, DIE-024).

**Status transition notes** — Stays WAITING EXTERNAL until ERPNext publishes plan/version endpoints and the Bon Happetee access (same key as the patient app) is confirmed.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-025-01 | API | P0 | Mocks | Call every function | Typed results; schema validated | AC-1 |
| TC-DIE-025-02 | API | P0 | Browser network log | Search | Browser calls only our server; no provider key in responses | AC-2 |
| TC-DIE-025-03 | API | P0 | Provider returns 503 | Search twice in 10 s | FOOD_SEARCH_UNAVAILABLE; second call short-circuited | AC-3 |
| TC-DIE-025-04 | API | P2 | 20 rapid queries | Search | Rate limit holds; no PHI in logs | AC-4 |
| TC-DIE-025-05 | API | P0 | Item saved with 270 Cal | Change provider value later; reload plan | Saved value 270 retained | AC-5 |
| TC-DIE-025-06 | API | P1 | Stale expectedVersion | saveDraft | Conflict | AC-6 |
| TC-DIE-025-07 | API | P0 | Publish with notification endpoint failing | Publish | No partial state: plan not Published, error returned | AC-7 |
| TC-DIE-025-08 | API | P1 | Unknown error code | Call | Generic mapped label | AC-8 |

## Progress (2026-12-24, step 1 of the diet plan work)
- Read side built as three routes: `/api/diet-plans`, `/api/diet-plans/<patient>` and `/api/diet-plans/<patient>/versions/<id>`, with zod mapping in `src/lib/diet-plans/types.ts`. Version list shows the live one and opens an old version read only. Still to build: save draft, copy day, copy meal, portion, publish, and the food search (the Bon Happetee side is the ERP's foods endpoints, a console provider with test foods for now). Tests TC-DIE-025-10 to 13. Not checked in a browser or against the real ERP.

## Progress (2026-12-24, step 3: copy and publish)
- Publish and the draft/published display are built; the versions list was built in step 1. Not built: any change to the live-version rule (the ERP decides it). Not checked in a browser or against the real ERP.
