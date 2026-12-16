# END-024 — Consultations for Endocrinologist

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-010 (consultations list), END-001, END-009 |
| FRD reference | Endocrinologist.txt 5, 5.1, 5.2 |

**Description** — Compose the shared consultations component for the Endocrinologist: Today and Upcoming lists of the endocrinologist's visits, Join (online link), Open (patient details) and Mark Attended. List mechanics, columns, join safety, activity writes and attended rules are owned by SHR-010; this task supplies the role text, scope and the Open target.

**Scope** — In: subtitle, info note, role scope ('Your endocrinologist visits'), Open -> Patient Details, composition tests. Out: component internals (SHR-010), link management (front desk).

**Acceptance criteria**
- AC-1 Given Clinical -> Consultations, Then the subtitle reads 'Your endocrinologist visits — join online ones with the link the front desk added, open the patient, and mark them attended.' and the info note 'Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom.'
- AC-2 Given the lists, Then 'Today' and 'Upcoming' each show a count; columns When (HH:MM, or 'Ddd D Mon · HH:MM', duration '30 min' below), Patient (name and context like 'Monthly visit 2 of 3'), Mode · Join ('In clinic', 'Join · Google Meet', 'Join · Zoom', 'Link pending'), Status ('in 1 h 30 min' or 'Attended'); empty states 'No consultations today.' / 'No upcoming consultations.'
- AC-3 Given the list scope, Then only visits with the signed-in endocrinologist (as consultant) in the assigned clinics appear; another practitioner's or clinic's visits are never returned.
- AC-4 Given 'Open', Then Patient Details opens for that patient (not a dietitian screen).
- AC-5 Given an online visit with a valid https Meet/Zoom link, When Join is pressed, Then it opens in a new tab with `rel="noopener noreferrer"` and 'Joined the online consult with <patient>' is recorded in the activity log; links that are not https or not on an allowed host are never rendered as links (FND-016).
- AC-6 Given 'Mark Attended', Then it is available for today's and past visits only, sets the status to Attended, writes the activity entry, and no Undo exists for this role (Admin can correct).
- AC-7 Given a future visit, Then Mark Attended is not shown and a replayed request is rejected by the server.
- AC-8 Given 'Link pending' or no consultations, Then no Join button appears; Mark Attended and Open still work for today's visits.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (own visits, clinic)  [ ] Audit (join, attended)  [ ] Notifications (n/a here; END-028)  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_CONSULT_TITLE | Consultations | Page title |
| ENDO_CONSULT_SUBTITLE | Your endocrinologist visits — join online ones with the link the front desk added, open the patient, and mark them attended. | Subtitle |
| ENDO_CONSULT_INFO_NOTE | Online meetings are created in Google Meet / Zoom by the front desk; the link appears here and in your email / calendar. The call itself runs in Meet or Zoom. | Info note |
| existing | CONSULT_* (lists, columns, Join/Open/Mark attended, empty states, activity text) from SHR-010 | List |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-024-01 | Component | P1 | Page | Read subtitle and note | Exact FRD strings | AC-1 |
| TC-END-024-02 | Component | P1 | 2 today, 3 upcoming | Render | Counts 2 and 3; columns/modes per FRD; empty states when none | AC-2 |
| TC-END-024-03 | Authz | P0 | Dr Mehta + Dr Rao in Clinic A; visit of Dr Rao; Clinic B visit | Dr Mehta lists | Only Dr Mehta's visits | AC-3 |
| TC-END-024-04 | E2E | P1 | Visit row | Click Open | Patient Details for that patient | AC-4 |
| TC-END-024-05 | E2E | P0 | Online visit with Zoom https link; second with javascript: link | Join | New tab noopener, activity 'Joined the online consult with Anita Shah'; unsafe link not rendered | AC-5 |
| TC-END-024-06 | API | P0 | Today's and past visit | Mark attended | Status Attended; activity row; no undo UI | AC-6 |
| TC-END-024-07 | Authz | P0 | Tomorrow's visit | POST attended | Rejected; button absent | AC-7 |
| TC-END-024-08 | Component | P2 | 'Link pending' visit | Inspect | No Join; Open and Mark attended present | AC-8 |
| TC-END-024-LBL | Component | P1 | Labels | Label check | Pass | all |

**Progress notes (2026-12-16)** — Already built under SHR-010 and wired in `/consultations` for the Endocrinologist (role text, Open to Patient details, join safety, Mark attended rules). This pass added the tests the task asks for: the exact subtitle and info note, and a 'Link pending' visit with no Join and with Open and Mark attended present. Scope (only the signed-in endocrinologist's visits, AC-3) and the future-visit refusal (AC-7) are decided by the ERP; the permission suite END-030 covers the portal's side. Not seen in a browser.
