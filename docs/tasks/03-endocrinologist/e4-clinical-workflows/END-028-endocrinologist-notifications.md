# END-028 — Endocrinologist notifications

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | WAITING EXTERNAL |
| Blocked by | OD-1 (notification feed contract, event types, deep-link targets) |
| Depends on | FND-014 (notification panel and bell), END-001, END-009, END-024..END-026 |
| FRD reference | Endocrinologist.txt 2.3, 10; DEVELOPMENT_PLAN 5.B.8 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — `portal.notifications.list` and `mark_read` exist (cursor paging, `unread_count` for the bell); the guide gives no event-type catalogue. Polling does not keep a session alive (matches our assumption). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — The Endocrinologist-specific notification types and their navigation targets on top of the shared panel (FND-014: newest first, row = title / one-line description / time, click opens target and marks read, bell dot, empty state 'No notifications yet.'). The FRD lists triggers but not wording; titles and descriptions below are proposed and need sign-off.

**Scope** — In: seven event types, row text templates, deep-link map, unavailable-target handling, scope. Out: panel mechanics (FND-014), event generation (backend).

**Acceptance criteria**
- AC-1 Given the events 'New wellbeing red flag', 'Flag escalated', 'Visit booked / moved / cancelled', 'Online link added / changed', 'Patient assigned', 'Lab values entered' and 'Prescription issued by the clinic', Then each renders a row with title, one-line description and time (HH:MM today, DD MMM older).
- AC-2 Given the targets, Then a click opens: new/escalated flag -> Wellbeing flags; visit and link events -> Consultations; patient assigned and lab values entered -> Patient Details (Overview); prescription issued by the clinic -> that patient's Medicines tab (4.11); and marks the row read.
- AC-3 Given 'Prescription issued by the clinic', Then the description names the medicines (for example 'Dr Rao (Admin) issued Semaglutide, Metformin for Anita Shah').
- AC-4 Given the user is not assigned to the clinic/patient any more, or the target was removed, Then opening the row shows the friendly unavailable state (FND-014) and still marks read; no data leaks.
- AC-5 Given only events for the endocrinologist's own patients/visits/clinics, Then other users' events never appear (server-side).
- AC-6 Given duplicates or out-of-order delivery, Then the panel dedupes by event id and orders by event time.
- AC-7 Given unread items, Then the bell shows the red dot; it clears when all are read.
- AC-8 Given the user's own actions (for example they marked a flag actioned), Then no self-notification is generated.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit (n/a)  [ ] Notifications (this task)  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs (event -> target table)

**UI labels** (all proposed wording; the FRD defines events, not text)

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_NOTIF_FLAG_NEW_TITLE | New wellbeing red flag | Title |
| ENDO_NOTIF_FLAG_NEW_DESC | {patient} logged {effect} | Description |
| ENDO_NOTIF_FLAG_ESCALATED_TITLE | Flag escalated | Title |
| ENDO_NOTIF_FLAG_ESCALATED_DESC | The front desk escalated {patient}'s flag | Description |
| ENDO_NOTIF_VISIT_BOOKED_TITLE | Visit booked | Title |
| ENDO_NOTIF_VISIT_MOVED_TITLE | Visit moved | Title |
| ENDO_NOTIF_VISIT_CANCELLED_TITLE | Visit cancelled | Title |
| ENDO_NOTIF_VISIT_DESC | {patient} · {date} · {time} | Description |
| ENDO_NOTIF_LINK_ADDED_TITLE | Online link added | Title |
| ENDO_NOTIF_LINK_CHANGED_TITLE | Online link changed | Title |
| ENDO_NOTIF_LINK_DESC | {patient} · {date} · {time} | Description |
| ENDO_NOTIF_ASSIGNED_TITLE | Patient assigned | Title |
| ENDO_NOTIF_ASSIGNED_DESC | {patient} was added to your patients | Description |
| ENDO_NOTIF_LABS_TITLE | Lab values entered | Title |
| ENDO_NOTIF_LABS_DESC | New lab or body-composition values for {patient} | Description |
| ENDO_NOTIF_RX_CLINIC_TITLE | Prescription issued by the clinic | Title |
| ENDO_NOTIF_RX_CLINIC_DESC | {issuer} issued {medicines} for {patient} | Description |
| existing | Panel keys (title, close, empty 'No notifications yet.', bell aria, unavailable target) from FND-014 | Panel |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-028-01 | Component | P1 | Seven event fixtures | Render panel | 7 rows with title, description, time (HH:MM / DD MMM) | AC-1 |
| TC-END-028-02 | E2E | P0 | Each event | Click | Opens flags / consultations / details / Medicines tab as mapped; row read | AC-2 |
| TC-END-028-03 | Component | P1 | RX by Admin: Semaglutide, Metformin | Render | Description names both medicines | AC-3 |
| TC-END-028-04 | Authz | P0 | Patient moved to Clinic B | Click old row | Unavailable state; marked read; no patient data | AC-4 |
| TC-END-028-05 | Authz | P0 | Events of another endocrinologist | Fetch | Not returned | AC-5 |
| TC-END-028-06 | Unit | P1 | Duplicate id, out-of-order times | Merge | One row; sorted newest first | AC-6 |
| TC-END-028-07 | Component | P2 | Unread / all read | Render bell | Red dot shown / hidden | AC-7 |
| TC-END-028-08 | API | P2 | User marks flag actioned | Check feed | No self notification | AC-8 |
| TC-END-028-LBL | Component | P1 | Labels | Label check | Pass | all |

**Progress note (2026-12-29)** — Checked the panel against FRD 2.3 and a real feed of 13 rows from the dev ERP: row text, time format, newest-first, read-on-click, close and empty state match. Fixed the bell: it now uses the ERP's `unread_count` (all unread, not just loaded rows) and lowers it at once when a row is marked read, rolling back if the call fails; test TC-END-028-09 (3 cases). Still open: flag notifications open the patient page (the ERP's link is `/patients/<id>`), visit rows open the Consultations list, the "target no longer available" check is not passed to the panel (AC-4), the ERP has no "patient assigned" event for an endocrinologist, and no flag, assigned or prescription rows were in the sample. Checked with unit tests only; not checked in a browser.

**Progress note (2026-12-29, scrolling)** — The panel now loads older notifications by infinite scroll: a hidden marker at the end of the list asks for the next page (50 rows, cursor = oldest loaded time) when it comes into view, one page at a time, and a "Loading more notifications…" line shows meanwhile. A failed page stops the automatic loading and shows the "Load more" button to try again; browsers without IntersectionObserver get that button instead. The ERP repeats the cursor row; it is still shown once. New label NOTIF_LOADING_MORE; tests TC-END-028-10 (3 cases, with a fake observer). Not checked in a browser: whether the drawer's own scroll area triggers the marker, and 500+ rows, need a real run.
