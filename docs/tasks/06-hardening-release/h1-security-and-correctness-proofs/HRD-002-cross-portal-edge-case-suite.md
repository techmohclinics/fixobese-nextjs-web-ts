# HRD-002 — Cross-portal edge-case suite

| Field | Value |
| ----- | ----- |
| Epic | H1 — Security and correctness proofs |
| Portal | All three |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | BACKLOG |
| Blocked by | OD-6 (clinic timezone, idle-activity definition, undo cutoff source), OD-1 (concurrent edit behaviour) |
| Depends on | HRD-001, FND-011, FND-014, FND-015, FND-017, FND-019 |
| FRD reference | DEVELOPMENT_PLAN.md section 6 (all bullets), section 13.4 (extra test cases) |

**Description** — Automated and manual cases for the edge conditions in plan section 6 that cut across portals: time handling, concurrency, scope changes while pages are open, audit failures and notification races. Feature-specific edge cases stay in their own tasks; this suite owns the shared mechanics and verifies that each portal uses them.

**Scope**
- In: fake-clock tests (clinic timezone Asia/Kolkata, UTC storage); concurrency harness; scope-change-while-open; role change; audit-failure; notification races; session/idle edges; list edges.
- Out: portal-specific clinical edge cases (prescriptions, diet plans, exercise marking) which are in HRD-007 scenario inventory and the respective feature tasks.

**Acceptance criteria**
- AC-1 Day boundary: given clinic time 23:59:59 IST on 2026-12-31 (18:29:59Z) and 00:00:00 IST 2027-01-01 (18:30:00Z), then "today", "yesterday", "ends yesterday" (Dietitian 7/15/30 period), back-dated marking window and undo-until-end-of-local-day all use the clinic-local date and flip at local midnight, not UTC midnight; a UTC-based server and a browser in another timezone (for example America/New_York) show the same business date.
- AC-2 Month/year rollover: given 2026-12-31 -> 2027-01-01 and 2027-02-28 -> 2027-03-01, then 7/15/30-day windows, week grids (Mon-Sun), plan end-date calculations, dose duration in calendar months and "Last 7 days" cover the correct dates with no off-by-one and no duplicate/missing day.
- AC-3 Leap day: given 2028-02-29, then dates render and calculate correctly (calendar-month dose step starting 2028-01-31 + 1 month ends 2028-02-29 as per backend rule; plan week crossing 2028-02-29 has 7 days); 2027-02-29 is rejected as invalid.
- AC-4 Server vs local timezone: given a browser timezone different from the clinic timezone, then date pickers constrain by clinic date, and timestamps display clinic-local; the audit stores UTC ISO `YYYY-MM-DDTHH:MM:SS.SSSZ`.
- AC-5 Concurrent edits: given two users (or tabs) editing the same record (macro targets, diet plan, master record, exercise plan), when both save, then the second receives a conflict (409) and no silent overwrite occurs; each portal shows the conflict message and keeps its form data until the user chooses (FND-017).
- AC-6 Care-team reassignment while a page is open: given a Dietitian on a patient page, when Admin removes them from the care team, then the next action or refresh shows not-found; cached lists no longer contain the patient; open notifications for the patient show the unavailable message (FND-014).
- AC-7 Role change/deactivation while signed in: given Admin changes the user's role or deactivates the account, then the next request ends the session within 60 s (FND-011); no unsaved write persists.
- AC-8 Audit failure: given the audit store fails, then denied/failure events do not block the user flow (logged to ops), and mutations follow the OD-1 policy (default: reject with `ERR_SERVER` rather than commit unaudited); no partial state.
- AC-9 Notification races: given duplicate delivery, out-of-order arrival, mark-read in two tabs, and a notification whose target was deleted/reassigned, then results match FND-014 AC-5..AC-7 with no error toasts.
- AC-10 Session edges: given 30-minute idle boundary (29:59 vs 30:00), resend at 29 s vs 30 s, OTP at 9:59 vs 10:01, reset token at 29:59 vs 30:01, lock at 14:59 vs 15:01 after the 5th failure, then each flips exactly at the threshold.
- AC-11 Lists: given empty results, one result, exactly 20, 21, 100, 101, 2500 and 2501 records, then pager, footer "N of M" and empty state are correct; search of a single character and trailing spaces behave.
- AC-12 Patient events from plan 13.4: given stop-medicine push, dose-step start-date push, back-dated window boundary (day N allowed, day N+1 rejected), undo cutoff at local midnight, and diet-plan-hidden-until-published, then each behaves as specified (owned by feature tasks; this suite verifies they are covered by a test).

**Checklist**
- [ ] Dev (fake-clock/concurrency helpers) · [ ] Labels: n/a · [ ] Authorization (scope-change cases) · [ ] Audit · [ ] Notifications · [ ] API adapter (mock conflict/version) · [ ] Accessibility: n/a · [ ] Responsive: n/a · [ ] Tests written · [ ] Docs (edge-case register in the PR)

**UI labels** — none new (uses `ERR_*`, `NOTIF_*`, `AUTH_*` keys of FND tasks).

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-002-01 | Unit | P0 | Clock 2026-12-31T18:29:59Z then 18:30:00Z, tz Asia/Kolkata | Compute today/yesterday/period end | 31 Dec then 01 Jan; 15-day period ends 30 Dec then 31 Dec | AC-1 |
| TC-HRD-002-02 | E2E | P1 | Browser tz America/New_York, clinic IST | Open Diet tracking and Trainer marking | Same business dates as IST; picker disallows IST-future date | AC-1, AC-4 |
| TC-HRD-002-03 | Unit | P0 | Clock 2027-01-01 | 7/15/30-day windows ending yesterday | Windows end 2026-12-31 and start 2026-12-25 / 12-17 / 12-02 | AC-2 |
| TC-HRD-002-04 | Unit | P1 | 2027-02-28 -> 03-01 | Week grid and 7-day window | Mon-Sun correct; no missing day | AC-2 |
| TC-HRD-002-05 | Unit | P1 | 2028-02-29 | Plan week and calendar-month step from 2028-01-31 | 29 Feb valid; step end 2028-02-29; 2027-02-29 rejected | AC-3 |
| TC-HRD-002-06 | Unit | P0 | Audit write at 2026-12-08T09:15:03.007Z | Store and render in IST | "YYYY-MM-DDTHH:MM:SS.SSSZ" stored; displayed 14:45 IST | AC-4 |
| TC-HRD-002-07 | E2E | P0 | Two sessions editing same macro targets (v5) | Save A then save B | B gets 409 conflict message; data not overwritten; B's edits retained until choice | AC-5 |
| TC-HRD-002-08 | Authz | P0 | Dietitian on patient page; Admin removes link | Save; reload; open old notification | Not-found state; patient absent from list; "This item is no longer available." | AC-6, AC-9 |
| TC-HRD-002-09 | Authz | P0 | Active session; Admin deactivates/changes role | Next click within 60 s | Session ended; no unsaved write persists | AC-7 |
| TC-HRD-002-10 | API | P0 | Audit sink failing | Denied write; then a mutation | Denied: normal 403 + ops log; mutation: ERR_SERVER, nothing committed | AC-8 |
| TC-HRD-002-11 | Component | P1 | Duplicate/out-of-order notifications | Feed poll results | Deduped; ordered by createdAt; two-tab read race no error | AC-9 |
| TC-HRD-002-12 | Unit | P0 | Fake clock thresholds | Test idle 29:59/30:00, resend 29/30 s, OTP 9:59/10:01, reset 29:59/30:01, lock 14:59/15:01 | Flip exactly at threshold | AC-10 |
| TC-HRD-002-13 | Component | P1 | Datasets 0,1,20,21,100,101,2500,2501 | Render list at each size setting | Footer/pager/empty correct (for example 21 rows at size 20 -> "20 of 21" then page 2 "1 of 21") | AC-11 |
| TC-HRD-002-14 | Manual | P1 | Test-case register | Verify each plan 13.4 case maps to an automated test id | Mapping complete | AC-12 |
| TC-HRD-002-LBL | Unit | P3 | n/a | No new strings | Pass | All |
