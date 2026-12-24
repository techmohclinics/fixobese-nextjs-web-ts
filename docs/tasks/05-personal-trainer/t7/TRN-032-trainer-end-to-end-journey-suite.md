# TRN-032 — Trainer end-to-end journey suite

| Field | Value |
| ----- | ----- |
| Epic | T7 |
| Portal | Personal trainer |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | BACKLOG |
| Blocked by | all TRN feature tasks |
| Depends on | TRN-001..TRN-031 |
| FRD reference | DEVELOPMENT_PLAN 8 (Trainer E2E) |

**Description** — Playwright journeys on synthetic data with deterministic clock, OTP and API fixtures, run on three viewports: laptop 1440x900, tablet 768x1024 (touch), phone 375x667 (touch), including landscape for marking. No production health data.

**Acceptance criteria**
- AC-1 Journey A sign-in: email/password, WhatsApp OTP stub, lockout after five failures, forgot/reset, idle timeout 30 min, deactivation ends session.
- AC-2 Journey B scope: assigned, unassigned, other-clinic and mid-session unassignment.
- AC-3 Journey C plan lifecycle: create from My patients, details, weeks and days, add exercises, validations, copy week with increase, draft, preview, publish, edit with marked-today rule, extend, end.
- AC-4 Journey D marking (tablet and phone): open from Today, mark all as planned, edit one set, add an extra set, save, replace a patient's marking, check history, undo before cutoff, undo after cutoff rejected, back-dated within window and day N+1 read-only, future blocked.
- AC-5 Journey E library: search, filter, view, add exercise, duplicate name, other author's exercise denied.
- AC-6 Journey F alerts: ending soon, finished, no plan, inactivity, session request with Add session date, Admin edit; dismiss and history.
- AC-7 Journey G notifications: patient push strings and bell items per matrix.
- AC-8 Journey H permissions: spot checks from TRN-031 via UI.
- AC-9 All journeys pass on the three viewports; no horizontal scroll, touch targets >= 44 px (48 px on marking); axe has no serious violations on Today, My patients, workout page, builder and marking.
- AC-10 Suite is part of CI release gate; flaky tests are fixed, not retried blindly.

**Checklist**
- [ ] Dev (fixtures, page objects)
- [ ] Labels: tests read labels from the catalogue, not hard-coded strings
- [ ] Authorization
- [ ] Audit: assert key audit events
- [ ] Notifications
- [ ] API adapter: stub mode
- [ ] Accessibility: axe checks
- [ ] Responsive: three viewports
- [ ] Tests written
- [ ] Docs: how to run

**UI labels** — none (suite uses existing keys).

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-032-01 | E2E | P0 | Fixtures | Run Journey A on 3 viewports | Pass | AC-1, AC-9 |
| TC-TRN-032-02 | E2E | P0 | Fixtures | Run Journey B | Pass | AC-2 |
| TC-TRN-032-03 | E2E | P0 | Fixtures | Run Journey C | Pass | AC-3 |
| TC-TRN-032-04 | E2E | P0 | Tablet and phone, touch | Run Journey D | Pass in portrait and landscape | AC-4, AC-9 |
| TC-TRN-032-05 | E2E | P1 | Fixtures | Run Journey E | Pass | AC-5 |
| TC-TRN-032-06 | E2E | P1 | Fixtures | Run Journey F | Pass | AC-6 |
| TC-TRN-032-07 | E2E | P1 | Fixtures | Run Journey G | Pass | AC-7 |
| TC-TRN-032-08 | E2E | P0 | Fixtures | Run Journey H | Pass | AC-8 |
| TC-TRN-032-09 | A11y | P1 | Five key pages | axe on 3 viewports | No serious/critical | AC-9 |
| TC-TRN-032-10 | Manual | P2 | CI | Check gate config | Suite required to merge release | AC-10 |
| TC-TRN-032-LBL | Unit | P1 | none | Label check | Tests use catalogue keys | all |

## Progress (2026-12-24)
- Not started. The suite needs a test ERP (or a fake one with fixtures for sign-in, OTP, clock and every trainer call), because the pages read the session and the ERP on the server, so browser-side route mocks cannot stand in for it; the repository has only a one-page Playwright smoke test and a visual showcase. Nothing was written or run for the journeys A to H, the three viewports or the axe checks, and it is not part of any pipeline (DevOps owns that). Status left as it was.
