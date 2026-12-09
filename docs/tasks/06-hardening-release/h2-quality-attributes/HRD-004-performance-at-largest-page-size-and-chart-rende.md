# HRD-004 — Performance at largest page size and chart rendering

| Field | Value |
| ----- | ----- |
| Epic | H2 — Quality attributes |
| Portal | All three |
| Type | Task |
| Priority | P1 |
| Initial status | BACKLOG |
| Blocked by | OD-1 (does ERPNext support page size 2500 and server-side filter/sort) |
| Depends on | FND-013, FND-005, list screens of feature epics |
| FRD reference | Dietitian/Endocrinologist 2.4 (page sizes 20/100/500/2500); DEVELOPMENT_PLAN.md section 6 and 9 (P6 "performance at largest page size") |

**Description** — Measure and set budgets for the heaviest views: lists at page size 2500, search/sort on large data, chart rendering (calorie chart with 30 days, macro charts, sparklines on labs table), patient details with many sections, and API response size. Budgets below are proposals to be confirmed in OD-1/UAT; the FRDs give no numbers.

**Scope**
- In: synthetic datasets (2,500 rows; 10,000 server-side rows with paging); benchmark scripts (Playwright trace + React profiler); budgets; fixes (virtualisation/windowing, memoisation, server-side filtering, column rendering cost, image/avatar cost, bundle splitting); network throttling runs (Fast 3G, 4x CPU slowdown).
- Out: backend (ERPNext) tuning, except reporting findings.

**Proposed budgets**

| Scenario | Budget |
| -------- | ------ |
| Patient list, size 2500, first render after data arrives | <= 1.5 s on a mid-range laptop (4x CPU slowdown <= 3 s) |
| Search input keystroke -> filtered result (2500 rows) | p95 <= 100 ms (debounce 250 ms excluded) |
| Sort change (2500 rows) | <= 300 ms |
| Page-size switch 20 -> 2500 | <= 2 s including fetch (fetch of 2500 rows payload <= 1 MB gzip target) |
| Calorie chart (30 points x 2 series) + 4 macro charts | <= 100 ms scripting per chart; no layout shift |
| Sparklines in labs table (<= 10 rows x 12 points) | <= 50 ms total |
| JS shipped for a portal list page | <= 250 KB gzip first load (excluding shared framework) |
| Memory after 5 page-size switches | no growth > 20% (no leak) |

**Acceptance criteria**
- AC-1 Given the 2500-row dataset, then the list meets the render, search and sort budgets and remains scrollable at >= 50 fps (windowing or equivalent if needed).
- AC-2 Given page-size buttons 20, 100, 500, 2500, then each completes within budget and the URL/state stays consistent; the 2501st row is never requested/rendered.
- AC-3 Given the charts, then rendering stays within budget and does not block input for more than 50 ms (long-task count 0 > 50 ms during chart mount).
- AC-4 Given network throttling (Fast 3G), then skeletons appear within 100 ms and the page is usable (no blank screen) before data arrives.
- AC-5 Given repeated page-size switching and navigation (50 cycles), then memory growth stays within the budget (no detached DOM leak).
- AC-6 Given the results, then a report with measurements, budgets, pass/fail and fixes is attached to the PR; regressions are guarded by a CI performance smoke test (lenient thresholds, 2x budget).
- AC-7 Given a request for page size 2500 that the backend cannot serve in time (timeout), then the UI shows the standard timeout/error state with retry and offers a smaller page size (label from FND-013/FND-001).

**Checklist**
- [ ] Dev (optimisations) · [ ] Labels: n/a (uses existing) · [ ] Authorization: n/a · [ ] Audit: n/a · [ ] Notifications: n/a · [ ] API adapter (server-side paging verified) · [ ] Accessibility (windowing must keep keyboard/SR access to rows) · [ ] Responsive · [ ] Tests written (perf smoke) · [ ] Docs (report)

**UI labels** — none new (timeout fallback uses `ERR_TIMEOUT`, `COMMON_PAGER_*`).

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-004-01 | Manual | P1 | 2500 synthetic patients | Open list at size 2500; profile | First render <= 1.5 s (<= 3 s at 4x CPU) | AC-1 |
| TC-HRD-004-02 | Component | P1 | Same dataset | Type "fxo-12" and "PRIYA" with timing | p95 <= 100 ms; correct filtered rows | AC-1 |
| TC-HRD-004-03 | Manual | P1 | Dataset | Switch size 20 -> 100 -> 500 -> 2500 and back | Each within budget; URL `size` consistent; no row 2501 | AC-2 |
| TC-HRD-004-04 | Component | P1 | 30-day series | Mount calorie + 4 macro charts | <= 100 ms each; no long task > 50 ms | AC-3 |
| TC-HRD-004-05 | Manual | P2 | Fast 3G + 4x CPU | Navigate to list | Skeleton <= 100 ms; usable page | AC-4 |
| TC-HRD-004-06 | Manual | P2 | Chrome memory profile | 50 switching/navigation cycles | Growth <= 20%; no detached DOM growth | AC-5 |
| TC-HRD-004-07 | Manual | P1 | CI perf smoke | Run on PR | Passes at 2x budget; report attached | AC-6 |
| TC-HRD-004-08 | API | P1 | Mock timeout for size 2500 | Select 2500 | Timeout error panel with Try again; can pick 100 | AC-7 |
| TC-HRD-004-LBL | Unit | P3 | n/a | No new strings | Pass | All |
