# 06 — Cross-portal Hardening and Release (prefix HRD)

Scope: everything that proves the three staff portals are safe and shippable after the feature epics (FND, SHR, END, DIE, TRN) are built: authorization and edge-case suites, accessibility, performance, visual regression, monitoring and runbook, end-to-end suites, ERPNext contract tests, UAT with clinical sign-off, release gates, and a label audit.

Read `00-README.md` first. Sources: `DEVELOPMENT_PLAN.md` sections 2, 6, 8, 9 (P6), 11, 13.4; Dietitian FRD sections 1, 2, 11; Endocrinologist FRD sections 1, 2, 10, 11; Gym Trainer FRD (sign-in overridden by plan section 4). Task IDs of feature epics are referenced by prefix and area (for example "DIE macro targets") because those files are authored separately; replace with concrete IDs when the backlog is merged.

Nature of these tasks: they are mostly test-and-verify work. Where a task defines a suite, the "Test cases" table describes the suite's own verification (what must exist and pass); the detailed scenario inventories live in the acceptance criteria and in the matrices of HRD-001, HRD-007 and HRD-010. UI labels: these tasks introduce no user-visible strings unless an accessibility fix needs a missing aria label (HRD-003), in which case the key is added under the owning area and listed in the audit table.

## Epics and order

### Epic H1 — Security and correctness proofs
Goal: prove that scope and role rules hold for every route, action and replayed request, and that cross-portal edge cases fail safely.
Tasks: HRD-001, HRD-002.

### Epic H2 — Quality attributes
Goal: accessibility, performance at the largest page size, visual stability, monitoring and operations.
Tasks: HRD-003, HRD-004, HRD-005, HRD-006.

### Epic H3 — End-to-end, contracts, acceptance
Goal: automated E2E per portal, ERPNext contract tests, UAT and clinical sign-off.
Tasks: HRD-007, HRD-008, HRD-009.

### Epic H4 — Release
Goal: gates, label audit and go-live readiness.
Tasks: HRD-010, HRD-011.

### Dependency and order summary

| Order | Task | Title | Initial status | Depends on | Blocked by |
| ----- | ---- | ----- | -------------- | ---------- | ---------- |
| 1 | HRD-005 | Visual regression snapshots (shell, showcase) | BACKLOG | FND-004, FND-005, FND-006, FND-019 | none |
| 1 | HRD-011 | UI-label audit (can run continuously) | BACKLOG | FND-003, FND-019 | none |
| 2 | HRD-001 | Role/access matrix authorization suite | BACKLOG | FND-012, FND-019, feature epics' endpoints | OD-1 scope source |
| 2 | HRD-003 | Accessibility audit and fixes | BACKLOG | FND-004, FND-006, portal screens | none |
| 3 | HRD-008 | ERPNext contract tests | WAITING EXTERNAL | FND-001, FND-018, adapters | OD-1 (sandbox, contracts) |
| 3 | HRD-004 | Performance at 2500 rows and chart rendering | BACKLOG | FND-013, FND-005, list screens | OD-1 (page size 2500 support) |
| 3 | HRD-002 | Cross-portal edge-case suite | BACKLOG | HRD-001, FND-011, FND-017 | OD-6 (timezone, idle definition) |
| 4 | HRD-007 | End-to-end suites per portal | BACKLOG | all portal epics | OD-1, OD-2 |
| 4 | HRD-006 | Monitoring, logging hygiene, runbook | BACKLOG | FND-001, FND-015 | OD-1 (audit/ops ownership) |
| 5 | HRD-009 | UAT plan and clinical acceptance | BACKLOG | HRD-007 | OD-4, OD-5, OD-3 |
| 6 | HRD-010 | Release gates checklist and go-live readiness | BACKLOG | HRD-001..HRD-009, HRD-011 | all gates |



## Traceability (plan / FRD -> task IDs)

| Plan or FRD reference | Requirement | Task IDs |
| --------------------- | ----------- | -------- |
| Plan 8 Authorization | Every route/action against role matrix; clinic/care-team/trainer isolation; read-only write attempts; cross-portal; deactivated/wrong-role; no scope leaks | HRD-001 |
| Plan 2 authorization rules | Direct URLs and replayed requests; non-disclosure; denied-write audit | HRD-001, HRD-002 |
| Plan 6 cross-portal edge cases | Timezone/day boundary, month/year, leap day, concurrent edits, care-team reassignment, role change, audit failure, notification races, idle/OTP/reset/lock boundaries | HRD-002 |
| Plan 8 Accessibility | Keyboard, screen reader labels for critical forms, focus trap/restore, contrast, breakpoints; Trainer phone/tablet marking | HRD-003, HRD-007 (phone project) |
| Plan 9 P6 | Performance at largest page size | HRD-004 |
| Plan 8 regression | Visual snapshots of shell and showcase | HRD-005 |
| Plan 2, 7 | Never log sensitive payloads; ops failure behaviour documented (plan 11) | HRD-006 |
| Plan 8 Diet/Endocrinologist/Trainer E2E | Portal E2E scenario lists | HRD-007 (TC-HRD-007-01..41) |
| Plan 7, 8 API integration | Contract tests: pagination, errors 401/403/409/429/5xx, idempotency, upload/PDF failures | HRD-008 |
| Plan 8 release gates, 10, 11, 13.4 | UAT, clinical sign-off, assumptions, patient-event test cases | HRD-009, HRD-002 (AC-12), HRD-010 |
| Plan 3.5, README label rule | Full-codebase label audit | HRD-011, FND-003 |
| Plan 8 release gates | High-risk E2E + permission E2E, build/type/lint, contract tests, audit/notifications verified, product owner accepts assumptions | HRD-010 (G1-G17) |
| Dietitian 1, 2, 3-11 FRD scenarios | E2E acceptance of Dietitian features | HRD-007 (01-17), HRD-009 (S1-S4) |
| Endocrinologist FRD scenarios | E2E acceptance of Endocrinologist features | HRD-007 (18-29), HRD-009 (S5-S9) |
| Gym Trainer FRD scenarios | E2E acceptance of Trainer features | HRD-007 (30-40), HRD-009 (S10-S11) |

Requirements not turned into tasks or flagged:
- Concrete performance budgets, alert thresholds and retention periods are not in the FRDs; values in HRD-004/HRD-006 are proposals to approve (OD-1, product owner).
- Trainer comments on patient: not stated in the Trainer FRD v1.0; HRD-001 matrix flags it for confirmation (OD-12).
- Mobile vs portal precision for exercise weight (halves vs one decimal), undo window and back-dated window source: tracked as sign-off items S10-S11 (plan 13.1, OD-6, OD-8).
- Scheduled patient pushes owner (dose change, plan ending, package ending): contract verification in HRD-008 AC-8 depends on OD-9.
- Referral destination and patient-app notification contract: verified in HRD-008 once OD-11 is answered.
- Phase-2 exclusions are verified only as absence (HRD-007-41); no other task for them.
- Concrete IDs of SHR/END/DIE/TRN tasks are referenced by area, to be replaced when the epic files are merged.

<!-- EPIC_TABLE:START -->
## Epics and tasks in this module

| Epic | Tasks | Test cases | Status mix |
| ---- | ----- | ---------- | ---------- |
| [H1 — Security and correctness proofs](h1-security-and-correctness-proofs/README.md) | 2 | 31 | 2 BACKLOG |
| [H2 — Quality attributes](h2-quality-attributes/README.md) | 4 | 37 | 2 BACKLOG · 2 IN PROGRESS |
| [H3 — End-to-end, contracts, acceptance](h3-end-to-end-contracts-acceptance/README.md) | 3 | 65 | 2 BACKLOG · 1 WAITING EXTERNAL |
| [H4 — Release](h4-release/README.md) | 2 | 16 | 1 BACKLOG · 1 IN PROGRESS |
<!-- EPIC_TABLE:END -->
