# DIE-028 — Dietitian notifications

| Field | Value |
| ----- | ----- |
| Epic | D6 Masters and notifications |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | WAITING EXTERNAL (OD-1 event contracts; scheduled jobs owner) |
| Blocked by | OD-1, OD-new-D9 (15-day review anchor), FND-014 |
| Depends on | FND-014 (notification panel), DIE-002, DIE-009, SHR-003 |
| FRD reference | Dietitian.txt 2.3, 11; DEVELOPMENT_PLAN 5.A.7 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Notifications feed exists (`portal.notifications.list`); event types for the 15-day review are not documented. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Define the seven dietitian notification types (title, one-liner, target screen), their trigger rules, de-duplication and scheduling, and render them in the shared Notifications panel (FND-014). The panel behaviour itself (newest first, HH:MM or DD MMM, click opens and marks read, red dot, empty "No notifications yet.") is FND-014; this task supplies the Dietitian types and targets.

**Acceptance criteria**
- AC-1 Patient assigned: Given Admin assigns the dietitian to a patient or the counsellor/endocrinologist refers a patient, Then the dietitian gets "Patient assigned" / "{patient} was assigned to you." Click opens Patient Details.
- AC-2 Visit booked, moved or cancelled: Given a dietitian visit (including the 7-visit series) is booked, rescheduled or cancelled by patient or clinic, Then the dietitian gets "Visit booked" / "Visit moved" / "Visit cancelled" with patient and date-time; click opens Consultations.
- AC-3 Online link added or changed: Given the front desk adds or changes a Meet/Zoom link, Then "Online link added" / "Online link changed" appears; click opens Consultations.
- AC-4 15-day review due: Given a consult patient, Then every 15 days from the anchor (OD-new-D9: default = date of first dietitian consult, then every 15 days) the dietitian gets "15-day review due" / "Review {patient}'s diet tracking."; click opens Diet tracking with that patient selected and period 15.
- AC-5 Patient stopped logging: Given a consult patient has no food log for 3 consecutive completed days (clinic timezone, today excluded), Then "Patient stopped logging" / "{patient} has not logged food for 3 days." is created once per streak; a new one only after the patient logs again and then misses 3 further days; click opens Diet tracking with the patient selected.
- AC-6 Plan requested: Given a general-RDA patient taps 'Get a plan made for you' and the front desk books a dietitian consult, Then "Plan requested" / "{patient} asked for a diet plan." click opens the patient.
- AC-7 Plan not published: Given 3 days after a dietitian consult the patient has no published plan, Then "Plan not published" / "{patient} has no published diet plan yet." once per consult; click opens the plan builder.
- AC-8 Given scope, Then notifications go only to the assigned/care-team dietitian of that patient; no cross-dietitian leakage and no notifications for non-consult patients except types 1 and 6.
- AC-9 Given a notification target no longer accessible (patient removed from care team), Then clicking shows the not-available state and still marks it read.
- AC-10 Given the dietitian opens the panel, Then rows follow FND-014 (newest first, HH:MM today else DD MMM, unread red dot on the bell, empty "No notifications yet.").
- AC-11 Given duplicate events (retry), Then each is de-duplicated by an event key.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: recipient resolution server-side
- [ ] Audit: notification delivery logged
- [ ] Notifications: this task
- [ ] API adapter: event feed / scheduler contract (OD-1)
- [ ] Accessibility: rows are buttons with names and unread state
- [ ] Responsive
- [ ] Tests written
- [ ] Docs: trigger table

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_NOTIF_PATIENT_ASSIGNED_TITLE | Patient assigned | Row title |
| DIET_NOTIF_PATIENT_ASSIGNED_BODY | {patient} was assigned to you. | Row text |
| DIET_NOTIF_VISIT_BOOKED_TITLE | Visit booked | Row title |
| DIET_NOTIF_VISIT_BOOKED_BODY | {patient} · {datetime} | Row text |
| DIET_NOTIF_VISIT_MOVED_TITLE | Visit moved | Row title |
| DIET_NOTIF_VISIT_MOVED_BODY | {patient} · now {datetime} | Row text |
| DIET_NOTIF_VISIT_CANCELLED_TITLE | Visit cancelled | Row title |
| DIET_NOTIF_VISIT_CANCELLED_BODY | {patient} · {datetime} | Row text |
| DIET_NOTIF_LINK_ADDED_TITLE | Online link added | Row title |
| DIET_NOTIF_LINK_CHANGED_TITLE | Online link changed | Row title |
| DIET_NOTIF_LINK_BODY | {patient} · {datetime} | Row text |
| DIET_NOTIF_REVIEW_DUE_TITLE | 15-day review due | Row title |
| DIET_NOTIF_REVIEW_DUE_BODY | Review {patient}'s diet tracking. | Row text |
| DIET_NOTIF_STOPPED_LOGGING_TITLE | Patient stopped logging | Row title |
| DIET_NOTIF_STOPPED_LOGGING_BODY | {patient} has not logged food for 3 days. | Row text |
| DIET_NOTIF_PLAN_REQUESTED_TITLE | Plan requested | Row title |
| DIET_NOTIF_PLAN_REQUESTED_BODY | {patient} asked for a diet plan. | Row text |
| DIET_NOTIF_PLAN_NOT_PUBLISHED_TITLE | Plan not published | Row title |
| DIET_NOTIF_PLAN_NOT_PUBLISHED_BODY | {patient} has no published diet plan yet. | Row text |
| existing: NOTIF_PANEL_TITLE, NOTIF_EMPTY ("No notifications yet."), COMMON_BUTTON_CLOSE (FND-014) | — | Panel |

Wording of titles is the FRD's event names; one-liners are proposed (FRD gives no sentence text) - BA to confirm.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-028-01 | API | P0 | Admin assigns D1 to FXO-0042 | Fire event | D1 row "Patient assigned"; click opens details | AC-1 |
| TC-DIE-028-02 | API | P1 | Book, move, cancel a visit | Fire events | Three rows with correct titles; click opens Consultations | AC-2 |
| TC-DIE-028-03 | API | P1 | Link added then changed | Fire | "Online link added", "Online link changed" | AC-3 |
| TC-DIE-028-04 | Unit | P1 | First consult 1 Dec; clock 16 Dec | Run scheduler | One "15-day review due" at 16 Dec; none at 15 Dec; next 31 Dec | AC-4 |
| TC-DIE-028-05 | Unit | P0 | Logs on 1 Dec only; today 5 Dec | Run job | "Patient stopped logging" after days 2,3,4 missing (on 5 Dec, 3 completed days); not on 4 Dec; no duplicate on 6 Dec; new after log on 7 Dec and miss 8-10 Dec | AC-5 |
| TC-DIE-028-06 | API | P1 | General-RDA patient requests; front desk books consult | Fire | "Plan requested" row | AC-6 |
| TC-DIE-028-07 | Unit | P1 | Consult 1 Dec, no published plan; published on 3 Dec for another patient | Run job on 4 Dec | Row for first only on 4 Dec; none if published before | AC-7 |
| TC-DIE-028-08 | Authz | P0 | Two dietitians; non-consult patient | Fire logging events | Only care-team dietitian notified; none for non-consult patient (types 1 and 6 excepted) | AC-8 |
| TC-DIE-028-09 | E2E | P2 | Patient removed from care team | Click old notification | Not-available state; marked read | AC-9 |
| TC-DIE-028-10 | E2E | P1 | 3 notifications | Open panel | Newest first; time HH:MM for today, DD MMM older; bell dot; clear -> "No notifications yet." | AC-10 |
| TC-DIE-028-11 | API | P1 | Same event delivered twice | Fire | One row | AC-11 |
| TC-DIE-028-LBL | Component | P1 | keys | Label check | Pass | all |
