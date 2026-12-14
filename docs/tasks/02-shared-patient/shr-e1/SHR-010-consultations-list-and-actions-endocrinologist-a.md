# SHR-010 — Consultations list and actions (Endocrinologist and Dietitian)

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (Endocrinologist: Clinical → Consultations; Dietitian: Nutrition → Consultations) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-6 (clinic timezone, needed for 'today' and relative times); OD-1 for real endpoints (fixture adapter meanwhile) |
| Depends on | SHR-013, SHR-011, SHR-002 (Open target for Endo), FND-016 (safe external link), FND UI primitives (table, pager, toast) |
| FRD reference | Endo §5, §5.1, §5.2, §10; Dietitian §6, §6.1, §6.2, §11; DEVELOPMENT_PLAN §5.A.3, §13.3 |

**Progress (2026-12-14)** — Built against the ERP: `ConsultationsList` at `/endocrinologist/consultations` and `/dietitian/consultations` (role sets the subtitle and the Open target; Dietitian Open points to `/dietitian/macro-targets?patient=<id>`, which DIE builds). Routes `GET /api/consultations?page&pageSize` (`portal.scheduling.consultations`: the ERP returns only the signed-in practitioner's own visits, so nothing about scope is sent), `POST /api/consultations/<id>/join` (`portal.scheduling.join`; the ERP records the join and gives the link; the link is returned only if it passes the host allow-list, otherwise 409 and nothing opens) and `POST /api/consultations/<id>/attended` (`mark_attended` with the browser's idempotency key; `VISIT_NOT_STARTED` / `OUTCOME_RECORDED` / `VISIT_NOT_OPEN` come back as stable codes). UI: Today and Upcoming with server counts, When (HH:MM, or day and time, with duration), Patient, mode (In clinic / Join · Google Meet / Join · Zoom / Link pending), status (Due now, in N min, in H h M min, in N days, Attended, plus Awaiting outcome and Didn't attend), Open, Mark attended (Today only, final, shown after the server confirms); refetch every 60 s and on window focus; status text ticks every 30 s. Tests TC-SHR-010-01, 02, 04, 05, 06, 08, 09, 10, 11, 12, 14, 16, 19. Differences from the task: the ERP has no visit context (`series_label` is always null until packages), so no context line; the join is recorded by the ERP in the same call, so there is no separate record-join request and no "couldn't be recorded" message (that label exists but is unused); the join link is fetched on click, never in the list; a visit from an earlier day that was never marked is not in either list (OD-new-SHR-7 stays open); the unknown "Starts at" link check relies on `TRUSTED_MEETING_HOSTS` or the default hosts; not checked in a browser.

**Description.** The consultant's own visit list with two lists, Today and Upcoming, each with a count. Online visits can be joined in a new tab (Google Meet / Zoom, links pasted by the front desk), the patient can be opened, and a visit can be marked attended. One component serves both roles; the subtitle, visit context text and the 'Open' target are role-specific props. The platform never creates meetings and never books/moves/cancels visits.

**Scope**
- In: Today and Upcoming lists with counts, columns When / Duration, Patient and context, Mode · Join, Status (relative time), actions Join, Open, Mark attended; empty states; role subtitle and the shared information note; refetch when a link is added/changed or a visit is booked/moved/cancelled; activity records for Join and Mark attended (server-written); safe external URL handling.
- Out: Booking, rescheduling, cancelling, adding links (Admin / front desk), Macro Targets screen (DIE), the patient-app 'Continue with your dietitian?' offer itself (patient app/backend), Admin correction of attended status (Admin portal), notification panel (FND).

**Role matrix**

| Item | Endocrinologist | Dietitian |
| ---- | --------------- | --------- |
| Subtitle | 'Your endocrinologist visits — join online ones with the link the front desk added, open the patient, and mark them attended.' | 'Your dietitian visits — join online ones with the link the front desk added, open the patient, and mark them attended.' |
| Information note | 'Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom.' | same |
| Visit context example | 'Monthly visit 2 of 3' | 'Follow-up 3 of 7' or 'Free dietitian consult' |
| Open | Patient Details (Section 4) | Macro Targets for the patient (Dietitian §7), patient pre-selected |
| Mark attended side effect | Activity entry only | Activity entry; first free dietitian consult marked attended makes the patient app offer the 7-visit series ('Continue with your dietitian?') — raised by the backend, not by the portal UI |

**Acceptance criteria**
- AC-1 Given Today and Upcoming, Then two lists are shown, each headed 'Today' / 'Upcoming' with a count of rows (for example 'Today' 3, 'Upcoming' 12) taken from the server total, not the page.
- AC-2 Given columns, Then each list shows: When (HH:MM for Today; 'Ddd D Mon · HH:MM' for Upcoming; duration below, e.g. '30 min'), Patient (name and visit context), Mode · Join, Status, and the action area (Join, Open, Mark attended).
- AC-3 Given context data, Then Endo rows show e.g. 'Monthly visit 2 of 3'; Dietitian rows show 'Follow-up 3 of 7' or 'Free dietitian consult'; an unknown context type shows no context line (no raw codes).
- AC-4 Given the mode, Then an in-person visit shows 'In clinic'; an online visit with a valid link shows 'Join · Google Meet' or 'Join · Zoom'; an online visit with no link shows 'Link pending' (no join control).
- AC-5 Given the status, Then relative time is shown: 'Due now' when the start time has passed and the visit is not attended; 'in 1 h 30 min' (< 24 h: 'in H h M min', minutes floored; < 1 h: 'in N min' with a minimum of 'in 1 min'); 'in 19 h 0 min'; 'in 6 days' (>= 24 h: floor to whole days; '1 day' singular, proposed); 'Attended' once marked. Times refresh every 30 s without refetching.
- AC-6 Given Join is clicked on an online visit with a link, Then the Google Meet / Zoom link opens in a new browser tab (`noopener,noreferrer`, via the shared external-link helper from FND-016) and the server records 'Joined the online consult with <patient>' in the activity log (visible in that patient's Activity).
- AC-7 Given the join-event recording fails, Then the tab still opens, one retry is made, and if it still fails a non-blocking inline message is shown ('The join couldn't be recorded in the activity log.', proposed); no success toast is shown for the recording.
- AC-8 Given a link that is not https, or whose host is not on the allow-list (meet.google.com, *.zoom.us, zoom.us; list confirmed with the client), Then no Join control is rendered, the row shows 'Link pending', and a diagnostic (no PHI) is logged.
- AC-9 Given Open, Then Endocrinologist navigates to that patient's details and Dietitian navigates to Macro Targets with the patient pre-selected (target comes from the role-provided `consultationOpenTarget`).
- AC-10 Given Mark attended on a visit that is today or in the past and not yet attended, When pressed, Then the server sets status Attended, the row shows 'Attended', the button disappears (no Undo in this portal) and the server records the action in the activity log and audit trail; success is shown only after server confirmation.
- AC-11 Given a visit in the Upcoming list (future date), Then Mark attended is not shown; a direct API call for a future-dated visit is rejected by the server (409/422) and the UI maps it to 'You can only mark today's or past visits as attended.' (proposed).
- AC-12 Given the user double-clicks Mark attended, Then exactly one request effect occurs (button disabled while pending; server idempotent: second call returns the same attended state without a second activity entry).
- AC-13 Given a Dietitian marks the patient's free first dietitian consult attended, Then the portal sends only the mark-attended request; the API test verifies the backend response/side effect that triggers the patient-app offer ('Continue with your dietitian?').
- AC-14 Given no visits today / none upcoming, Then 'No consultations today.' and 'No upcoming consultations.' are shown in the respective lists.
- AC-15 Given the front desk adds or changes the Meet/Zoom link (or books, moves, cancels a visit), Then the in-portal notification 'Online link added or changed' (or visit notification) is shown, clicking it opens Consultations with the affected row highlighted, and the list refetches on notification delivery, on window focus and every 60 s so the new link is joinable.
- AC-16 Given the list shows only the signed-in consultant's own visits, Then another consultant's visits (even for the same patient) never appear; patients outside the user's scope never appear.
- AC-17 Given a visit later today (not started), Then Mark attended is available (today's visits), 'in 3 h 0 min' is shown, and Join is available if a link exists.
- AC-18 Given cancelled visits, Then they are not listed; a visit moved to another day moves between lists on the next refetch.

**Open questions**
1. OD-new-SHR-7: FRD says Mark attended is for 'today's and past visits' but only Today and Upcoming lists exist, so past-day unattended visits cannot be reached. Proposed: add an 'Earlier, not yet marked' list or let Admin correct. Not built until confirmed.
2. 'Due now' threshold: implemented as start time <= now and not attended (stays 'Due now' for the rest of the day).
3. 'No undo' implies a mistaken click is final; recommend a confirm dialog ('Mark as attended?') but the FRD defines none; not built until the BA decides.
4. Endo contexts other than 'Monthly visit N of M' (for example first consult) are not defined; unknown types render no context.
5. Upcoming horizon/size is undefined; the list uses the pager (20/100/500/2500).

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (own visits only; join/attend server-checked; link not returned for foreign visits)  [ ] Audit (join and attend written server-side, verify in API test)  [ ] Notifications (link-changed / visit booked-moved-cancelled deep link and refresh)  [ ] API adapter (`getConsultations`, `markAttended`, `recordJoin`)  [ ] Accessibility (tables with captions, Join opens in new tab announced via aria-label, status text not colour)  [ ] Responsive (cards on <768 px)  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| CONSULT_PAGE_TITLE | Consultations | Page title / breadcrumb (shell may own; existing if SHELL defines) |
| CONSULT_SUBTITLE_ENDOCRINOLOGIST | Your endocrinologist visits — join online ones with the link the front desk added, open the patient, and mark them attended. | Endo subtitle |
| CONSULT_SUBTITLE_DIETITIAN | Your dietitian visits — join online ones with the link the front desk added, open the patient, and mark them attended. | Dietitian subtitle |
| CONSULT_INFO_NOTE | Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom. | Information note |
| CONSULT_TODAY_TITLE | Today | List heading |
| CONSULT_UPCOMING_TITLE | Upcoming | List heading |
| CONSULT_COUNT_ARIA | {count} consultations | Count chip aria-label |
| CONSULT_COLUMN_WHEN | When | Column |
| CONSULT_COLUMN_PATIENT | Patient | Column |
| CONSULT_COLUMN_MODE | Mode · Join | Column |
| CONSULT_COLUMN_STATUS | Status | Column |
| CONSULT_COLUMN_ACTIONS (proposed) | Actions | Column (visually hidden header) |
| CONSULT_DURATION_LABEL | {n} min | Duration under When |
| CONSULT_CONTEXT_MONTHLY_LABEL | Monthly visit {n} of {total} | Endo context |
| CONSULT_CONTEXT_FOLLOW_UP_LABEL | Follow-up {n} of {total} | Dietitian context |
| CONSULT_CONTEXT_FREE_DIETITIAN_LABEL | Free dietitian consult | Dietitian context |
| CONSULT_MODE_IN_CLINIC_LABEL | In clinic | Mode |
| CONSULT_MODE_JOIN_MEET_LABEL | Join · Google Meet | Mode + Join control |
| CONSULT_MODE_JOIN_ZOOM_LABEL | Join · Zoom | Mode + Join control |
| CONSULT_MODE_LINK_PENDING_LABEL | Link pending | Mode |
| CONSULT_JOIN_ARIA | Join online consultation with {patient} (opens in a new tab) | Join aria-label |
| CONSULT_JOIN_RECORD_ERROR (proposed) | The join couldn't be recorded in the activity log. | Inline message |
| CONSULT_OPEN_BUTTON | Open | Action |
| CONSULT_OPEN_ARIA | Open {patient} | Open aria-label |
| CONSULT_MARK_ATTENDED_BUTTON | Mark attended | Action |
| CONSULT_MARK_ATTENDED_ARIA | Mark consultation with {patient} as attended | aria-label |
| CONSULT_MARK_ATTENDED_ERROR (proposed) | You can only mark today's or past visits as attended. | Mapped server error |
| CONSULT_STATUS_ATTENDED_BADGE | Attended | Status |
| CONSULT_STATUS_DUE_NOW_LABEL | Due now | Status |
| CONSULT_STATUS_IN_MINUTES_LABEL | in {m} min | Status |
| CONSULT_STATUS_IN_HOURS_LABEL | in {h} h {m} min | Status ('in 19 h 0 min') |
| CONSULT_STATUS_IN_DAYS_LABEL | in {n} days | Status ('in 6 days') |
| CONSULT_STATUS_IN_ONE_DAY_LABEL (proposed) | in 1 day | Status |
| CONSULT_TODAY_EMPTY | No consultations today. | Empty state |
| CONSULT_UPCOMING_EMPTY | No upcoming consultations. | Empty state |
| NOTIF_CONSULT_LINK_CHANGED_TITLE (proposed; rendered by the FND notification panel) | Online link added or changed | Notification title |
| NOTIF_CONSULT_LINK_CHANGED_BODY (proposed) | {patient} · {when} | Notification description |
| NOTIF_CONSULT_VISIT_CHANGED_TITLE (proposed) | Visit {change} | {change} = booked / moved / cancelled via separate keys NOTIF_CONSULT_VISIT_BOOKED_TITLE 'Visit booked', _MOVED_TITLE 'Visit moved', _CANCELLED_TITLE 'Visit cancelled' |
| existing: COMMON_PAGER_*, COMMON_EMPTY_*, ERR_* (FND-001/FND-004), PATIENT_VISIT_DAY_LABEL (SHR-013) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-010-01 | E2E | P0 | Endo E1 has 3 visits today, 12 upcoming | Open Consultations | Headings 'Today' (3) and 'Upcoming' (12); counts from server totals | AC-1 |
| TC-SHR-010-02 | Component | P0 | Visits with durations 30 min | Render | Today row When '09:30' + '30 min'; Upcoming 'Mon 14 Dec · 10:00' + duration; columns Patient, Mode · Join, Status, actions | AC-2 |
| TC-SHR-010-03 | Component | P1 | Endo fixture (Monthly 2 of 3); Dietitian fixtures (Follow-up 3 of 7; free consult); unknown type | Render | 'Monthly visit 2 of 3'; 'Follow-up 3 of 7'; 'Free dietitian consult'; unknown -> no line | AC-3 |
| TC-SHR-010-04 | Component | P0 | In-person; online Meet link; online Zoom link; online no link | Render | 'In clinic'; 'Join · Google Meet'; 'Join · Zoom'; 'Link pending' without join control | AC-4 |
| TC-SHR-010-05 | Unit | P0 | now 2026-12-08 15:00:00 IST | Status for: start 15:00 not attended; 16:30 today; 09 Dec 10:00; 14 Dec 10:00; 15:00 attended; start 15:00:30; start 15:45 | 'Due now'; 'in 1 h 30 min'; 'in 19 h 0 min'; 'in 6 days'; 'Attended'; 'in 1 min' (never 'in 0 min'); 'in 45 min' | AC-5 |
| TC-SHR-010-06 | E2E | P0 | Online visit with Meet link | Click Join | New tab to the Meet URL (rel noopener noreferrer); patient's Activity shows 'Joined the online consult with Asha Sharma' | AC-6 |
| TC-SHR-010-07 | Component | P1 | recordJoin API fails twice | Click Join | Tab opened; one retry; inline 'The join couldn't be recorded in the activity log.'; no success message | AC-7 |
| TC-SHR-010-08 | Unit | P0 | Links: http://meet.google.com/x, https://evil.example/zoom, javascript:alert(1), https://us02web.zoom.us/j/123 | Render | First three -> 'Link pending' (no control, diagnostic); Zoom link -> 'Join · Zoom' | AC-8 |
| TC-SHR-010-09 | E2E | P0 | E1 and D1 each have a visit with patient FXO-0042 | Click Open as each | E1 lands on patient details; D1 lands on Macro Targets with FXO-0042 pre-selected | AC-9 |
| TC-SHR-010-10 | E2E | P0 | Today visit 09:30 not attended | Click Mark attended | After server OK: 'Attended', button gone; Activity entry added; audit entry exists; no undo control | AC-10 |
| TC-SHR-010-11 | API | P0 | Visit on 2026-12-09 (tomorrow) | POST markAttended directly | 409/422, state unchanged; UI mapping 'You can only mark today's or past visits as attended.' | AC-11 |
| TC-SHR-010-12 | Component | P0 | Slow API | Double-click Mark attended | One request; one activity entry after server-side idempotency check | AC-12 |
| TC-SHR-010-13 | API | P1 | Dietitian marks the free first consult attended | Inspect backend response/event | Contract shows the follow-up offer is triggered by backend (flag/event present); portal sends no extra call | AC-13 |
| TC-SHR-010-14 | Component | P1 | Empty lists | Render | 'No consultations today.' / 'No upcoming consultations.' | AC-14 |
| TC-SHR-010-15 | E2E | P1 | 'Link pending' row open; front desk (test double) adds link | Deliver notification | Notification 'Online link added or changed'; click opens Consultations with row highlighted; row now 'Join · Google Meet' without manual reload | AC-15 |
| TC-SHR-010-16 | Authz | P0 | E1 and E2 have visits with the same patient; patient in Clinic C out of scope for E1 | E1 lists; E1 calls markAttended/recordJoin on E2's visit id | Only E1's visits listed; foreign visit calls return 404; joinUrl never returned for foreign visits | AC-16 |
| TC-SHR-010-17 | Component | P1 | Visit today 18:00, now 15:00 | Render | 'in 3 h 0 min'; Mark attended visible; Join visible if link | AC-17 |
| TC-SHR-010-18 | Component | P2 | Cancelled visit in payload; visit moved to another day | Render, refetch | Cancelled absent; moved row changes list on refetch | AC-18 |
| TC-SHR-010-19 | A11y | P1 | Rendered | Keyboard/screen reader | Join announces 'opens in a new tab'; status not colour only; row actions reachable by Tab | AC-6, AC-10 |
| TC-SHR-010-20 | Component | P1 | API 500 on Upcoming only | Render | Upcoming section error + Try again; Today unaffected | error state |
| TC-SHR-010-LBL | Unit | P1 | none | Label check | Keys exist; subtitles/notes exact; no hard-coded text | all |

Status transition notes: for Dietitian, product owner to confirm in UAT that marking the free first consult attended makes the patient app show 'Continue with your dietitian?' (cross-team test with the mobile app).
