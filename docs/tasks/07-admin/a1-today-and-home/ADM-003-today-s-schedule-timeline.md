# ADM-003 — Today's schedule timeline

| Field | Value |
| ----- | ----- |
| Epic | A1 Today and home |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-005, SHR-011, ADM-001, ADM-005 |
| FRD reference | No FRD section covers the Today dashboard; source is the Figma 'Admin home' design and src/nav/admin.ts (see Open question); ERP guide scheduling.day_view |

**Description** — The 'Today's schedule' timeline on the Today home: today's visits in time order for the user's clinics (all clinics for the Super-admin), each row showing time, patient, practitioner/consultant role, mode (In-person/Online) and status. Data from `portal.scheduling.day_view` (needs `appointment.view`; 403 OUT_OF_SCOPE for a clinic that is not the user's) or `portal.scheduling.appointments`. Row click opens the appointment detail dialog of the Appointment Booking FRD (see ADM-055, other FRD); this task only draws the timeline and the empty/error states. Open question: the Figma timeline layout (hour grid vs list) and whether cancelled visits are shown; assumption: Cancelled visits are hidden, 'Awaiting Outcome' visits are shown with their status.

**Scope** — In: timeline list/grid for today, clinic filter from ADM-006, status chips, empty and error states, link to the appointment detail. Out: Booking, moving, cancelling and outcomes (see ADM-057 to ADM-065, other FRD).

**Acceptance criteria**
- AC-1 Given visits exist today, When the timeline renders, Then rows are ordered by start time (site time, Asia/Kolkata) and each shows time, patient name, consultant role, mode and status.
- AC-2 Given an Online visit, When the row renders, Then it shows 'Online' and never shows the meeting URL (the join action belongs to the Appointment Booking FRD).
- AC-3 Given a Super-admin with a clinic selected in ADM-006, When the timeline loads, Then only that clinic's visits are requested (`clinic` filter); with 'All clinics' no filter is sent.
- AC-4 Given no visits today, When the timeline renders, Then it shows 'No appointments today.'
- AC-5 Given the request fails with 403 OUT_OF_SCOPE or 5xx, When the timeline renders, Then a generic error with retry is shown, never the raw backend message and never partial data.
- AC-6 Given the user lacks `appointment.view`, When `/home` renders, Then the timeline panel is not drawn and no schedule request is made.
- AC-7 Given a row is clicked, When activated, Then the appointment detail route `/appointments/<id>` opens.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_SCHEDULE_TITLE | Today's schedule | Panel title |
| ADMIN_SCHEDULE_EMPTY | No appointments today. | Empty state |
| ADMIN_SCHEDULE_ERROR | We could not load today's schedule. | Error state |
| ADMIN_SCHEDULE_ROW_ARIA | {time}, {patient}, {role}, {mode}, {status} | Row aria-label |
| existing: PATIENT_VISIT_MODE_ONLINE_LABEL | Online | Mode |
| existing: PATIENT_VISIT_MODE_IN_PERSON_LABEL | In-person | Mode |
| existing: COMMON_BUTTON_TRY_AGAIN | Try again | Error retry |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-003-01 | API | P1 | 3 visits at 10:30, 09:00, 14:15 | Load page | Rows 09:00, 10:30, 14:15 | AC-1 |
| TC-ADM-003-02 | Component | P1 | Online visit | Render row | 'Online'; no URL in DOM | AC-2 |
| TC-ADM-003-03 | API | P1 | Super-admin, two clinics | Select clinic B; then All | Request has clinic=B; then none | AC-3 |
| TC-ADM-003-04 | Component | P1 | day_view returns empty | Load page | 'No appointments today.' | AC-4 |
| TC-ADM-003-05 | Component | P1 | day_view 403 then 503 | Load page | Generic error + retry; no raw text | AC-5 |
| TC-ADM-003-06 | Authz | P0 | User without appointment.view | Open /home | Panel absent; no request; direct API call is 403 | AC-6 |
| TC-ADM-003-07 | E2E | P2 | Visit row | Click row | Navigates to appointment detail | AC-7 |
| TC-ADM-003-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — The 'Today's schedule' panel under the search, drawn only with `appointment.view`. It uses the appointments list `today` tab (`appointment.view`) rather than `day_view`, which the ERP guide restricts to `appointment.book`; so Counsellors and others with only view see it too. One request of up to 100 visits for the sidebar clinic (none = all clinics), Cancelled hidden, soonest first; each row has time, patient, role and practitioner, In-person or Online, and status, and opens the visit in the details dialog (`/appointments?appointment=<id>`, not a separate route). The meeting URL is never in the page. Empty and error states ('No appointments today.', 'We could not load today's schedule.' with Try again). More than 100 visits in a day are not paged here.
