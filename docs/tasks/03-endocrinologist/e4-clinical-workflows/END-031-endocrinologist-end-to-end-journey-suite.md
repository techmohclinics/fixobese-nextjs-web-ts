# END-031 — Endocrinologist end-to-end journey suite

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | BACKLOG |
| Blocked by | Feature tasks and a sandbox with deterministic clock and OTP fixtures |
| Depends on | END-030 and all feature tasks; FND-007..FND-012 |
| FRD reference | DEVELOPMENT_PLAN 8 (Endocrinologist E2E, Release gates) |

**Description** — Playwright journeys with synthetic patients, deterministic clock, OTP and API fixtures (never production health data). They are the release gate for the portal together with END-030.

**Scope** — In: journeys J1..J11, fixtures, CI wiring, screenshots on failure. Out: unit/component coverage (in feature tasks), load tests (HRD).

**Acceptance criteria**
- AC-1 Given the suite, Then journeys J1 sign-in/OTP/home, J2 patient filters and details, J3 first prescription (Start) with PDF, J4 titration (Step-up with overlap), J5 Stop, J6 invalid prescription combinations, J7 flags review/action, J8 referrals, J9 masters uniqueness and OASIS mapping, J10 package assignment only, J11 session timeout and logout run green in CI.
- AC-2 Given each journey, Then it also asserts audit entries (actor, role, action, record, UTC timestamp) and the expected notification events.
- AC-3 Given fixtures, Then a deterministic clock (set to 2026-12-08 08:00 Asia/Kolkata) and OTP are used; tests are independent and reset data between runs.
- AC-4 Given a failing journey, Then screenshots, trace and API logs (redacted) are attached and the pipeline blocks the release.
- AC-5 Given accessibility smoke checks (keyboard, focus trap in dialogs/viewer) inside the journeys, Then they pass.

**Checklist** — [ ] Dev (suite)  [ ] Labels (journeys assert via label keys, not literals, except exact FRD strings)  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter (sandbox)  [ ] Accessibility  [ ] Responsive (one run at 1366x768 and one at tablet width)  [ ] Tests written  [ ] Docs (runbook)

**UI labels** — none.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-031-01 | E2E | P0 | Invite-activated Endocrinologist; fixture OTP | J1: sign in, wrong password once ('Email or password is incorrect. 4 attempts left.'), correct login, OTP | Lands on My Patients; 'Endocrinologist' chip | AC-1 |
| TC-END-031-02 | E2E | P0 | 12 patients (mixed onboarding) | J2: use each chip; open patient; check tabs | Chips exclusive; footer 'N of M · Clinic A · Surat'; Overview first | AC-1 |
| TC-END-031-03 | E2E | P0 | Patient FXO-0012 no meds | J3: Prescribe -> Semaglutide 0.25 mg, Once Weekly, Wednesday, 4 Week, start 09 Dec 2026 -> Issue | RX-2026-0001; viewer; Download name; history 'Starting dose'; audit + activity; patient push 'New prescription from …' | AC-1, AC-2 |
| TC-END-031-04 | E2E | P0 | Ongoing 0.25 mg until 05 Jan 2027 | J4: Step-up 0.5 mg start 15 Dec 2026 | Old step ends 14 Dec; new step 'Dose increased'; scheduled push on 15 Dec | AC-1, AC-2 |
| TC-END-031-05 | E2E | P0 | Ongoing Metformin | J5: Stop 'Side effects' start today | 'Stopped on 08 Dec · Side effects · Dr Mehta'; stop push; status Stopped | AC-1, AC-2 |
| TC-END-031-06 | E2E | P0 | Fixtures | J6: row without dosage; duplicate medicine; Start on ongoing; Step-up without course; Stop without reason; inactive medicine; start date +61 days; 1,001-char note; 10 MB + 1 file | Each exact message; no prescription/RX consumed | AC-1 |
| TC-END-031-07 | E2E | P1 | Escalated flag | J7: review, mark actioned | Row cleared; activity text exact; patient list Flag '—' | AC-1, AC-2 |
| TC-END-031-08 | E2E | P1 | Patient with referral Dietitian | J8: tick Personal trainer, save; then untick all | Activity texts; calendars unlock/lock fixture | AC-1 |
| TC-END-031-09 | E2E | P1 | Masters | J9: duplicate name; duration 3 Day twice; lab test mapped hba1c twice; deactivate medication | Exact duplicate/mapping messages; inactive not prescribable, still in history | AC-1 |
| TC-END-031-10 | E2E | P1 | Active package list | J10: assign package; try creating package (no UI; API 403) | End date calculated read-only; assigned; no CRUD | AC-1 |
| TC-END-031-11 | E2E | P1 | Fake clock | J11: idle 30 minutes with unsaved prescription; log out | Timeout message; form discarded; logout returns to sign-in | AC-1 |
| TC-END-031-12 | E2E | P1 | All journeys | Inspect audit/notification fixtures | Entries per AC-2 | AC-2 |
| TC-END-031-13 | A11y | P2 | Journeys J3, J9 | Keyboard-only run | Completed without mouse; focus traps ok | AC-5 |
