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

## Progress notes (2026-12-21)

Portal half built as a performance smoke test, `src/lib/performance-smoke.test.tsx`, at twice the proposed budgets (AC-6). It runs in jsdom, so it guards against regressions and is not the browser measurement for the report.

Measured on the dev machine (jsdom): search over 2,500 rows p95 0.5 ms; sort 2,500 rows 74 ms and 10,000 rows 297 ms; a 2,500-row page draws in 291 ms; calorie chart (30 points) 15 ms and a macro chart 5 to 12 ms; ten sparklines 1.2 ms.

Asserted exactly (no browser needed):
- A page of 2,500 rows draws exactly 2,500 rows; sizes 20, 100, 500 and 2,500 each draw no more than their size, and the URL `size` follows (TC-HRD-004-03).
- The portal refuses a page size above 2,500 (2501, 5000, 0, -1 all rejected), so the 2501st row is never requested (AC-2).
- A timeout at size 2,500 shows the error with Try again, and the 100 page-size button still works (TC-HRD-004-08, AC-7).
- A loading list shows a skeleton (TC-HRD-004-05, partial).

Still open:
- Browser measurements (TC-HRD-004-01, 03, 05, 06): first render at 2,500 rows, 4x CPU and Fast 3G runs, the 50-cycle memory check, bundle size per list page, frames per second while scrolling. The list draws all 2,500 rows in the DOM with no windowing, so the browser run decides whether windowing is needed (AC-1, AC-3).
- Whether the ERP can serve page size 2,500 and filter and sort on the server (OD-1), and its payload size.
- The CI performance job (AC-6): CI/CD is done by DevOps, not in this codebase. The smoke test is plain `npm test` (`src/lib/performance-smoke.test.tsx`). No pipeline files are added here.

## Progress notes (2026-12-28)
- Added the one browser-free measurement left: JS shipped per page, from the production build's own route report (`.next/diagnostics/route-bundle-stats.json`, build of 2026-12-24, so before the last few trainer screens), each file gzipped at level 6. First-load JS shared by every page is 323 KB gzip (it includes the framework and the shell; the report does not separate them). The list pages add little on top of it: Patients 385 KB, Diet templates 385 KB, Exercise library 383 KB, Macro targets 382 KB, so about 60 KB of their own against the 250 KB budget. The heaviest page is Patient details at 450 KB (about 127 KB of its own); the next are Home 397 KB and Patient plan 397 KB. So the bundle budget (the page's own code under 250 KB gzip, framework excluded) holds for every route in that report. Total first load is above 250 KB on every page because of the shared 323 KB; if the budget is meant to include the shell, it fails everywhere and the shell, not the page, would be what to cut. This needs a decision from whoever owns the budget.
- Not added: a bundle-size test in the suite. It needs a production build first (a pipeline step, DevOps), and the report file is only written by `next build`.
- Still open, as before: browser measurements (first render at 2,500 rows, 4x CPU and Fast 3G, the 50-cycle memory check, scrolling frames per second), the decision on windowing (the list draws every row), the ERP's real 2,500-row payload and server-side filter and sort (OD-1), and the report to attach to the PR. Checked from build output and jsdom tests only; not measured in a browser or against the real ERP.

