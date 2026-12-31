# SHR-003 — Care team and Upcoming visits

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (Endocrinologist, Dietitian; Trainer uses care-team variant) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-002, SHR-013, SHR-011 |
| FRD reference | Endo §4.2, §4.3; Dietitian §5.1; Gym Trainer §4.1 (Care team) |

**Progress (2026-12-14)** — Built: `CareTeamCard` (full and trainer variants, no controls, long names cut with the full text in `title`), `UpcomingVisitsCard` (soonest first, past dropped, role and mode), both mounted on the Overview tab. They read the same `portal.patient.overview` call as the header (`GET /api/patients/<id>` now returns `{header, careTeam, visits}`; a card the ERP returns as null is not drawn). Tests TC-SHR-003-01, 02, 04, 05, 06, 07, 08, 09. Open: the cards share one request, so a failure shows the whole-page error rather than a per-card error (TC-SHR-003-10 not done); refetch on window focus (AC-4) not done; if the ERP gives several people for a role they are joined with commas; unknown ERP consultant roles show without a role word.

**Description.** Two read-only cards on Overview. Care team shows who is assigned (4 roles), auto-filled from the clinic by the admin side; staff cannot change it. Upcoming visits lists all upcoming visits for the patient across all consultants, soonest first.

**Scope**
- In: `CareTeamCard` (variants: `full` with 4 roles; `trainer` with Endocrinologist and Dietitian only, as in Gym Trainer FRD §4.1 'view-only'), `UpcomingVisitsCard`, empty states, loading/error.
- Out: editing the care team (Admin), booking/moving/cancelling visits (Admin / front desk), consultation actions (SHR-010).

**Acceptance criteria**
- AC-1 Given a patient, Then Care team shows four rows in this order: Counsellor, Endocrinologist, Dietitian, Personal trainer, each with the assigned person's name.
- AC-2 Given a role is unassigned, Then that row shows '—'.
- AC-3 Given any staff role, Then the card has no edit controls (no buttons, inputs or links to change the team); a note is not required.
- AC-4 Given the patient's clinic changes (server updates care team), When the page is refetched, Then the new names are shown without a client-side cache of the old team beyond the stale time (default 30 s) and a visible refetch on window focus.
- AC-5 Given the `trainer` variant, Then only Endocrinologist and Dietitian are listed (names, view-only).
- AC-6 Given upcoming visits, Then rows are ordered soonest first and each shows date/time ('Today · HH:MM' for today, otherwise 'Ddd D Mon · HH:MM'), the consultant role (e.g. 'Dietitian') and the mode ('In-person' or 'Online').
- AC-7 Given no upcoming visits, Then the card shows 'No upcoming visits.'
- AC-8 Given cancelled or past visits, Then they are not listed (the server returns upcoming only; the UI also filters `startsAt < now` defensively).
- AC-9 Given visits of other consultants, Then they are still listed (all consultants, FRD 4.3); no consultant-specific details beyond role and mode are shown (no meeting link, no notes).
- AC-10 Given a consultant name is long (60 characters), Then it wraps/truncates with the full text available via title/aria-label and does not overflow the card.

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (read only, server scope)  [ ] Audit (N/A)  [ ] Notifications (N/A: refetch on 'Visit booked/moved/cancelled' notification when delivered)  [ ] API adapter (`getCareTeam`, `getUpcomingVisits`)  [ ] Accessibility (definition list semantics for care team, list for visits)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_CARE_TEAM_TITLE | Care team | Card title |
| PATIENT_CARE_TEAM_UNASSIGNED_LABEL | — | Unassigned role (alias of PATIENT_VALUE_NONE_LABEL; use existing) |
| PATIENT_VISITS_TITLE | Upcoming visits | Card title |
| PATIENT_VISITS_EMPTY | No upcoming visits. | Empty state |
| PATIENT_VISITS_ROW_LABEL | {when} · {role} · {mode} | Row text (screen-reader summary) |
| existing: PATIENT_ROLE_*_LABEL, PATIENT_VISIT_TODAY_LABEL, PATIENT_VISIT_DAY_LABEL, PATIENT_VISIT_MODE_*_LABEL, PATIENT_VALUE_NONE_LABEL (SHR-013) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-003-01 | Component | P0 | Team: Counsellor 'Meera Iyer', Endo 'Dr Rao', Dietitian 'Kavya N', Trainer unassigned | Render | 4 rows in order; trainer row '—' | AC-1, AC-2 |
| TC-SHR-003-02 | Component | P1 | any | Inspect DOM as Endo, Dietitian | No button/input/link in the card | AC-3 |
| TC-SHR-003-03 | E2E | P1 | Admin changes patient's clinic (care team changes) while page open | Return focus to the window | Care team refetches and shows new names within stale window | AC-4 |
| TC-SHR-003-04 | Component | P2 | Variant trainer | Render | Only Endocrinologist and Dietitian rows | AC-5 |
| TC-SHR-003-05 | Component | P0 | Visits: today 17:30 Endo online; 12 Dec 09:00 Dietitian in-person; 10 Dec 11:00 Counsellor online (unsorted input) | Render on 2026-12-08 | Order: 'Today · 17:30', 'Thu 10 Dec · 11:00', 'Sat 12 Dec · 09:00' with roles and modes | AC-6, AC-9 |
| TC-SHR-003-06 | Component | P1 | No visits | Render | 'No upcoming visits.' | AC-7 |
| TC-SHR-003-07 | Unit | P2 | Visit with startsAt in the past in payload | Render | Not displayed | AC-8 |
| TC-SHR-003-08 | Component | P3 | 60-char consultant name | Render at 320 px | No overflow; full name accessible | AC-10 |
| TC-SHR-003-09 | Authz | P0 | Out-of-scope patient | Request care team/visits via API | Same 404 as SHR-002 AC-7 | scope |
| TC-SHR-003-10 | Component | P1 | API 500 on visits | Render | Visits card shows section error; care team unaffected | error state |
| TC-SHR-003-LBL | Unit | P1 | none | Label check | Keys exist, no hard-coded text | all |
