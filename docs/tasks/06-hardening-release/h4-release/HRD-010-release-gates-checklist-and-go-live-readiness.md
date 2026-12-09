# HRD-010 — Release gates checklist and go-live readiness

| Field | Value |
| ----- | ----- |
| Epic | H4 — Release |
| Portal | All |
| Type | Task |
| Priority | P0 |
| Initial status | BACKLOG |
| Blocked by | all gates below (HRD-001..HRD-009, HRD-011) |
| Depends on | HRD-001, HRD-002, HRD-003, HRD-004, HRD-005, HRD-006, HRD-007, HRD-008, HRD-009, HRD-011 |
| FRD reference | DEVELOPMENT_PLAN.md section 8 "Release gates", section 11 (Definition of Done) |

**Description** — The single checklist that decides go/no-go. Gates come from the plan: high-risk workflow and permission E2E cases pass; no build/type/lint errors; ERPNext contract tests pass in the test environment; audit and notifications verified; product owner accepts remaining FRD assumptions. Added: accessibility, performance, label audit, monitoring/runbook, security review, rollback readiness.

**Release gates**

| Gate | Criterion | Evidence | Task | Owner |
| ---- | --------- | -------- | ---- | ----- |
| G1 | Build, typecheck, lint, format, label check pass on the release candidate | CI run link | FND-019, FND-003 | Tech lead |
| G2 | All `@p0` E2E scenarios of HRD-007 pass for Dietitian, Endocrinologist, Personal trainer | E2E report | HRD-007 | QA |
| G3 | Authorization matrix suite passes with 0 failing cells; no route without a matrix row | Authz report | HRD-001 | QA/security |
| G4 | Edge-case suite passes (timezone, rollover, leap, concurrency, scope change, audit failure, notification races) | Report | HRD-002 | QA |
| G5 | ERPNext contract tests pass in the test environment, no schema drift in last 3 nightly runs | Contract report + owner sign-off | HRD-008 | Tech lead + ERPNext owner |
| G6 | Audit and notification behaviour verified for every mutation (user, role, action, record, `YYYY-MM-DDTHH:MM:SS.SSSZ`) and patient events in plan 13.2 | Checklist run | HRD-007/008 | QA |
| G7 | Accessibility: 0 open critical/serious; Trainer marking verified on real phone and tablet | Findings log | HRD-003 | QA/design |
| G8 | Performance budgets met at page size 2500 and chart rendering | Perf report | HRD-004 | Tech lead |
| G9 | Visual regression baselines approved | CI visual run | HRD-005 | Design |
| G10 | Logging hygiene scan clean; monitoring, alerts and runbook in place; at least two drills done | Scan + dashboard + runbook | HRD-006 | Ops/tech lead |
| G11 | UI-label audit: 0 hard-coded strings, 0 missing keys, 0 unused keys (or approved exceptions) | Audit report | HRD-011 | Tech lead |
| G12 | Product/clinical sign-off S1-S14 recorded; remaining FRD assumptions accepted by the product owner | Sign-off record | HRD-009 | Product owner |
| G13 | Open decisions resolved or explicitly deferred with owner/date: OD-1, OD-2, OD-3, OD-4, OD-5, OD-6, OD-7, OD-8, OD-9, OD-10, OD-11, OD-12 | Decision log | HRD-009 | Product owner |
| G14 | Security review: secrets not in bundles, cookies flags, rate limits, dependency audit with no high/critical vulnerabilities, only synthetic data in non-production | Review record | FND-002, HRD-006 | Security |
| G15 | Rollback plan tested in staging; feature flags/config for staged rollout (pilot clinic first) agreed | Rollback test record | HRD-006 | Ops |
| G16 | Production configuration verified (env values, secure cookies, WhatsApp template approved and live, ERPNext production credentials, label JSON deployed) | Config checklist | FND-002, FND-008 | Ops |
| G17 | Support readiness: super-admin contacts for deactivated/locked accounts, helpdesk script for OTP not received, known-issues list | Support brief | HRD-006 | Support |

**Go-live readiness steps**
1. Release candidate tagged only when G1-G11 are green.
2. Pilot at one clinic with named staff for one week; daily triage; exit when no blocker/major open for 3 consecutive days.
3. Go decision meeting: product owner, tech lead, QA, ops sign the gate sheet.
4. Day-0 monitoring watch; day-1 and day-7 review of sign-in failures, OTP failures, 5xx, support tickets.

**Acceptance criteria**
- AC-1 Given the gate table, then each gate has evidence attached (link/file) and an owner sign-off before the release is approved; any red gate blocks release.
- AC-2 Given a waiver, then it needs product owner and tech lead written approval, a risk statement, an owner and a due date, and cannot waive G3 (authorization), G6 (audit) or G12 (clinical sign-off).
- AC-3 Given the cross-portal master matrix in HRD-007, then every row has a passing P0 result for each applicable portal on the release candidate build.
- AC-4 Given the pilot, then exit criteria are met and recorded before general rollout.
- AC-5 Given rollback, then a drill in staging restores the previous build and configuration within 30 minutes with sessions invalidated safely.
- AC-6 Given go-live day, then the checklist (config, accounts, invites sent, WhatsApp template live, runbook link, on-call roster) is completed and time-stamped.

**Checklist**
- [ ] Dev (flags/config) · [ ] Labels (G11) · [ ] Authorization (G3) · [ ] Audit (G6) · [ ] Notifications (G6) · [ ] API adapter (G5) · [ ] Accessibility (G7) · [ ] Responsive (G7) · [ ] Tests written (gate evidence) · [ ] Docs (gate sheet)

**UI labels** — none.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-010-01 | Manual | P0 | RC build | Walk G1-G17 with evidence | Each row has evidence + owner sign-off | AC-1 |
| TC-HRD-010-02 | Manual | P0 | Waiver request for G3 | Submit waiver | Rejected (G3 cannot be waived); a waiver for G9 with approvals accepted and recorded | AC-2 |
| TC-HRD-010-03 | Manual | P0 | HRD-007 matrix | Cross-check each matrix row against RC results | All applicable cells pass | AC-3 |
| TC-HRD-010-04 | Manual | P1 | Pilot clinic | Run 7-day pilot | Exit criteria met (no blocker/major for 3 consecutive days) | AC-4 |
| TC-HRD-010-05 | Manual | P1 | Staging | Roll back to previous build | Restored within 30 minutes; old sessions invalid; configuration correct | AC-5 |
| TC-HRD-010-06 | Manual | P1 | Go-live day | Complete day-0 checklist | All items time-stamped | AC-6 |
| TC-HRD-010-LBL | Manual | P2 | G11 evidence | Confirm label audit report attached and zero findings | Attached | All |
