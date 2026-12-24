# DIE-012 — Consultations for Dietitian

| Field | Value |
| ----- | ----- |
| Epic | D3 Patients and consultations |
| Portal | Dietitian |
| Type | Task |
| Priority | P1 |
| Initial status | BLOCKED (SHR-010) |
| Blocked by | SHR-010, OD-1 (follow-up series trigger contract) |
| Depends on | SHR-010, DIE-013 |
| FRD reference | Dietitian.txt 6, 6.1, 6.2; m3 / DEVELOPMENT_PLAN 5.A.3 |

**Description** — Configure the shared Consultations list for the Dietitian: dietitian visits only, role subtitle and info note, visit context text, Open -> Macro targets, Join (new tab, activity), Mark Attended (today/past only, no undo) and its side effect of offering the 7-visit series in the patient app.

**Scope** — In: role config for SHR-010, subtitle and note labels, context labels, Open route, follow-up trigger integration call. Out: list/join/attend internals (SHR-010); Meet/Zoom link entry (front desk, other portal).

**Acceptance criteria**
- AC-1 Given the screen, Then subtitle "Your dietitian visits — join online ones with the link the front desk added, open the patient, and mark them attended." and the note "Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom." are shown.
- AC-2 Given lists "Today" and "Upcoming" with counts, Then only visits of this dietitian appear: free first consult shows "Free dietitian consult"; series visits show "Follow-up 3 of 7".
- AC-3 Given Open is clicked on a row, Then Macro targets opens for that patient (consult patient by definition) - patient preselected.
- AC-4 Given an online visit with link, Then Join opens the link in a new tab (safe link rules, FND-016) and records "Joined the online consult with <patient>" in the activity log; without a link, "Link pending" is shown and no Join.
- AC-5 Given Mark Attended on a today's or past visit, Then status becomes "Attended" and activity is recorded; the control is absent for future visits, and absent after attendance (no undo; Admin corrects).
- AC-6 Given the free first dietitian consult is marked attended, Then the system flags the patient so the patient app offers "Continue with your dietitian?" (the 7-visit series); the side effect is verified through the integration (contract OD-1) and a failure to flag shows a non-blocking warning while the attended status is still saved (flag retry queued).
- AC-7 Given marking a follow-up visit attended, Then no series offer is triggered.
- AC-8 Given double click on Mark Attended, Then one status change and one activity entry result (idempotent).
- AC-9 Given empty lists, Then "No consultations today." and "No upcoming consultations."

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: own visits only; patient in care team
- [ ] Audit: Join and Mark Attended in activity log and audit trail
- [ ] Notifications: patient-app offer trigger (integration)
- [ ] API adapter: SHR-011 + attended side-effect call
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs: note on integration dependency

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_CONSULT_SUBTITLE | Your dietitian visits — join online ones with the link the front desk added, open the patient, and mark them attended. | Subtitle |
| DIET_CONSULT_INFO_NOTE | Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom. | Info note |
| DIET_CONSULT_CONTEXT_FOLLOW_UP | Follow-up {n} of {total} | Patient cell context |
| DIET_CONSULT_CONTEXT_FREE_FIRST | Free dietitian consult | Patient cell context |
| DIET_CONSULT_OPEN_BUTTON | Open | Action |
| DIET_CONSULT_SERIES_FLAG_WARNING | Visit marked attended, but the follow-up offer could not be sent. We will retry. | Warning |
| existing: CONSULT_TODAY_TITLE, CONSULT_UPCOMING_TITLE, CONSULT_*_COLUMN, CONSULT_JOIN_*, CONSULT_LINK_PENDING, CONSULT_MARK_ATTENDED_BUTTON, CONSULT_ATTENDED_BADGE, CONSULT_EMPTY_TODAY ("No consultations today."), CONSULT_EMPTY_UPCOMING ("No upcoming consultations."), CONSULT_ACTIVITY_JOINED (SHR-010) | — | Shared |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-012-01 | Component | P1 | — | Render | Subtitle and note exact | AC-1 |
| TC-DIE-012-02 | Component | P1 | Visits: free first (FXO-0042), follow-up 3 of 7 (FXO-0043) | Render | "Free dietitian consult"; "Follow-up 3 of 7" | AC-2 |
| TC-DIE-012-03 | Authz | P0 | Another dietitian's visit and an Endocrinologist visit exist | Load | Not shown; direct API fetch denied | AC-2 |
| TC-DIE-012-04 | E2E | P1 | — | Click Open | /macro-targets?patient=FXO-0042 | AC-3 |
| TC-DIE-012-05 | E2E | P0 | Online visit with Meet link; one without | Click Join; observe other | New tab; activity "Joined the online consult with Anita Rao"; second "Link pending", no Join | AC-4 |
| TC-DIE-012-06 | E2E | P0 | Visit today; visit in 6 days; visit yesterday | Mark attended on each | Allowed today and yesterday; absent for future; after attend, no undo control | AC-5 |
| TC-DIE-012-07 | API | P0 | Free first consult | Mark attended | Patient flagged for series offer (integration mock called once) | AC-6 |
| TC-DIE-012-08 | API | P1 | Flag call fails | Mark attended | Status Attended saved; warning shown; retry queued | AC-6 |
| TC-DIE-012-09 | API | P1 | Follow-up 3 of 7 | Mark attended | No series offer call | AC-7 |
| TC-DIE-012-10 | E2E | P1 | — | Double-click Mark Attended | One activity entry | AC-8 |
| TC-DIE-012-11 | Component | P2 | No visits | Render | Both empty texts | AC-9 |
| TC-DIE-012-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24)
- No new screen was needed: the shared Consultations list (SHR-010) already shows the Dietitian's own visits with the exact subtitle and info note, Join, Mark attended (today or past, no undo, idempotent), and Open to Macro targets with the patient chosen. Series context comes from the ERP's `uses` text (for example the nutritionist trial, or `3 of 7 dietitian visits`) because the ERP's `series_label` is always null (open ERP question). The free-consult-attended flag and its warning (AC-6, AC-7) happen on the ERP side; the portal has no call for them. Tests TC-DIE-012-01, 02, 04, 11. Not checked in a browser or against the real ERP.
