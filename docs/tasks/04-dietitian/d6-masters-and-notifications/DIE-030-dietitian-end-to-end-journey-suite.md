# DIE-030 — Dietitian end-to-end journey suite

| Field | Value |
| ----- | ----- |
| Epic | D6 Masters and notifications |
| Portal | Dietitian |
| Type | Task |
| Priority | P1 |
| Initial status | BACKLOG |
| Blocked by | DIE-001..DIE-029, test environment with ERPNext and mock Bon Happetee |
| Depends on | all DIE tasks |
| FRD reference | Dietitian.txt all; DEVELOPMENT_PLAN 8 (P4 flow) |

**Description** — Playwright journeys covering the dietitian's main flows end to end, with seeded data (Dietitian Raj Chauhan, clinics A Surat and B Ahmedabad; patients FXO-0042 Anita Rao consult + plan, FXO-0043 consult no plan, FXO-0099 no consult, FXO-0100 other clinic).

**Acceptance criteria**
- AC-1 Journey A: Sign in with WhatsApp OTP -> lands on Diet tracking -> change period 7/15/30 -> select second patient -> review panel, charts and log update -> "Adjust plan" -> Macro targets with patient preselected.
- AC-2 Journey B: Apply template "1,600 kcal balanced" -> review -> edit -> Save targets -> toast "Targets saved · patient app updated" -> Diet tracking applies new target from today, old days keep old target.
- AC-3 Journey C: Diet plans list -> Open FXO-0043 -> header -> add foods (search, quantity, measure, note) -> totals and soft warning -> copy day -> Save draft -> Publish -> notification event and activity "Published diet plan for <patient>" -> Versions list shows version 1.
- AC-4 Journey D: Edit published plan -> new draft -> published stays live -> republish -> version 2.
- AC-5 Journey E: Consultations -> Join online visit (activity) -> Open -> Mark attended for the free first consult -> series offer flag.
- AC-6 Journey F: Diet templates add/edit/delete; appears in Apply template; deleting leaves saved targets.
- AC-7 Journey G (negative): FXO-0099 blocked for targets and plans with the exact consult message; FXO-0100 not accessible; cannot edit OASIS/labs; no Add patient; timeout discards unsaved targets.
- AC-8 Journey H: Notifications - events create rows; click opens screens and marks read.
- AC-9 All journeys run in CI against mocked ERPNext/Bon Happetee and a nightly run against the integration environment once OD-1 is delivered; failures capture trace and screenshots.

**Checklist**
- [ ] Dev: journeys and seed data
- [ ] Labels: label-coverage smoke across all pages
- [ ] Authorization: covered by journey G
- [ ] Audit: assert audit rows in A-F
- [ ] Notifications: journey H
- [ ] API adapter: mock servers
- [ ] Accessibility: axe on each screen
- [ ] Responsive: laptop and tablet viewports
- [ ] Tests written
- [ ] Docs: runbook

**UI labels** — none new.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-030-01 | E2E | P0 | Seed data | Journey A | All steps pass | AC-1 |
| TC-DIE-030-02 | E2E | P0 | Seed data | Journey B | Toast, activity, effective dating verified | AC-2 |
| TC-DIE-030-03 | E2E | P0 | Seed data, mock Bon Happetee | Journey C | Version 1 published; messages exact | AC-3 |
| TC-DIE-030-04 | E2E | P1 | Published plan | Journey D | v1 live while draft; v2 after republish | AC-4 |
| TC-DIE-030-05 | E2E | P1 | Visits seeded | Journey E | Activity entries; offer flag | AC-5 |
| TC-DIE-030-06 | E2E | P1 | Templates | Journey F | Dropdown and Admin list reflect changes | AC-6 |
| TC-DIE-030-07 | E2E | P0 | Seed data | Journey G | All negatives hold | AC-7 |
| TC-DIE-030-08 | E2E | P1 | Events | Journey H | Rows, navigation, read state | AC-8 |
| TC-DIE-030-09 | A11y | P2 | All screens | axe scan | No serious violations | AC-1..8 |
| TC-DIE-030-10 | E2E | P2 | CI | Run suite twice (mock and nightly) | Stable, artefacts stored | AC-9 |

## Status (2026-12-24)
- Not started. These are Playwright journeys against a seeded ERP (Raj Chauhan, clinics A and B, patients FXO-0042, 0043, 0099, 0100) and a mock Bon Happetee, as the card says, and none of that environment exists. The e2e folder holds only a sign-in smoke test, and running the suite in CI is DevOps's work (not ours).
- Most steps of journeys A to G are already proved piece by piece in component and route tests (DIE-003 to 027, DIE-029). What only a real run can prove is the whole flow: sign-in, the effective-dating of targets, the patient-app side effects, activity and audit rows, and the notification events (journey H also needs DIE-028, an ERP gap).
- Needs from the team: a dev ERP login for the portal with seeded patients, or a mock server for the ERP's methods, and a decision on whether the journeys run against dev ERP or a mock.
