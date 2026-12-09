# HRD-007 — End-to-end suites per portal and cross-portal master release test-case matrix

| Field | Value |
| ----- | ----- |
| Epic | H3 — End-to-end, contracts, acceptance |
| Portal | Dietitian, Endocrinologist, Personal trainer |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | BACKLOG |
| Blocked by | feature epics (SHR/END/DIE/TRN) deliverable per scenario; OD-1 and OD-2 for sandbox auth/OTP |
| Depends on | FND-019, HRD-001, all portal epics |
| FRD reference | DEVELOPMENT_PLAN.md section 8 (Diet / Endocrinologist / Trainer E2E bullets), sections 5, 6, 13.4 |

**Description** — Playwright E2E suites per portal that run against the stack with a mocked or sandbox ERPNext, deterministic clock, OTP `123456` fixture and synthetic patients. Scenario inventory below is the source list: each row is a test case and also an acceptance item for the feature task that implements it. A cross-portal master matrix maps capabilities to the three portals and to the scenario ids; HRD-010 uses it as the release checklist.

**Scope**
- In: three suites (`e2e/dietitian`, `e2e/endocrinologist`, `e2e/trainer`) plus `e2e/shared`; fixtures: accounts per role (+ deactivated, wrong-role, locked), patients (consult-qualified, no-consult, multi-clinic, assigned/unassigned trainer), masters, packages; page objects; parallel-safe data setup/teardown; tagging `@p0` for release gate; screenshots/traces on failure; every scenario id appears in the test title.
- Out: authorization matrix (HRD-001), edge/time mechanics (HRD-002), UAT (HRD-009), contract tests against real ERPNext (HRD-008).

**Acceptance criteria**
- AC-1 Given the inventory, then every scenario below has an automated E2E test (or a documented manual exception with reason) and all `@p0` scenarios pass on every release candidate.
- AC-2 Given each suite, then it starts from sign-in (real flow with OTP fixture, not a cookie shortcut) in at least the sign-in scenarios and may use session-fixture shortcuts elsewhere.
- AC-3 Given exact FRD messages in the scenario expectations, then tests assert the exact catalogue text (for example "Targets saved · patient app updated"), not a regex of partial text.
- AC-4 Given a failed scenario, then trace, screenshot, and server log (redacted) are attached to the CI run.
- AC-5 Given the master matrix, then each capability row has at least one P0 E2E and one authz case (from HRD-001) per applicable portal, and no `D` cell lacks a negative test.
- AC-6 Given suite stability, then flake rate is below 2% over 20 runs; flaky tests are fixed or quarantined with an owner within 3 days.
- AC-7 Given the inventory, then Phase-2 exclusions in the FRDs (OCR, native video, ABDM/ABHA, pharmacy ordering, medication allergy/interaction alerts, dose-taken tracking, wearable sync, finance) are verified absent from the UI by a negative test.

**Checklist**
- [ ] Dev (harness, fixtures) · [ ] Labels (assert via catalogue) · [ ] Authorization (cross-check with HRD-001) · [ ] Audit (assert entries for mutations) · [ ] Notifications (assert in-portal and patient-event records) · [ ] API adapter (mock/sandbox) · [ ] Accessibility (smoke axe in each suite) · [ ] Responsive (Trainer phone project) · [ ] Tests written · [ ] Docs (scenario register)

**UI labels** — none (tests assert existing catalogue values).

**Scenario inventory = test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-007-01 | E2E | P0 | Dietitian priya.shah@fixobese.in active | Sign in, enter OTP 123456 | Lands on Diet tracking home; role chip "Dietitian"; sidebar groups Nutrition/Masters | AC-1, AC-2 |
| TC-HRD-007-02 | E2E | P0 | Same account | 4 wrong passwords, then 5th; then valid password | Messages "Email or password is incorrect. 4 attempts left." ... 5th "Too many attempts — this account is locked for 15 minutes. Reset your password to unlock it now."; valid password still locked | AC-1, AC-3 |
| TC-HRD-007-03 | E2E | P0 | Locked account; reset token | Forgot password with known and unknown email; reset with valid token; sign in | Identical confirmation "If an account exists for <email>, a reset link is on its way. It expires in 30 minutes."; success banner "Password updated — sign in with your new password."; lock cleared | AC-1, AC-3 |
| TC-HRD-007-04 | E2E | P0 | Valid and expired invite | Activate with "Passw0rd1"; reopen link; open expired invite | Account active -> verification; reopened/expired: "This invite has expired. Ask your super-admin to send a new one." | AC-1 |
| TC-HRD-007-05 | E2E | P0 | Signed in, macro form edited unsaved | Advance clock 30 min; click | Signed out with "For security, you were signed out after 30 minutes of inactivity."; edits gone | AC-1 |
| TC-HRD-007-06 | E2E | P0 | Patients with 12/15, 6/15, 3/15 days logged | Open Diet tracking default; switch 7, 15, 30 | Default 15; period ends yesterday; table, panel, charts, log recalc; badges Committed (>=80%), Partly logging (50-79%), Not logging (<50%) | AC-1 |
| TC-HRD-007-07 | E2E | P0 | Patient X has no dietitian consult | Check Diet tracking list; open Macro targets for X; try save | X excluded from list; save blocked with "Book a dietitian consult first — this patient uses the general RDA guide." | AC-1 |
| TC-HRD-007-08 | E2E | P0 | Consult patient | Enter kcal 799, 800, 4000, 4001; protein 19/20/300/301; carbs 19/20/500/501; fat 9/10/200/201; fibre 4/5/80/81 | Out-of-range rejected inline; boundaries accepted (ranges pending OD-4) | AC-1 |
| TC-HRD-007-09 | E2E | P0 | Targets form | kcal 1500, P100, C100, F50 (=1250, diff 16.7%); then P100, C120, F50 (=1330, diff 11.3%) | First shows soft warning (difference > 15%), save still allowed; second no warning | AC-1 |
| TC-HRD-007-10 | E2E | P1 | Template T (1800 kcal) | Apply, edit template in master, then Save | "Template applied — review, then save"; nothing persisted before Save; later template edit does not change saved targets | AC-1 |
| TC-HRD-007-11 | E2E | P0 | Patient with logs | Save new target today; open historical day | "Targets saved · patient app updated" toast + activity entry; yesterday's comparison uses the target in force then (effective-dated) | AC-1 |
| TC-HRD-007-12 | E2E | P0 | Patient without saved targets | Try publishing plan; then save targets and publish | Publish blocked "Save macro targets first."; after saving, publish succeeds | AC-1 |
| TC-HRD-007-13 | E2E | P0 | Plan builder | Name 61 chars; start date yesterday; 16th item in a meal; quantity 0, 1.234, 1.25; note 101 chars | 61-char name, past date, 16th item, 0, 1.234, 101-char note rejected; 60-char name, 15 items, 1.25 accepted | AC-1 |
| TC-HRD-007-14 | E2E | P0 | Published plan v1 | Edit; save draft; republish | Draft created; v1 remains active until republish; version history lists v1, v2; patient push "Your diet plan was updated by <dietitian>" recorded (if setting on); activity entry | AC-1 |
| TC-HRD-007-15 | E2E | P0 | Consultation with valid Meet link and invalid link | Join; attempt invalid; mark attended (today, past, tomorrow) | Valid opens new tab with noopener; activity "Joined the online consult with <patient>"; invalid does not open; attended allowed today/past only; no undo for Dietitian; empty lists "No consultations today." / "No upcoming consultations." | AC-1 |
| TC-HRD-007-16 | E2E | P1 | Diet templates master | Add "Low carb"; add "low carb"; delete with confirm | Duplicate: "A record with this name already exists."; delete asks confirmation; patients' saved targets unchanged; empty state "No diet templates yet."; footer "Used in the dietitian's macro targets · N records" | AC-1 |
| TC-HRD-007-17 | E2E | P1 | My Patients | Use chips All/Onboarding pending/Onboarding complete/Active/Inactive/Flagged; filter with no match; post empty comment | One chip active at a time; "No patients match these filters."; footer "N of M · clinic"; "Type a comment first" | AC-1 |
| TC-HRD-007-18 | E2E | P0 | Endocrinologist (clinic X) active; Dietitian-only account | Sign in/OTP; then try the Dietitian-only account on Endocrinologist portal | Lands on My Patients; wrong-role shows "This account doesn't have Endocrinologist access." | AC-1 |
| TC-HRD-007-19 | E2E | P0 | Patients in clinics X and Y | Open My Patients; filter chips; search | Only clinic X patients; score bands Minimal/Low green, Moderate blue, High amber, Very high red; no Add patient | AC-1 |
| TC-HRD-007-20 | E2E | P0 | Patient details | Record body fat 2.9, 3.0, 70.0, 70.1, 12.34 and muscle 9.9, 10.0, 70.0, 70.1 | 2.9, 70.1, 12.34, 9.9, 70.1 rejected; 3.0, 70.0, 10.0 accepted (one decimal) | AC-1 |
| TC-HRD-007-21 | E2E | P0 | Valid prescription | Issue medicine with dosage, duration, when-to-take; attach 10 MB PDF | Immutable; sequential RX ID; PDF `RX-YYYY-NNNN.pdf` opens with Download/Close; dose steps, activity and patient notification "New prescription from <clinic>" recorded | AC-1 |
| TC-HRD-007-22 | E2E | P0 | Prescribe form | Start on ongoing medicine; titration without ongoing; Stop without reason; duplicate medicine; inactive medicine; missing dosage/time; weekly dosage without day; instructions 201 chars; start today-8, today-7, today+60, today+61; note 1001 chars; attachment 10 MB + 1 byte and .exe | Each invalid combination rejected with its message; today-7, today+60, 200-char instructions, 1000-char note, 10 MB accepted | AC-1 |
| TC-HRD-007-23 | E2E | P0 | Ongoing medicine step | Step-up with overlapping start; Stop | Prior step ends the day before new start; Stop ends on start date; dose history preserved; change-type preselect (higher strength Step-up, lower Step-down, equal Maintain, none Start); Stop reasons Course completed/Side effects/Not effective/Patient request/Other | AC-1 |
| TC-HRD-007-24 | E2E | P0 | PDF service failing after save; two concurrent issues | Issue; retry; issue concurrently | Prescription saved once with clear failure and retry for PDF; no duplicate RX numbers; no success state until server confirms | AC-1 |
| TC-HRD-007-25 | E2E | P0 | Open flag on patient | Review; Mark actioned | Removed from Wellbeing flags, patient list and Admin Flags queue; activity "Actioned the wellbeing flag for <patient> (<flag>)"; empty "No open wellbeing flags." | AC-1 |
| TC-HRD-007-26 | E2E | P1 | Patient with Dietitian referral | Preselect shown; add Psychologist; clear all; save each | Activity "Referred <patient> to <consultants>"; empty selection clears referrals | AC-1 |
| TC-HRD-007-27 | E2E | P0 | Five masters | Duplicate name; Duplicate duration "3 Month"; two lab tests to same OASIS field; deactivate in-use medicine; delete in-use master | Uniqueness/one-to-one enforced; inactive medicine not prescribable but visible in history; in-use deletion archives (OD-3) | AC-1 |
| TC-HRD-007-28 | E2E | P0 | Packages at clinic X (active) and Y | Assign package; try clinic Y package; try package create | Only active package of patient's clinic with start date; end date read-only; both mandatory; no package CRUD UI/endpoint | AC-1, AC-5 |
| TC-HRD-007-29 | E2E | P1 | All mutations in END suite | Inspect audit/notification records | Each create/update/delete has user, role, action, record, `YYYY-MM-DDTHH:MM:SS.SSSZ`; no sensitive payloads | AC-1 |
| TC-HRD-007-30 | E2E | P0 | Trainer account; Endocrinologist account on trainer portal | Sign in with OTP; wrong role | Lands on Today (no clinic picker); wrong role "This account doesn't have Personal trainer access."; lockout identical to Dietitian | AC-1 |
| TC-HRD-007-31 | E2E | P0 | Trainer T1 clinics A/B; patients P1 (T1,A), P2 (T2,A), P3 (T1,C unauthorised) | Open My Patients and direct URLs | Only P1; P2 and P3 behave as non-existent | AC-1, AC-5 |
| TC-HRD-007-32 | E2E | P0 | Trainer on marking screen | Admin deactivates account; save marks | Save rejected; signed out with deactivated message; no mark stored | AC-1 |
| TC-HRD-007-33 | E2E | P0 | Plan builder | Name 41 chars; length 0, 1, 12, 13 weeks; 16th exercise/day; reps 0/1/200/201; weight 300/300.1/12.34; duration 0 min/1 min/5 h/5 h 1 min; note 301 chars; inactive exercise | 41 chars, 0, 13, 16th, 0, 201, 300.1, 12.34, 0 min, >5 h, 301 rejected; 1, 12, 15 exercises, 1, 200, 300, 1 min, 5 h accepted; inactive not selectable | AC-1 |
| TC-HRD-007-34 | E2E | P0 | Patient with last plan | Start from Blank / Copy last / Copy other patient; Increase by +2 reps, +2.5 kg; preview; publish | Copies correct; overlapping start rejected; default start next Monday or after current plan; publish records patient event "Your new workout plan is ready" | AC-1 |
| TC-HRD-007-35 | E2E | P0 | Published plan, today mid-week | Edit past day; edit today/future; end with reason; extend 0, 1, 4, 5 weeks | Past read-only; today's marking preserved; extend 1-4 ok, 0 and 5 rejected; patient event "Your trainer updated your plan" | AC-1 |
| TC-HRD-007-36 | E2E | P0 | Phone viewport 390x844 | Mark exercise with 10 sets, then 11th; reps 0/200/201; weight 0/300/300.1; no sets checked; mark-all | 11th set, 201, 300.1, no checked set rejected; trainer exercises before personal; no future date | AC-1 |
| TC-HRD-007-37 | E2E | P0 | Patient-marked exercise; clock 23:59:59 and 00:00:00 local | Trainer marks over patient; undo at both times | Trainer mark replaces, patient version in history, "Marked by trainer"; undo allowed 23:59:59, refused after local midnight; duplicate mark overwritten not duplicated | AC-1 |
| TC-HRD-007-38 | E2E | P1 | Library with exercises by T1 and T2 | T1 adds duplicate name; edits own; edits/deactivates T2's; toggles patient visibility | Duplicate rejected; own editable; T2's blocked; visibility control absent for trainer | AC-1 |
| TC-HRD-007-39 | E2E | P1 | Back-dated window default 2 days; session-request alert | Mark day N-2 and N-3; use alert shortcut; dismiss alert | N-2 allowed, N-3 rejected; "Add session date" opens Session dates; dismissed alert remains in history | AC-1 |
| TC-HRD-007-40 | E2E | P2 | No plans/patients | Open Today and My Patients | "Nothing planned for today." and "No patients are assigned to you at this clinic yet." | AC-1 |
| TC-HRD-007-41 | E2E | P1 | UI with all three roles | Search UI for Phase-2 and finance items | None present (OCR, native video, ABDM/ABHA, pharmacy order, allergy alerts, dose-taken tracking, wearable, billing) | AC-7 |
| TC-HRD-007-42 | Manual | P2 | CI history | Compute flake rate over 20 runs | < 2% | AC-6 |
| TC-HRD-007-LBL | Unit | P2 | Catalogue | Assert every exact-message expectation above is read from the catalogue by key, not a literal in tests | Pass | AC-3 |

**Cross-portal master release test-case matrix** (every capability x portal; cell = scenario ids that must pass; `-` = not applicable, negative case is in HRD-001; `@p0` = release blocking)

| Capability | Dietitian | Endocrinologist | Personal trainer |
| ---------- | --------- | --------------- | ---------------- |
| Sign-in, OTP, role routing | 01, 18 @p0 | 18 @p0 | 30 @p0 |
| Lockout, reset, invite | 02, 03, 04 @p0 | same flow (run once per role in CI) | 30 @p0 |
| Idle timeout and logout | 05 @p0 | run 05 as Endocrinologist | run 05 as Trainer |
| Deactivation / session revocation | HRD-002-09 | HRD-002-09 | 32 @p0 |
| Scope: care team / clinic / assignment | HRD-001-05, 17 | HRD-001-05, 19 | 31 @p0 |
| Patient list and filters | 17 | 19 | 31, 40 |
| Patient details (read-only sections) | 17 | 20, 19 | 31 (health notes read-only) |
| Prescription view / issue / titrate / PDF | view only (HRD-001-02) | 21-24 @p0 | view only (health notes) |
| Macro targets, templates, effective dates | 06-11, 16 @p0 | - | - |
| Diet plans draft/publish/version | 12-14 @p0 | read-only card | - |
| Consultations join / mark attended | 15 @p0 | 29 (join/attended per END suite) | - |
| Wellbeing flags, referrals | - | 25, 26 @p0 | - |
| Masters CRUD / archive | 16 | 27 @p0 | library 38 |
| Body fat / muscle readings | - | 20 @p0 | - |
| Package assignment | - | 28 @p0 | - |
| Exercise plans (build/copy/publish/edit/end/extend) | - | view only | 33-35 @p0 |
| Marking, replacement, undo, backdating | - | view only | 36-39 @p0 |
| Notifications (in-portal) and patient events | 14, 15 | 21, 25, 29 | 34, 35, 37, 39 |
| Audit trail | 11, 15 | 29 @p0 | 37 |
| Time and rollover edge cases | HRD-002 | HRD-002 | HRD-002 |
| Accessibility | HRD-003 | HRD-003 | HRD-003 (phone/tablet 08) |
| Performance (2500 rows) | HRD-004 | HRD-004 | HRD-004 |
| Phase-2/finance absence | 41 | 41 | 41 |
