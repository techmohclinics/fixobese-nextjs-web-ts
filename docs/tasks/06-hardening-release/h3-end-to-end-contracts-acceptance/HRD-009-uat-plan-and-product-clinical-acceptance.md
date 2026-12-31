# HRD-009 — UAT plan and product/clinical acceptance

| Field | Value |
| ----- | ----- |
| Epic | H3 — End-to-end, contracts, acceptance |
| Portal | All three |
| Type | Task (acceptance) |
| Priority | P0 |
| Initial status | BACKLOG |
| Blocked by | OD-4 (macro ranges), OD-5 (medication adherence), OD-3 (in-use master deletion), OD-8 (Admin Activity & Exercise settings), OD-12 (Trainer FRD update), OD-6 |
| Depends on | HRD-007, HRD-001, HRD-003 |
| FRD reference | DEVELOPMENT_PLAN.md section 10 (open decisions), section 11 (ready/done), section 8 release gate "product owner accepts remaining FRD assumptions" |

**Description** — Structured user acceptance in the UAT environment with real role holders (dietitian, endocrinologist, personal trainer, product owner) using synthetic patients, and written clinical sign-off for the rules that affect patient safety or care quality. No production health data.

**Scope**
- In: UAT environment and data readiness (synthetic patients per role scope); UAT script per role built from HRD-007 P0 scenarios in business language; participants and schedule; defect triage (severity, SLA, QA FAIL loop); assumption register (every FRD ambiguity with decision, owner, date); clinical/product sign-off sheets below; acceptance record (who, when, version/build id).
- Out: automated testing (other HRD tasks); training material.

**Clinical and product sign-off items**

| # | Item | Rule under review (from FRD/plan) | Signer | Status needed |
| - | ---- | --------------------------------- | ------ | ------------- |
| S1 | Macro target ranges | kcal 800-4000, protein 20-300 g, carbs 20-500 g, fat 10-200 g, fibre 5-80 g (FRD "proposed defaults", OD-4) | Client dietitian | Signed or revised ranges + updated tests |
| S2 | Calorie soft warning | Warn when 4/4/9 derived calories differ from kcal by more than 15% | Client dietitian | Signed |
| S3 | Diet tracking logic | Periods end yesterday; On Target +/-10%; Over >10%; status thresholds >=80% / 50-79% / <50% of days logged; Photo Logs and From Plan calculations (plan section 10) | Client dietitian + BA | Signed with calculation definitions |
| S4 | Plan builder rules | Meal target = daily calories x slot share (rounded to whole Cal); daily calorie warning over 10%; max 15 items/meal; copy day/meal; same-every-day vs Mon-Sun; publish requires saved targets; edit of published plan creates draft | Client dietitian | Signed |
| S5 | Prescription logic | Change-type auto-preselect (higher Step-up, lower Step-down, equal Maintain, none Start); Start not on ongoing; titration needs ongoing; Stop needs reason; unique medicine per prescription; overlap ends prior step the day before; Stop ends on start date; calendar-month durations; hour-based duration = one day; start date today-7 to today+60 | Client endocrinologist | Signed |
| S6 | Prescription document | PDF content (FRD 6.6), name `RX-YYYY-NNNN.pdf`, immutability after issue, sequential numbering | Client endocrinologist + compliance | Signed |
| S7 | Readings and scores | Body fat 3-70% and muscle 10-70% one decimal; OASIS bands and domain thresholds (max 15/11/18/14/19/20/24; green <=25%, orange <=50%, red >50%) | Client endocrinologist | Signed |
| S8 | Medication adherence display | Absent from Patient Details pending client (OD-5) | Product owner + endocrinologist | Decision recorded |
| S9 | In-use master deletion | Archive/deactivate vs delete (OD-3) | Product owner | Decision recorded |
| S10 | Exercise plan limits | Sets 1-10; plan reps 1-200; weight 0-300 kg one decimal; duration 1 min-5 h; plan length 1-12 weeks; extend 1-4; max 15 exercises/day; mobile weight precision mismatch (halves vs one decimal, plan 13.1 #1) | Client trainer lead | Signed |
| S11 | Marking rules | Back-dated window (default 2 days), undo until end of same local day, trainer replaces patient mark with history (OD-6, OD-8, 13.1 #3-4) | Product owner + trainer lead | Signed with settings source |
| S12 | Access rules | Role/action matrix from HRD-001, no-disclosure of out-of-scope patients | Product owner + security reviewer | Signed |
| S13 | Authentication decisions | WhatsApp OTP (OD-2) with fallback; Trainer uses staff auth (OD-12 BA re-issue) | Product owner | Signed |
| S14 | Exact messages and role names | "Personal trainer", "Dietitian" everywhere; all "(proposed)" label copy approved (OD-new-C) | Product owner / BA | Signed |

**Acceptance criteria**
- AC-1 Given the UAT environment, then it is deployed from a release candidate build id, uses synthetic data only, and has accounts for every role and edge account (deactivated, locked, wrong-role).
- AC-2 Given each role, then at least one real role holder executes the UAT script (all P0 scenarios from HRD-007 phrased in business terms) and records pass/fail with notes and screenshots.
- AC-3 Given a UAT defect, then it is logged with severity (blocker, major, minor), moves the task to QA FAIL if it breaks an AC, and blocker/major defects are fixed and re-tested before acceptance.
- AC-4 Given sign-off items S1-S14, then each has a named signer, a decision date, the decision text and a link to the test cases affected; changes to ranges/rules trigger test updates before release.
- AC-5 Given the assumption register, then every remaining FRD assumption is listed with the product owner's accept/reject; unaccepted items block release.
- AC-6 Given acceptance, then the product owner records acceptance against the build id; any later change to a signed rule re-opens the relevant sign-off.
- AC-7 Given Trainer UAT, then marking is performed by a trainer on a real phone and a tablet in a gym-like setting (touch, sunlight, one-handed) and findings are recorded.

**Checklist**
- [ ] Dev (UAT data/environment) · [ ] Labels (copy approval, OD-new-C) · [ ] Authorization (UAT accounts per scope) · [ ] Audit (spot-check) · [ ] Notifications (spot-check) · [ ] API adapter: n/a · [ ] Accessibility (observed) · [ ] Responsive (phone/tablet) · [ ] Tests written (UAT scripts) · [ ] Docs (sign-off record)

**UI labels** — none new; copy changes found in UAT follow the catalogue change process (FND-003).

**Status transition notes** — QA -> UAT only after HRD-007 P0 suite passes; UAT -> DONE only with signed S1-S14 and recorded acceptance.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-009-01 | Manual | P0 | RC build `rc-1` | Verify build id in footer/health and data set | Synthetic data only; build id matches | AC-1 |
| TC-HRD-009-02 | Manual/UAT | P0 | Dietitian participant | Run UAT script D (sign-in, 15-day review, targets 1500 kcal P100 C100 F50 warning, template apply, plan publish, consult join) | All steps pass or defects logged with severity | AC-2 |
| TC-HRD-009-03 | Manual/UAT | P0 | Endocrinologist participant | Run script E (patient filters, prescription with titration and PDF, flag action, referral, package assign) | Pass/fail recorded; PDF reviewed for content | AC-2 |
| TC-HRD-009-04 | Manual/UAT | P0 | Trainer participant, phone and tablet | Run script T (build and publish plan, mark 5 exercises with sets, replace patient mark, undo) | Pass/fail recorded; touch usability noted | AC-2, AC-7 |
| TC-HRD-009-05 | Manual | P1 | Defect list | Triage session | Each defect has severity, owner, SLA; blockers fixed before acceptance | AC-3 |
| TC-HRD-009-06 | Manual | P0 | Sign-off sheet S1-S14 | Collect decisions | Every row has signer/date/decision/test-case link | AC-4 |
| TC-HRD-009-07 | Manual | P0 | Assumption register | Product owner review | Every item accepted/rejected; rejected items have tasks | AC-5 |
| TC-HRD-009-08 | Manual | P0 | Acceptance form | Record acceptance with build id; change macro max kcal afterwards | Acceptance stored; change re-opens S1 | AC-6 |
| TC-HRD-009-LBL | Manual | P2 | All "(proposed)" label values | Review with BA/product | Each approved or changed through catalogue | AC-4 |
