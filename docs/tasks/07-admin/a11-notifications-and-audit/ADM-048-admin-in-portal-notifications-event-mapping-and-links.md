# ADM-048 — Admin in-portal notifications: event mapping and links

| Field | Value |
| ----- | ----- |
| Epic | A11 Admin notifications and audit |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | Two FRD events have no ERP feed row (Invited patient signed in; Onboarding stalled) and a third is ambiguous: see Open questions |
| Depends on | FND-014, ADM-005, ADM-009, ADM-020 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 8 Notifications & Audit Trail; ERP guide notifications feed (11 fixed titles), portal.notifications.list / mark_read |

**Description** — FND-014 renders the bell, panel, unread count and mark-read generically from `portal.notifications.list` / `mark_read`. This task is the Admin mapping. FRD events for Admin / Support (their clinics) and Super-admin (all clinics) vs the ERP feed: 'New Patient Signed Up' = ERP 'New patient signed up' (no link); 'Assessment Submitted' (status moves to 'Pending clinic · 6–7') = ERP 'Assessment submitted' (no link); 'Lab values entered' exists in the ERP feed only; 'First Appointment Requested' (patient taps 'Book your first appointment') has no matching title (closest is 'New call-back request', `link` `/counselling-sessions`, Open question 1); 'Invited Patient Signed In' and 'Onboarding Stalled' (Awaiting patient for 3 days after sign-up) have no ERP title (Open questions 2, 3: ERP/BA to add or drop). (call-back, app-booking and scheduling notification rows are specified in ADM-071, other FRD.) ERP feed also carries the scheduling rows relevant to Admin: New visit, Visit moved, Visit cancelled, Online link added or changed (`link` `/appointments/<appointment id>`). Link mapping: ERP `link` is a route path, not a URL: `/appointments/<id>` becomes `/appointments/<id>` and `/counselling-sessions` becomes `/counselling-sessions`; with no link the row is shown without a click target (still markable as read). Titles from the server are shown as-is only if they match the 11 known titles; unknown titles are shown through a generic fallback label (never raw HTML). Open question 4: ask ERP to add a patient id to 'New patient signed up' / 'Assessment submitted' so the row can open the patient. Patient-facing messages in the FRD (App link SMS, Verification code SMS, Score complete push) are server/ERP behaviour and not rendered here; the FRD says SMS, the decision is WhatsApp for links and codes.

**Scope** — In: title-to-label map, link rewriting, no-link rows, unknown-title fallback, tests per event. Out: Bell/panel mechanics (FND-014), push delivery.

**Acceptance criteria**
- AC-1 Given a feed row titled 'New patient signed up' or 'Assessment submitted' with no link, When the panel renders, Then it shows the mapped title and description without a click target and can still be marked read.
- AC-2 Given rows with link `/appointments/<id>`, When clicked, Then the Admin route `/appointments/<id>` opens and the row is marked read; for `/counselling-sessions` the route `/counselling-sessions` opens.
- AC-3 Given an unknown link path, When rendered, Then the row has no click target and no navigation to an arbitrary URL happens (route allow-list).
- AC-4 Given a title outside the 11 known ones, When rendered, Then a generic label is used for the title wording while the server description text is shown as plain text (never HTML).
- AC-5 Given an Admin of clinic A, When the feed is requested, Then only the server-scoped notifications for their clinics are returned; the Super-admin receives all clinics.
- AC-6 Given an unauthenticated or expired session, When the feed is polled, Then the call answers 401 and the UI goes to sign-in without showing a stale list.
- AC-7 Given the three FRD events with no ERP title, When the Admin portal is used, Then no notification for them is invented client-side (documented gap).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_NOTIF_TITLE_NEW_PATIENT | New patient signed up | Mapped title |
| ADMIN_NOTIF_TITLE_ASSESSMENT_SUBMITTED | Assessment submitted | Mapped title |
| ADMIN_NOTIF_TITLE_LAB_VALUES | Lab values entered | Mapped title |
| ADMIN_NOTIF_TITLE_NEW_VISIT | New visit | Mapped title |
| ADMIN_NOTIF_TITLE_VISIT_MOVED | Visit moved | Mapped title |
| ADMIN_NOTIF_TITLE_VISIT_CANCELLED | Visit cancelled | Mapped title |
| ADMIN_NOTIF_TITLE_ONLINE_LINK | Online link added or changed | Mapped title |
| ADMIN_NOTIF_TITLE_CALLBACK | New call-back request | Mapped title |
| ADMIN_NOTIF_TITLE_UNKNOWN | New notification | Fallback title |
| existing: SHELL_BELL_ARIA / SHELL_BELL_UNREAD_ARIA | from FND-006 | Bell |
| existing: FND-014 notification panel keys | from FND-014 | Panel, empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-048-01 | Component | P1 | Feed rows without link | Render; click; mark read | No click target; marked read | AC-1 |
| TC-ADM-048-02 | E2E | P1 | Rows with 2 link types | Click each | Correct /home routes; read | AC-2 |
| TC-ADM-048-03 | Unit | P0 | Links '/x', 'https://evil', '/appointments/../..' | Map | No navigation | AC-3 |
| TC-ADM-048-04 | Component | P1 | Unknown title with '<b>' text | Render | Fallback title; text escaped | AC-4 |
| TC-ADM-048-05 | Authz | P0 | Admin of A / Super-admin | Poll | Scoped feeds | AC-5 |
| TC-ADM-048-06 | API | P1 | 401 on poll | Poll | Sign-in redirect; no stale list | AC-6 |
| TC-ADM-048-07 | Component | P2 | Feed without stalled/invited rows | Render | No invented rows | AC-7 |
| TC-ADM-048-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-18)** — Done: the Admin panel shows the eight known ERP titles through labels (`ADMIN_NOTIF_TITLE_*`) and a generic 'New notification' for any other title, with the ERP description always as plain text; the link allow-list (`/appointments/<id>`, `/counselling-sessions`) now also refuses `.` and `..` as an id. Tests `src/components/shell/__tests__/admin-notifications.test.tsx` (TC-ADM-048-01, 02, 03, 04, 07, LBL). AC-5 (clinic scoping) and AC-6 (401 on poll) are the existing FND-014 route tests (TC-FND-014-09, 11): scoping is the ERP's, the portal adds no filter. AC-7: no row is invented for Invited patient signed in, Onboarding stalled or First appointment requested; they stay a documented gap until the ERP adds titles (Open questions 2 and 3). Other portals still show the ERP title as sent.

**Progress notes (2026-12-18, later)** — TC-ADM-048-02 now also clicks the call-back row and checks it opens /counselling-sessions.
