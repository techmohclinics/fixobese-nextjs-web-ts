# HRD-005 — Visual regression snapshots (shell and component showcase)

| Field | Value |
| ----- | ----- |
| Epic | H2 — Quality attributes |
| Portal | All |
| Type | Task |
| Priority | P2 |
| Initial status | BACKLOG |
| Blocked by | none |
| Depends on | FND-004, FND-005, FND-006, FND-019 |
| FRD reference | DEVELOPMENT_PLAN.md section 8 ("visual snapshots of shell and component showcase") |

**Description** — Playwright screenshot tests for the `/components` showcase page and for the portal shell of each role, at fixed viewports, with a fixed clock and masked dynamic regions, so unintended UI changes are caught in PRs. Light mode only.

**Scope**
- In: Playwright `toHaveScreenshot` project; viewports 1440x900, 1024x768, 768x1024, 390x844; shell snapshots for Dietitian, Endocrinologist, Personal trainer (sidebar expanded, collapsed drawer open, top bar with unread dot and without, notifications panel open/empty, route loading/error/empty); showcase snapshots per section and per state (default, focus, error, disabled, loading, empty); font loading deterministic (self-hosted or `document.fonts.ready`); animations disabled; masking for time-based content; baseline storage in repo (LFS if large) and update workflow (`npm run test:visual -- --update-snapshots` only by reviewer-approved PR); CI artifact with diff images.
- Out: screens of feature epics (add per-screen snapshots as those screens stabilise, tracked in their tasks).

**Acceptance criteria**
- AC-1 Given a clean checkout, then the snapshot suite runs deterministically twice in a row with 0 diffs (flake rate 0 over 10 runs).
- AC-2 Given the showcase page, then each section (typography, buttons, form controls, pickers, navigation/tabs, chips, cards/status, feedback/loading, dialog, table, timeline, charts) has a snapshot at 1440 and 390 widths.
- AC-3 Given each role, then the shell is captured in the states listed with mock session fixtures and a frozen clock (`2026-12-08T09:15:00.000Z`).
- AC-4 Given an intentional visual change (colour token, spacing), then CI fails with diff images attached and passes after baselines are updated in the same PR with reviewer approval.
- AC-5 Given the diff threshold, then it is at most 0.1% of pixels (`maxDiffPixelRatio: 0.001`) with anti-aliasing tolerance, and no snapshot masks more than 10% of its area.
- AC-6 Given light-mode-only, then a snapshot with `prefers-color-scheme: dark` emulation looks identical to light (no dark theme).
- AC-7 Given the run time, then the suite completes in under 8 minutes in CI.

**Checklist**
- [ ] Dev · [ ] Labels: n/a (uses catalogue) · [ ] Authorization: n/a · [ ] Audit: n/a · [ ] Notifications: n/a · [ ] API adapter (mocks) · [ ] Accessibility: n/a · [ ] Responsive (4 viewports) · [ ] Tests written · [ ] Docs (update procedure in PR)

**UI labels** — none.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-005-01 | Manual | P1 | CI | Run visual suite 10 times on unchanged code | 0 diffs each run | AC-1 |
| TC-HRD-005-02 | E2E | P1 | `/components` | Capture 12 sections at 1440 and 390 | Baselines stored; 24 snapshots | AC-2 |
| TC-HRD-005-03 | E2E | P1 | Role sessions | Capture shell for 3 roles x (expanded, drawer, bell dot on/off, panel open, panel empty) | 3 x 5 snapshots; menus match FND-006 table | AC-3 |
| TC-HRD-005-04 | Manual | P2 | Branch changing primary colour | Open PR | CI fails with diff images; passes after approved baseline update | AC-4 |
| TC-HRD-005-05 | Unit | P2 | Config | Inspect threshold and mask sizes | <= 0.1% diff, masks <= 10% | AC-5 |
| TC-HRD-005-06 | E2E | P2 | Emulate dark scheme | Snapshot shell | Identical to light baseline | AC-6 |
| TC-HRD-005-07 | Manual | P3 | CI timing | Measure | < 8 minutes | AC-7 |
| TC-HRD-005-LBL | Unit | P3 | n/a | No new strings | Pass | All |
